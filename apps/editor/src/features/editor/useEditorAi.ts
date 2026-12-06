import { useEffect, useState } from "react";
import { applyAiPrompt, type AiMessage } from "../../lib/api-client";
import { layersToPage, pageToLayers, type EditorLayer } from "../../lib/page-model";

type UseEditorAiOptions = {
  activePageId: string;
  canEdit: boolean;
  currentItems: EditorLayer[];
  commitItems: (items: EditorLayer[]) => void;
  selectPage: (items: EditorLayer[]) => void;
  setTab: (tab: "layers" | "blocks") => void;
  setNotice: (message: string) => void;
};

export function useEditorAi({
  activePageId,
  canEdit,
  currentItems,
  commitItems,
  selectPage,
  setTab,
  setNotice,
}: UseEditorAiOptions) {
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiHistory, setAiHistory] = useState<AiMessage[]>([]);
  const [aiWorking, setAiWorking] = useState(false);

  useEffect(() => {
    setAiHistory([]);
  }, [activePageId]);

  const applyPrompt = async () => {
    const prompt = aiPrompt.trim();
    if (!canEdit || !prompt || aiWorking) return;

    const nextMessages = [
      ...aiHistory,
      { role: "user" as const, content: prompt },
    ].slice(-10);

    setAiHistory(nextMessages);
    setAiWorking(true);
    setNotice("");

    try {
      const updatedDocument = await applyAiPrompt(
        nextMessages,
        layersToPage(currentItems),
      );
      const updatedItems = pageToLayers(updatedDocument);

      // One engine commit makes a full build or a small edit undoable as one action.
      commitItems(updatedItems);
      selectPage(updatedItems);
      setTab("layers");
      setAiHistory((messages) =>
        [
          ...messages,
          {
            role: "assistant" as const,
            content: "Done — I updated the canvas. You can ask for another change or use Undo.",
          },
        ].slice(-10),
      );
      setAiPrompt("");
      setAiOpen(false);
      setNotice("Builder AI updated the canvas. Use Undo to reverse the change.");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Could not apply the AI change.",
      );
    } finally {
      setAiWorking(false);
    }
  };

  return {
    aiOpen,
    setAiOpen,
    aiPrompt,
    setAiPrompt,
    aiWorking,
    aiHistory,
    applyPrompt,
  };
}
