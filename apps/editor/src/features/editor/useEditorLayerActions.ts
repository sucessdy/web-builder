import { useState } from "react";
import type { NodeStyles } from "@visual-builder/document-schema";
import { uploadImage } from "../../lib/api-client";
import {
  findLayer,
  findParentLayer,
  removeLayerTree,
  updateLayerTree,
  type EditorLayer,
  type LayerType,
} from "../../lib/page-model";
import { initialItems, initialSelection } from "./editor-pages";
import { layerConfig } from "./layer-config";
import { createLayout } from "./layouts/create-layout";
import type { LayoutId } from "./layouts/layout-registry";
import { insertPresets, type InsertPresetId } from "./insert-presets";

type EditableLayerField =
  | "name"
  | "text"
  | "color"
  | "fontSize"
  | "level"
  | "styles"
  | "href"
  | "variant"
  | "src";

type UseEditorLayerActionsOptions = {
  items: EditorLayer[];
  selectedId: string;
  active?: EditorLayer;
  canEdit: boolean;
  commit: (items: EditorLayer[]) => void;
  setSelected: (id: string) => void;
  setSearch: (search: string) => void;
  setTab: (tab: "layers" | "blocks") => void;
  setNotice: (message: string) => void;
};

function insertAtSelection(
  items: EditorLayer[],
  selectedId: string,
  item: EditorLayer,
): EditorLayer[] {
  const selectedLayer = findLayer(items, selectedId);
  const selectedParent = findParentLayer(items, selectedId);
  const section =
    selectedLayer?.type === "section"
      ? selectedLayer
      : selectedParent?.type === "section"
        ? selectedParent
        : undefined;

  if (!section) return [...items, item];

  const existingChildren = section.children ?? [
    {
      id: `${section.id}__text`,
      type: "text" as const,
      name: `${section.name} content`,
      text: section.text,
      visible: true,
    },
  ];

  return updateLayerTree(items, section.id, (layer) => ({
    ...layer,
    children: [...existingChildren, item],
  }));
}

export function useEditorLayerActions({
  items,
  selectedId,
  active,
  canEdit,
  commit,
  setSelected,
  setSearch,
  setTab,
  setNotice,
}: UseEditorLayerActionsOptions) {
  const [uploadingAsset, setUploadingAsset] = useState(false);

  const update = (key: EditableLayerField, value: string | number | NodeStyles) => {
    if (!canEdit) return;

    commit(
      updateLayerTree(items, selectedId, (item) => {
        if (key !== "text" || item.type !== "section") {
          return { ...item, [key]: value };
        }

        let updatedFirstText = false;
        const children = item.children?.map((child) => {
          if (updatedFirstText || child.type !== "text") return child;
          updatedFirstText = true;
          return { ...child, text: String(value) };
        });

        return { ...item, text: String(value), children };
      }),
    );
  };

  const updateStyle = (
    key: keyof NodeStyles,
    value: NodeStyles[keyof NodeStyles],
  ) => {
    if (!canEdit) return;
    update("styles", { ...active?.styles, [key]: value });
  };

  const finishInsert = (id: string) => {
    setSelected(id);
    setSearch("");
    setTab("layers");
  };

  const addItem = (type: LayerType) => {
    if (!canEdit) return;

    const id = `${type}-${crypto.randomUUID()}`;
    const config = layerConfig[type];
    const item: EditorLayer = {
      id,
      type,
      name: config.label,
      text: config.defaultText,
      visible: true,
      styles: config.styles,
      ...(type === "image" ? { src: "/assets/hero.png" } : {}),
    };

    commit(insertAtSelection(items, selectedId, item));
    finishInsert(id);
  };

  const addInsertPreset = (presetId: InsertPresetId) => {
    if (!canEdit) return;
    const preset = insertPresets.find(({ id }) => id === presetId);
    if (!preset) return;

    const id = `${preset.id}-${crypto.randomUUID()}`;
    const item: EditorLayer = {
      id,
      type: preset.type,
      name: preset.label,
      text: preset.text,
      visible: true,
      href: preset.href,
      variant: preset.variant,
      styles: preset.styles,
    };

    commit(insertAtSelection(items, selectedId, item));
    finishInsert(id);
  };

  const addLayout = (layoutType: LayoutId) => {
    if (!canEdit) return;
    const id = `${layoutType}-${crypto.randomUUID()}`;
    const { layer, selectedId: nextSelection } = createLayout(layoutType, id);
    commit([...items, layer]);
    finishInsert(nextSelection);
  };

  const addAsset = async (file: File) => {
    if (!canEdit || uploadingAsset) return;

    setUploadingAsset(true);
    setNotice("Uploading image…");
    try {
      const src = await uploadImage(file);
      const selectedLayer = findLayer(items, selectedId);

      if (selectedLayer?.type === "image") {
        commit(
          updateLayerTree(items, selectedId, (item) => ({
            ...item,
            src,
            text: file.name,
          })),
        );
        setNotice("Image replaced successfully.");
        return;
      }

      const id = `image-${crypto.randomUUID()}`;
      const image: EditorLayer = {
        id,
        type: "image",
        name: file.name,
        text: file.name,
        src,
        visible: true,
      };
      commit(insertAtSelection(items, selectedId, image));
      finishInsert(id);
      setNotice("Image uploaded and added to the page.");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Could not load the image.",
      );
    } finally {
      setUploadingAsset(false);
    }
  };

  const removeItem = () => {
    if (!canEdit || !findLayer(items, selectedId)) return;
    const nextItems = removeLayerTree(items, selectedId);
    commit(nextItems);
    setSelected(nextItems[0]?.id ?? "");
  };

  const reorderItems = (draggedId: string, targetId: string) => {
    if (!canEdit || draggedId === targetId) return;
    const nextItems = [...items];
    const draggedIndex = nextItems.findIndex((item) => item.id === draggedId);
    const targetIndex = nextItems.findIndex((item) => item.id === targetId);
    if (draggedIndex < 0 || targetIndex < 0) return;

    const [draggedItem] = nextItems.splice(draggedIndex, 1);
    nextItems.splice(targetIndex, 0, draggedItem);
    commit(nextItems);
  };

  const selectItem = (id: string) => setSelected(id);

  const toggleVisibility = (id: string) => {
    if (!findLayer(items, id)) return;
    commit(
      updateLayerTree(items, id, (item) => ({
        ...item,
        visible: !item.visible,
      })),
    );
  };

  const loadDemoSite = () => {
    if (!canEdit) return;
    commit(initialItems);
    setSelected(initialSelection);
    setTab("layers");
    setNotice("Loaded the canvas AI demo website. Edit any layer or style.");
  };

  const iconFor = (type: LayerType) => layerConfig[type].icon;

  return {
    update,
    updateStyle,
    addItem,
    addInsertPreset,
    addLayout,
    addAsset,
    uploadingAsset,
    removeItem,
    reorderItems,
    selectItem,
    toggleVisibility,
    loadDemoSite,
    iconFor,
  };
}
