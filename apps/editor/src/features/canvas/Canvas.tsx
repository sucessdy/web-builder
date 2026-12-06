import {
  createElement,
  useMemo,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";

import type {
  PageNode,
} from "@visual-builder/document-schema";
import { layersToPage, type EditorLayer } from "../../lib/page-model";
import { Icon } from "../icons/Icon";

type CanvasProps = {
  items: EditorLayer[];
  selectedId: string;
  preview: boolean;
  canEdit: boolean;
  onSelect: (id: string) => void;
  onDelete: () => void;
};

export function Canvas({
  items,
  selectedId,
  preview,
  canEdit,
  onSelect,
  onDelete,
}: CanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [toolbarPosition, setToolbarPosition] = useState<{ top: number; left: number }>();
  const document = useMemo(
    () => layersToPage(items),
    [items],
  );

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || preview || !canEdit || !selectedId) {
      setToolbarPosition(undefined);
      return;
    }

    const updateToolbarPosition = () => {
      const selectedElement = Array.from(
        canvas.querySelectorAll<HTMLElement>("[data-node-id]"),
      ).find((element) => element.dataset.nodeId === selectedId);
      if (!selectedElement) {
        setToolbarPosition(undefined);
        return;
      }

      const canvasBounds = canvas.getBoundingClientRect();
      const elementBounds = selectedElement.getBoundingClientRect();
      const zoom = Number(
        getComputedStyle(canvas.closest(".page-canvas") ?? canvas)
          .transform.match(/matrix\(([^,]+)/)?.[1] ?? 1,
      );
      const scale = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;

      setToolbarPosition({
        top: Math.max(50, (elementBounds.top - canvasBounds.top) / scale),
        left: Math.min(
          Math.max(0, (elementBounds.left - canvasBounds.left) / scale),
          Math.max(0, canvas.clientWidth - 88),
        ),
      });
    };

    updateToolbarPosition();
    const observer = new ResizeObserver(updateToolbarPosition);
    observer.observe(canvas);
    window.addEventListener("resize", updateToolbarPosition);
    window.addEventListener("scroll", updateToolbarPosition, true);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateToolbarPosition);
      window.removeEventListener("scroll", updateToolbarPosition, true);
    };
  }, [canEdit, items, preview, selectedId]);

  return (
    <div className="rendered-page" ref={canvasRef}>
      <CanvasNode
        node={document.root}
        selectedId={selectedId}
        preview={preview}
        onSelect={onSelect}
      />
      {!preview && canEdit && toolbarPosition && (
        <div
          className="selection-toolbar"
          style={{ top: toolbarPosition.top, left: toolbarPosition.left }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            title="Delete selected element"
            aria-label="Delete selected element"
            onClick={onDelete}
          >
            <Icon name="trash" size={16} />
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );
}

function CanvasNode({
  node,
  selectedId,
  preview,
  onSelect,
}: {
  node: PageNode;
  selectedId: string;
  preview: boolean;
  onSelect: (id: string) => void;
}) {
  if (node.visible === false) return null;

  const props = node.props;
  const children = node.children.map((child) => (
    <CanvasNode
      key={child.id}
      node={child}
      selectedId={selectedId}
      preview={preview}
      onSelect={onSelect}
    />
  ));
  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (preview) return;
    event.stopPropagation();
    if (node.type === "button") event.preventDefault();

    // Section text belongs to its parent section.
    const id = node.id.endsWith("__text")
      ? node.id.slice(0, -"__text".length)
      : node.id;
    onSelect(id);
  };
  const common = {
    id: node.id,
    "data-node-id": node.id,
    "data-node-type": node.type,
    "data-selected": !preview && node.id === selectedId ? "true" : undefined,
    className: preview ? undefined : "selectable",
    style: node.styles as CSSProperties,
    onClick: handleClick,
  };

  switch (node.type) {
    case "container":
      return <div {...common}>{children}</div>;
    case "heading": {
      const requestedLevel = props.level;
      const level =
        typeof requestedLevel === "string" && /^h[1-6]$/.test(requestedLevel)
          ? requestedLevel
          : "h1";
      return createElement(level, common, String(props.text ?? ""), children);
    }
    case "text":
      return <p {...common}>{String(props.text ?? "")}{children}</p>;
    case "button":
      return (
        <a {...common} href={String(props.href ?? "#")}>
          {String(props.label ?? "")}{children}
        </a>
      );
    case "image":
      return (
        <img
          {...common}
          src={String(props.src ?? "")}
          alt={String(props.alt ?? "")}
          style={
            {
              ...node.styles,
              objectFit: String(props.objectFit ?? "cover"),
            } as CSSProperties
          }
        />
      );
  }
}
