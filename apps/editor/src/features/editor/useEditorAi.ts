import { useState, type Dispatch, type SetStateAction } from "react";
import { generatePageFromPrompt } from "../../lib/ai-generator";
import { sendAiChat, type ChatMessage } from "../../lib/api-client";
import type { EditorLayer } from "../../lib/page-model";
import type { EditorPage } from "./useEditorSave";

type UseEditorAiOptions = {
  activePageId: string;
  canEdit: boolean;
  currentItems: EditorLayer[];
  markUnsaved: () => void;
  replaceItems: (items: EditorLayer[]) => void;
  selectPage: (items: EditorLayer[]) => void;
  setPages: Dispatch<SetStateAction<EditorPage[]>>;
  setActivePageId: (id: string) => void;
  setTab: (tab: "layers" | "blocks") => void;
  setNotice: (message: string) => void;
};

export function useEditorAi({
  activePageId,
  canEdit,
  currentItems,
  markUnsaved,
  replaceItems,
  selectPage,
  setPages,
  setActivePageId,
  setTab,
  setNotice,
}: UseEditorAiOptions) {
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatSending, setChatSending] = useState(false);
  const [generating, setGenerating] = useState(false);

  const generateFromPrompt = async () => {
    const prompt = aiPrompt.trim();
    if (!canEdit || !prompt) return;

    setGenerating(true);
    setNotice("");
    try {
      const result = await generatePageFromPrompt(prompt);
      const page: EditorPage = {
        id: `page-${crypto.randomUUID()}`,
        name: prompt.replace(/[.!?].*$/, "").slice(0, 45) || "Generated page",
        items: result.items,
      };
      setPages((pages) => [
        ...pages.map((item) =>
          item.id === activePageId ? { ...item, items: currentItems } : item,
        ),
        page,
      ]);
      setActivePageId(page.id);
      replaceItems(result.items);
      selectPage(result.items);
      markUnsaved();
      setTab("layers");
      setAiOpen(false);
      setNotice("AI generated a new page from your brief.");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Could not generate the page.",
      );
    } finally {
      setGenerating(false);
    }
  };

  const sendChatMessage = async () => {
    const content = chatInput.trim();
    if (!canEdit || !content || chatSending) return;

    const nextMessages = [...chatMessages, { role: "user" as const, content }];
    setChatMessages(nextMessages);
    setChatInput("");
    setChatSending(true);
    setNotice("");
    try {
      const reply = await sendAiChat(nextMessages);
      setChatMessages((messages) => [
        ...messages,
        { role: "assistant", content: reply },
      ]);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Could not reach the AI assistant.",
      );
    } finally {
      setChatSending(false);
    }
  };

  return {
    aiOpen,
    setAiOpen,
    aiPrompt,
    setAiPrompt,
    chatMessages,
    chatInput,
    setChatInput,
    chatSending,
    generating,
    generateFromPrompt,
    sendChatMessage,
  };
}
