import clsx from "clsx";
import type { NodeStyles } from "@visual-builder/document-schema";
import type { EditorLayer, LayerType } from "../../../lib/page-model";
import { Icon, type IconName } from "../../icons/Icon";
import { InspectorContentTab } from "./InspectorContentTab";
import { InspectorStyleTab } from "./InspectorStyleTab";

type IconComponent = typeof Icon;

type InspectorProps = {
  Icon: IconComponent;
  active?: EditorLayer;
  canEdit: boolean;
  inspectorTab: "style" | "content";
  iconFor: (type: LayerType) => IconName;
  onTabChange: (tab: "style" | "content") => void;
  onUpdate: (key: "name" | "text" | "color" | "fontSize" | "level" | "href" | "variant" | "src", value: string | number) => void;
  onUpdateStyle: (key: keyof NodeStyles, value: NodeStyles[keyof NodeStyles]) => void;
  onUploadImage: (file: File) => void;
  uploadingAsset: boolean;
};

export function InspectorPanel({
  Icon,
  active,
  canEdit,
  inspectorTab,
  iconFor,
  onTabChange,
  onUpdate,
  onUpdateStyle,
  onUploadImage,
  uploadingAsset,
}: InspectorProps) {
  return (
    <aside className="right-panel flex min-h-0 w-63.5 flex-none flex-col border-l border-(--editor-border) bg-(--panel-bg) motion-safe:animate-slide-in max-[1120px]:w-56.25 max-[820px]:w-51.25">
      <div className="inspector-header">
        <div><div className="eyebrow-label">INSPECTOR</div><h2>{active?.name ?? "Selection"}</h2></div>
        <button className="small-icon-button" title="More options are not available yet" disabled><Icon name="more" size={17} /></button>
      </div>
      <div className="inspector-tabs flex h-9.5 flex-none gap-5 border-b border-(--editor-border) px-3.75">
        <button className={clsx("relative border-0 bg-transparent px-0.5 text-[10px] font-semibold", inspectorTab === "style" && "selected")} onClick={() => onTabChange("style")}>Style</button>
        <button className={clsx("relative border-0 bg-transparent px-0.5 text-[10px] font-semibold", inspectorTab === "content" && "selected")} onClick={() => onTabChange("content")}>Properties</button>
      </div>
      {inspectorTab === "style" ? (
        <InspectorStyleTab
          active={active}
          canEdit={canEdit}
          iconFor={iconFor}
          onUpdate={onUpdate}
          onUpdateStyle={onUpdateStyle}
        />
      ) : (
        <InspectorContentTab
          active={active}
          canEdit={canEdit}
          onUpdate={(key, value) => onUpdate(key, value)}
          onUploadImage={onUploadImage}
          uploadingAsset={uploadingAsset}
        />
      )}
    </aside>
  );
}
