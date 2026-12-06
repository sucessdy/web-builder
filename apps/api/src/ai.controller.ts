import {
  BadGatewayException,
  Body,
  Controller,
  Post,
  ServiceUnavailableException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";

type AiMessage = { role: "user" | "assistant"; content: string };
type ModelMessage = { role: "system" | "user" | "assistant"; content: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasUniqueNodeIds(root: unknown): boolean {
  const ids = new Set<string>();
  const visit = (value: unknown): boolean => {
    if (!isRecord(value) || typeof value.id !== "string" || !Array.isArray(value.children)) {
      return false;
    }
    if (ids.has(value.id)) return false;
    ids.add(value.id);
    return value.children.every(visit);
  };
  return visit(root);
}

@Controller("ai")
export class AiController {
  @Post("build")
  async build(
    @Body()
    body: {
      messages?: AiMessage[];
      document?: unknown;
    },
  ) {
    if (!isRecord(body) || !isRecord(body.document)) {
      throw new BadGatewayException("The current page is missing or invalid.");
    }

    const documentJson = JSON.stringify(body.document);
    if (documentJson.length > 140_000) {
      throw new BadGatewayException(
        "This page is too large for one AI edit. Try simplifying the page first.",
      );
    }

    const messages = Array.isArray(body.messages)
      ? body.messages
          .filter(
            (message): message is AiMessage =>
              isRecord(message) &&
              (message.role === "user" || message.role === "assistant") &&
              typeof message.content === "string" &&
              message.content.length <= 4_000,
          )
          .slice(-10)
      : [];
    const latestInstruction = [...messages]
      .reverse()
      .find((message) => message.role === "user")?.content
      .trim();
    if (!latestInstruction) {
      throw new BadGatewayException("Describe the change to make to the page.");
    }

    const currentId = body.document.id;
    const currentRoot = isRecord(body.document.root) ? body.document.root : null;
    if (typeof currentId !== "string" || typeof currentRoot?.id !== "string") {
      throw new BadGatewayException("The current page is missing its page or root id.");
    }

    const contextMessages = messages.slice(0, -1).map(({ role, content }) => ({
      role,
      content,
    }));
    const newNodeIdPrefix = `ai-${randomUUID().slice(0, 8)}-`;
    const content = await this.complete(
      [
        {
          role: "system",
          content: `You are the AI builder inside a visual website editor. The user expects you to make real changes to the page, not give advice. Read the latest request and do exactly one of these:

1. If the request describes a business, audience, or website without naming a specific change, or asks to build/create/rebuild a site, create a complete polished website on the current canvas. Replace the current page content with 5-8 relevant sections such as navigation, hero, features, social proof, testimonials, calls to action, and footer. Choose sections that fit the request. Do not ask the user to add blocks manually.
2. If the request asks to change, improve, add, remove, or restyle something on the current website, make that change directly and preserve unrelated content and styling. Use the conversation history to understand follow-up requests such as “make it darker.”

Return exactly a PageDocument as JSON only: {schemaVersion:1,id,metadata:{title},root:{id,type:"container",props:{},styles:{},children:[...]}}. Never return advice, markdown, code fences, or explanations. Preserve the page id and root id exactly. On focused edits, preserve ids and content of unrelated nodes. Give every new node an id prefixed with "${newNodeIdPrefix}"; on full builds, use that prefix for all content nodes. Every node needs id, type, props, styles, children, and a useful name. Allowed types: container, heading, text, button, image. Props: container {}; heading {text,level} where level is h1-h6; text {text}; button {label,href,variant} where variant is primary, secondary, or outline; image {src,alt,objectFit} where objectFit is cover, contain, or fill. Allowed styles: color, backgroundColor, fontSize, fontFamily, fontWeight, fontStyle, lineHeight, letterSpacing, textDecoration, whiteSpace, textAlign, alignItems, justifyContent, flexWrap, gridTemplateColumns, gridTemplateRows, padding, margin, paddingTop, paddingRight, paddingBottom, paddingLeft, marginTop, marginRight, marginBottom, marginLeft, borderRadius, border, borderBottom, borderLeft, borderTop, borderWidth, borderStyle, borderColor, boxShadow, width, height, minWidth, maxWidth, minHeight, maxHeight, opacity, overflow, display, flexDirection, gap. Use CSS values as strings except opacity, which is a number from 0 to 1. Create a responsive visual hierarchy with intentional colors, spacing, typography, and section backgrounds. Write concise, useful copy for the specific business. Reuse existing image URLs from the current page; never invent image URLs. If the user does not provide an image URL, use layout, color, and typography to create visual interest instead of adding a broken image.`,
        },
        ...contextMessages,
        {
          role: "user",
          content: `CURRENT PAGE DOCUMENT:\n${documentJson}\n\nAPPLY THIS REQUEST TO THE CANVAS:\n${latestInstruction}`,
        },
      ],
      0.4,
    );

    try {
      const updated = JSON.parse(content) as unknown;
      if (
        !isRecord(updated) ||
        updated.id !== currentId ||
        !isRecord(updated.root) ||
        updated.root.id !== currentRoot.id ||
        !hasUniqueNodeIds(updated.root)
      ) {
        throw new Error("Updated page has invalid or duplicate node ids.");
      }
      return { document: updated };
    } catch {
      throw new BadGatewayException(
        "The model returned an invalid page update. Try a shorter or clearer instruction.",
      );
    }
  }

  private async complete(
    messages: ModelMessage[],
    temperature = 0.7,
  ): Promise<string> {
    const apiUrl = process.env.AI_API_URL;
    const apiKey = process.env.AI_API_KEY;
    const model = process.env.AI_MODEL ?? "gpt-6.2-sol";
    if (!apiUrl || !apiKey) throw new ServiceUnavailableException("AI is not configured. Set AI_API_URL, AI_API_KEY, and AI_MODEL in apps/api/.env.");
    let response: Response;
    try {
      response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages,
          response_format: { type: "json_object" },
          ...(model.startsWith("gpt-6")
            ? { reasoning_effort: process.env.AI_REASONING_EFFORT ?? "medium" }
            : { temperature }),
        }),
        signal: AbortSignal.timeout(60_000),
      });
    } catch { throw new ServiceUnavailableException("Could not reach the configured AI provider."); }
    if (!response.ok) throw new BadGatewayException(`AI provider returned ${response.status}.`);
    const payload = await response.json() as { choices?: Array<{ message?: { content?: unknown } }> };
    const content = payload.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) throw new BadGatewayException("AI provider returned an empty response.");
    return content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }
}
