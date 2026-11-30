import { useEffect, useRef, useState } from "react";
import { saveRemotePage } from "../../lib/api-client";
import { layersToPage, type EditorLayer } from "../../lib/page-model";

export type SaveStatus = "saved" | "unsaved" | "saving" | "error";
export type EditorPage = { id: string; name: string; items: EditorLayer[] };

type UseEditorSaveOptions = {
  activePageId: string;
  items: EditorLayer[];
  pages: EditorPage[];
  storageKey: string;
  workspaceKey: string;
};

/** Saves the active page locally and remotely, with a short debounce for edits. */
export function useEditorSave({
  activePageId,
  items,
  pages,
  storageKey,
  workspaceKey,
}: UseEditorSaveOptions) {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [saveError, setSaveError] = useState("");
  const saveRun = useRef(0);
  const [saveRequest, setSaveRequest] = useState(0);
  const saveImmediately = useRef(false);

  const markUnsaved = () => {
    saveRun.current += 1;
    setSaveStatus("unsaved");
    setSaveError("");
  };

  const saveNow = () => {
    saveImmediately.current = true;
    markUnsaved();
    setSaveRequest((request) => request + 1);
  };

  useEffect(() => {
    let cancelled = false;
    const run = ++saveRun.current;
    const delay = saveImmediately.current ? 0 : 450;
    saveImmediately.current = false;

    const timer = window.setTimeout(() => {
      void (async () => {
        setSaveStatus("saving");
        const errors: string[] = [];
        const document = layersToPage(items);

        try {
          localStorage.setItem(storageKey, JSON.stringify(document));
          localStorage.setItem(
            `canvas-builder-pages:${workspaceKey}`,
            JSON.stringify(
              pages.map((page) =>
                page.id === activePageId ? { ...page, items } : page,
              ),
            ),
          );
        } catch {
          errors.push("Could not save a local copy.");
        }

        const currentPage = pages.find((page) => page.id === activePageId);
        if (currentPage) {
          try {
            await saveRemotePage(workspaceKey, {
              id: currentPage.id,
              name: currentPage.name,
              document,
            });
          } catch (error) {
            errors.push(
              error instanceof Error
                ? error.message
                : "Could not sync with the server.",
            );
          }
        }

        if (cancelled || run !== saveRun.current) return;
        setSaveError(errors.join(" "));
        setSaveStatus(errors.length ? "error" : "saved");
      })();
    }, delay);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activePageId, items, pages, saveRequest, storageKey, workspaceKey]);

  return { saveStatus, saveError, markUnsaved, saveNow };
}
