import { useRef } from "react";
import type { EditorLayer } from "../../../lib/page-model";
import { IMAGE_UPLOAD_ACCEPT } from "../../../lib/api-client";

type InspectorContentTabProps = {
  active?: EditorLayer;
  canEdit: boolean;
  onUpdate: (
    key: "name" | "text" | "level" | "href" | "variant" | "src",
    value: string,
  ) => void;
  onUploadImage: (file: File) => void;
  uploadingAsset: boolean;
};

export function InspectorContentTab({
  active,
  canEdit,
  onUpdate,
  onUploadImage,
  uploadingAsset,
}: InspectorContentTabProps) {
  const imageInput = useRef<HTMLInputElement>(null);

  return (
    <div className="inspector-body content-body">
      <label className="field-label">
        Layer name
        <input
          value={active?.name ?? ""}
          disabled={!canEdit}
          onChange={(event) => onUpdate("name", event.target.value)}
        />
      </label>
      <label className="field-label">
        {active?.type === "image"
          ? "Alt text"
          : active?.type === "button"
            ? "Button label"
            : "Text content"}
        <textarea
          rows={4}
          value={active?.text ?? ""}
          disabled={!canEdit}
          onChange={(event) => onUpdate("text", event.target.value)}
        />
      </label>

      {active?.type === "button" && (
        <>
          <label className="field-label">
            Link URL
            <input
              type="url"
              value={active.href ?? "#"}
              disabled={!canEdit}
              placeholder="https://example.com"
              onChange={(event) => onUpdate("href", event.target.value)}
            />
          </label>
          <label className="field-label">
            Button style
            <select
              className="select-control"
              value={active.variant ?? "primary"}
              disabled={!canEdit}
              onChange={(event) => onUpdate("variant", event.target.value)}
            >
              <option value="primary">Primary</option>
              <option value="secondary">Secondary</option>
              <option value="outline">Outline</option>
            </select>
          </label>
        </>
      )}

      {active?.type === "heading" && (
        <label className="field-label">
          Heading level
          <select
            className="select-control"
            disabled={!canEdit}
            value={active.level ?? "h1"}
            onChange={(event) => onUpdate("level", event.target.value)}
          >
            <option value="h1">H1 · Main heading</option>
            <option value="h2">H2 · Section heading</option>
            <option value="h3">H3</option>
            <option value="h4">H4</option>
            <option value="h5">H5</option>
            <option value="h6">H6</option>
          </select>
        </label>
      )}

      {active?.type === "image" && (
        <>
          <label className="field-label">
            Image URL
            <input
              type="url"
              value={active.src ?? ""}
              disabled={!canEdit}
              placeholder="https://example.com/image.png"
              onChange={(event) => onUpdate("src", event.target.value)}
            />
          </label>
          <input
            ref={imageInput}
            hidden
            type="file"
            accept={IMAGE_UPLOAD_ACCEPT}
            disabled={uploadingAsset}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onUploadImage(file);
              event.target.value = "";
            }}
          />
          <button
            className="modal-primary"
            disabled={!canEdit || uploadingAsset}
            aria-busy={uploadingAsset}
            onClick={() => imageInput.current?.click()}
          >
            {uploadingAsset ? "Uploading image…" : "Replace image"}
          </button>
          {active.src && (
            <img
              className="inspector-image-preview"
              src={active.src}
              alt={active.text}
            />
          )}
        </>
      )}

      <p className="field-help">Changes update the canvas instantly.</p>
    </div>
  );
}
