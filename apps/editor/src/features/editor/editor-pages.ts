import {
  flattenLayers,
  pageTemplate,
  pageToLayers,
  parseSavedLayers,
  type EditorLayer,
} from "../../lib/page-model";
import type { EditorPage } from "./useEditorSave";

export const initialItems = pageToLayers(pageTemplate);

export function firstMainHeading(layers: EditorLayer[]) {
  return flattenLayers(layers).find(
    ({ item }) => item.type === "heading" && item.level === "h1",
  )?.item.id;
}

export const initialSelection =
  firstMainHeading(initialItems) ?? initialItems[0]?.id ?? "";

export function readPages(
  key: string,
  userId: string,
  authEnabled: boolean,
): EditorPage[] {
  try {
    const serialized = localStorage.getItem(`canvas-builder-pages:${key}`);
    if (serialized) {
      const value: unknown = JSON.parse(serialized);
      if (Array.isArray(value)) {
        const pages = value.flatMap((page): EditorPage[] => {
          if (
            typeof page !== "object" ||
            page === null ||
            !("id" in page) ||
            !("name" in page) ||
            !("items" in page)
          ) {
            return [];
          }

          const items = parseSavedLayers(JSON.stringify(page.items));
          return typeof page.id === "string" &&
            typeof page.name === "string" &&
            items
            ? [{ id: page.id, name: page.name, items }]
            : [];
        });
        if (pages.length) return pages;
      }
    }

    const oldPage =
      localStorage.getItem(`canvas-builder-page:${key}`) ??
      localStorage.getItem(`canvas-builder-page:${userId}`) ??
      (!authEnabled ? localStorage.getItem("canvas-builder-page") : null);

    return [
      {
        id: "home-page",
        name: "Home page",
        items: parseSavedLayers(oldPage) ?? initialItems,
      },
    ];
  } catch {
    // Storage may be disabled or contain malformed data. Start with the default page.
    return [{ id: "home-page", name: "Home page", items: initialItems }];
  }
}
