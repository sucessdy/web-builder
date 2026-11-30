import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../auth/hooks/useAuth";
import {
  deleteRemotePage,
  listRemotePages,
} from "../../lib/api-client";
import { buildPageSource, type ExportTarget } from "../../lib/code-export";
import { downloadFile } from "../../lib/download";
import { useWorkspaceAccess } from "./useWorkspaceAccess";
import { useEditorEngine } from "./use-editor-engine";
import { useEditorSave, type EditorPage } from "./useEditorSave";
import { useEditorAi } from "./useEditorAi";
import { useEditorLayerActions } from "./useEditorLayerActions";
import { firstMainHeading, initialItems, initialSelection, readPages } from "./editor-pages";
import {
  layersToPage,
  findLayer,
  flattenLayers,
  parseSavedLayers,
  type EditorLayer,
} from "../../lib/page-model";

type Tab = "layers" | "blocks";
type InspectorTab = "style" | "content";

export function useEditorController() {
  const auth = useAuth();
  const {
    enabled: authEnabled,
    user,
    canEdit,
    canShare,
    canPublish,
    canManageMembers,
    listMembers,
    inviteMember,
    switchWorkspace,
    signOut,
    notice: authNotice,
  } = auth;
  const workspaceAccess = useWorkspaceAccess({ listMembers, inviteMember });
  const workspaceKey = user.workspaceId || user.id;
  const storageKey = `canvas-builder-page:${workspaceKey}`;
  const [initialPages] = useState(() => readPages(workspaceKey, user.id, authEnabled));
  const [pages, setPages] = useState<EditorPage[]>(initialPages);
  const [activePageId, setActivePageId] = useState(
    () => initialPages[0]?.id ?? "home-page",
  );
  const lastWorkspaceKey = useRef(workspaceKey);
  const markUnsavedRef = useRef<() => void>(() => undefined);
  const onItemsChanged = (next: EditorLayer[]) => {
    markUnsavedRef.current();
    setPages((current) => current.map((page) =>
      page.id === activePageId ? { ...page, items: next } : page,
    ));
  };
  const [localNotice, setLocalNotice] = useState("");
  const history = useEditorEngine(
    initialPages[0]?.items ?? initialItems,
    canEdit,
    onItemsChanged,
    (error) => setLocalNotice(
      error instanceof Error ? error.message : "Could not apply this page change.",
    ),
  );
  const { items, undoCount, redoCount, commit, undo, redo, replaceItems } = history;
  const { saveStatus, saveError, markUnsaved, saveNow } = useEditorSave({
    activePageId,
    items,
    pages,
    storageKey,
    workspaceKey,
  });
  useEffect(() => {
    markUnsavedRef.current = markUnsaved;
  }, [markUnsaved]);
  const [selected, setSelected] = useState(initialSelection);
  const [tab, setTab] = useState<Tab>("blocks");
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("style");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [preview, setPreview] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [dismissedAuthNotice, setDismissedAuthNotice] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [exportTarget, setExportTarget] = useState<ExportTarget>("next");
  const [zoom, setZoom] = useState(100);
  const [search, setSearch] = useState("");
  const selectedId = findLayer(items, selected)
    ? selected
    : (items[0]?.id ?? "");
  const active = findLayer(items, selectedId) ?? items[0];
  const notice =
    localNotice || (authNotice !== dismissedAuthNotice ? authNotice : "");
  const filteredItems = useMemo(
    () =>
      flattenLayers(items).filter(({ item }) =>
        item.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [items, search],
  );

  useEffect(() => {
    if (lastWorkspaceKey.current === workspaceKey) return;
    lastWorkspaceKey.current = workspaceKey;
    const nextPages = readPages(workspaceKey, user.id, authEnabled);
    setPages(nextPages);
    setActivePageId(nextPages[0]?.id ?? "home-page");
    replaceItems(nextPages[0]?.items ?? initialItems);
    setSelected(initialSelection);
    setTab("layers");
  }, [authEnabled, storageKey, user.id, workspaceKey, replaceItems]);

  useEffect(() => {
    let cancelled = false;
    void listRemotePages(workspaceKey)
      .then((remotePages) => {
        if (cancelled || !remotePages.length) return;
        const restored = remotePages.flatMap((page): EditorPage[] => {
          const items = parseSavedLayers(JSON.stringify(page.document));
          return items ? [{ id: page.id, name: page.name, items }] : [];
        });
        if (!restored.length) return;
        setPages((localPages) => {
          const byId = new Map(restored.map((page) => [page.id, page]));
          localPages.forEach((page) => {
            if (!byId.has(page.id)) byId.set(page.id, page);
          });
          return [...byId.values()];
        });
        if (
          activePageId === "home-page" &&
          items.length === initialItems.length
        ) {
          setActivePageId(restored[0].id);
          replaceItems(restored[0].items);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // Load backend pages once on mount; workspace switching uses the local workspace copy.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceKey, replaceItems]);

  const setNotice = (message: string) => setLocalNotice(message);
  const dismissNotice = () => {
    setLocalNotice("");
    setDismissedAuthNotice(authNotice);
  };

  const ai = useEditorAi({
    activePageId,
    canEdit,
    currentItems: items,
    markUnsaved,
    replaceItems,
    selectPage: (pageItems) =>
      setSelected(firstMainHeading(pageItems) ?? pageItems[0]?.id ?? ""),
    setPages,
    setActivePageId,
    setTab,
    setNotice,
  });
  const layerActions = useEditorLayerActions({
    items,
    selectedId,
    active,
    canEdit,
    commit,
    setSelected,
    setSearch,
    setTab,
    setNotice,
  });

  const exportProject = () =>
    downloadFile(
      JSON.stringify(layersToPage(items), null, 2),
      "north-studio.canvas.json",
      "application/json",
    );

  const exportCode = () => {
    const source = buildPageSource(layersToPage(items), exportTarget);
    downloadFile(
      source,
      exportTarget === "next" ? "app-page.tsx" : "Page.tsx",
      "text/plain;charset=utf-8",
    );
    setExportOpen(false);
  };

  const switchPage = (id: string) => {
    const target = pages.find((page) => page.id === id);
    if (!target || target.id === activePageId) return;
    setPages((current) =>
      current.map((page) =>
        page.id === activePageId ? { ...page, items } : page,
      ),
    );
    setActivePageId(target.id);
    replaceItems(target.items);
    setSelected(firstMainHeading(target.items) ?? target.items[0]?.id ?? "");
    setSearch("");
    markUnsaved();
  };

  const addPage = () => {
    if (!canEdit) return;
    const pageNumber = pages.length + 1;
    const page: EditorPage = {
      id: `page-${crypto.randomUUID()}`,
      name: pageNumber === 2 ? "Untitled page" : `Page ${pageNumber}`,
      items: [],
    };
    setPages((current) => [
      ...current.map((item) =>
        item.id === activePageId ? { ...item, items } : item,
      ),
      page,
    ]);
    setActivePageId(page.id);
    replaceItems(page.items);
    setSelected("");
    markUnsaved();
    setTab("layers");
  };

  const renamePage = (id: string, name: string) => {
    const safeName = name.trim().slice(0, 60);
    if (!canEdit || !safeName) return;
    setPages((current) =>
      current.map((page) =>
        page.id === id ? { ...page, name: safeName } : page,
      ),
    );
    markUnsaved();
  };

  const duplicatePage = (id: string) => {
    if (!canEdit) return;
    const source = pages.find((page) => page.id === id);
    if (!source) return;
    const duplicate: EditorPage = {
      id: `page-${crypto.randomUUID()}`,
      name: `${source.name} copy`.slice(0, 60),
      items: source.id === activePageId ? items : source.items,
    };
    setPages((current) => [
      ...current.map((page) => page.id === activePageId ? { ...page, items } : page),
      duplicate,
    ]);
    setActivePageId(duplicate.id);
    replaceItems(duplicate.items);
    setSelected(firstMainHeading(duplicate.items) ?? duplicate.items[0]?.id ?? "");
    setSearch("");
    markUnsaved();
    setTab("layers");
  };

  const deletePage = (id: string) => {
    if (!canEdit || pages.length <= 1) return;
    const pageIndex = pages.findIndex((page) => page.id === id);
    if (pageIndex < 0) return;
    const remaining = pages
      .map((page) => page.id === activePageId ? { ...page, items } : page)
      .filter((page) => page.id !== id);
    setPages(remaining);
    void deleteRemotePage(workspaceKey, id).catch(() => undefined);
    if (id === activePageId) {
      const nextPage = remaining[Math.min(pageIndex, remaining.length - 1)] ?? remaining[0];
      setActivePageId(nextPage.id);
      replaceItems(nextPage.items);
      setSelected(firstMainHeading(nextPage.items) ?? nextPage.items[0]?.id ?? "");
      setSearch("");
    }
    markUnsaved();
  };

  return {
    authEnabled,
    user,
    canEdit,
    canShare,
    canPublish,
    canManageMembers,
    switchWorkspace,
    signOut,
    items,
    pages,
    activePageId,
    activePageName:
      pages.find((page) => page.id === activePageId)?.name ?? "Home page",
    undoCount,
    redoCount,
    selectedId,
    active,
    tab,
    setTab,
    inspectorTab,
    setInspectorTab,
    device,
    setDevice,
    preview,
    setPreview,
    saveStatus,
    saveError,
    publishOpen,
    setPublishOpen,
    ...ai,
    notice,
    setNotice,
    dismissNotice,
    exportOpen,
    setExportOpen,
    exportTarget,
    setExportTarget,
    zoom,
    setZoom,
    search,
    setSearch,
    filteredItems,
    commit,
    ...layerActions,
    undo,
    redo,
    exportProject,
    exportCode,
    saveNow,
    switchPage,
    addPage,
    renamePage,
    duplicatePage,
    deletePage,
    ...workspaceAccess,
  };
}
