import clsx from "clsx";
import type { NodeStyles } from "@visual-builder/document-schema";
import type { EditorLayer, LayerType } from "../../../lib/page-model";
import { Icon, type IconName } from "../../icons/Icon";
import { styleControlSections } from "../inspector/style-control-registry";
import { ColorControl, LengthControl } from "./InspectorControls";
import { boxSideValue } from "./inspector-style-utils";

type InspectorStyleTabProps = {
  active?: EditorLayer;
  canEdit: boolean;
  iconFor: (type: LayerType) => IconName;
  onUpdate: (key: "name" | "text" | "color" | "fontSize" | "level" | "href" | "variant" | "src", value: string | number) => void;
  onUpdateStyle: (key: keyof NodeStyles, value: NodeStyles[keyof NodeStyles]) => void;
};

const fontFamilies = [
  "DM Sans", "Manrope", "Inter", "Poppins", "Montserrat", "Roboto", "Open Sans",
  "Source Sans 3", "Space Grotesk", "Playfair Display", "Lora", "Merriweather", "Arial", "Georgia",
];

const boxSpacingFields: Array<{ key: keyof NodeStyles; shorthand: keyof NodeStyles; side: number; label: string }> = [
  { key: "paddingTop", shorthand: "padding", side: 0, label: "Padding top" },
  { key: "paddingRight", shorthand: "padding", side: 1, label: "Padding right" },
  { key: "paddingBottom", shorthand: "padding", side: 2, label: "Padding bottom" },
  { key: "paddingLeft", shorthand: "padding", side: 3, label: "Padding left" },
  { key: "marginTop", shorthand: "margin", side: 0, label: "Margin top" },
  { key: "marginRight", shorthand: "margin", side: 1, label: "Margin right" },
  { key: "marginBottom", shorthand: "margin", side: 2, label: "Margin bottom" },
  { key: "marginLeft", shorthand: "margin", side: 3, label: "Margin left" },
];

export function InspectorStyleTab({
  active,
  canEdit,
  iconFor,
  onUpdate,
  onUpdateStyle,
}: InspectorStyleTabProps) {
  const styles = active?.styles ?? {};
  return (
    <div className="inspector-body">
          <div className="selection-chip">
            <span className="chip-icon"><Icon name={iconFor(active?.type ?? "heading")} size={14} /></span>
            <span>{active?.type ?? "element"}</span>
          </div>
          {styleControlSections.map(({ label, controls }) => (
            <section className="inspector-section animate-fade-in" key={label}>
              <div className="section-label">{label}<Icon name="chevron" size={14} /></div>
              {controls.map((control) => {
                const key = control.key as keyof NodeStyles;
                const visible = !control.visibleWhen || control.visibleWhen.values.includes(
                  String(styles[control.visibleWhen.key as keyof NodeStyles] ?? "block"),
                );
                const enabled = !control.enabledWhen || control.enabledWhen.values.includes(
                  String(styles[control.enabledWhen.key as keyof NodeStyles] ?? "block"),
                );
                if (!visible) return null;

                return (
                  <label className={clsx("control-row text-[10px] leading-tight text-(--text-secondary)", !enabled && "opacity-60")} htmlFor={`style-${String(key)}`} key={`${active?.id ?? "selection"}-${control.key}`}>
                    <span className="text-[10px] leading-tight text-(--text-secondary)">{control.label}</span>
                    <select
                      id={`style-${String(key)}`}
                      className="select-control"
                      disabled={!canEdit || !enabled}
                      value={String(styles[key] ?? control.defaultValue)}
                      onChange={(event) => onUpdateStyle(key, event.target.value as NodeStyles[keyof NodeStyles])}
                    >
                      {control.options.map(({ label: optionLabel, value }) => (
                        <option key={value} value={value}>{optionLabel}</option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </section>
          ))}
          <section className="inspector-section">
            <div className="section-label">Spacing <Icon name="chevron" size={14} /></div>
            <div className="style-field-grid">
              {boxSpacingFields.map(({ key, shorthand, side, label }) => (
                <LengthControl key={`${active?.id ?? "selection"}-${key}`} label={label} value={styles[key] as string | undefined ?? boxSideValue(styles[shorthand] as string | undefined, side)} disabled={!canEdit} onChange={(value) => onUpdateStyle(key, value)} />
              ))}
            </div>
            <LengthControl key={`${active?.id ?? "selection"}-gap`} label="Gap" value={styles.gap} disabled={!canEdit} onChange={(value) => onUpdateStyle("gap", value)} />
          </section>
          <section className="inspector-section">
            <div className="section-label">Size <Icon name="chevron" size={14} /></div>
            <div className="style-field-grid">
              <LengthControl key={`${active?.id ?? "selection"}-width`} label="Width" value={styles.width} disabled={!canEdit} onChange={(value) => onUpdateStyle("width", value)} />
              <LengthControl key={`${active?.id ?? "selection"}-height`} label="Height" value={styles.height} disabled={!canEdit} onChange={(value) => onUpdateStyle("height", value)} />
              <LengthControl key={`${active?.id ?? "selection"}-min-width`} label="Min width" value={styles.minWidth} disabled={!canEdit} onChange={(value) => onUpdateStyle("minWidth", value)} />
              <LengthControl key={`${active?.id ?? "selection"}-min-height`} label="Min height" value={styles.minHeight} disabled={!canEdit} onChange={(value) => onUpdateStyle("minHeight", value)} />
              <LengthControl key={`${active?.id ?? "selection"}-max-width`} label="Max width" value={styles.maxWidth} disabled={!canEdit} onChange={(value) => onUpdateStyle("maxWidth", value)} />
              <LengthControl key={`${active?.id ?? "selection"}-max-height`} label="Max height" value={styles.maxHeight} disabled={!canEdit} onChange={(value) => onUpdateStyle("maxHeight", value)} />
            </div>
          </section>
          <section className="inspector-section">
            <div className="section-label">Typography <Icon name="chevron" size={14} /></div>
            <div className="control-row">
              <label htmlFor="font-style">Font</label>
              <select id="font-style" className="select-control" disabled={!canEdit} value={active?.styles?.fontFamily ?? "DM Sans"} onChange={(event) => onUpdateStyle("fontFamily", event.target.value)}>
                {fontFamilies.map((font) => <option key={font}>{font}</option>)}
              </select>
            </div>
            <div className="control-row">
              <label>Size</label>
              <label className="number-control"><input aria-label="Font size" type="number" min="8" max="144" disabled={!canEdit} value={active?.fontSize ?? (active?.type === "heading" ? 72 : 16)} onChange={(event) => onUpdate("fontSize", Number(event.target.value))} /><span>px</span></label>
            </div>
            <div className="control-row">
              <label htmlFor="weight-style">Weight</label>
              <select id="weight-style" className="select-control" disabled={!canEdit} value={String(active?.styles?.fontWeight ?? (active?.type === "heading" ? 600 : 400))} onChange={(event) => onUpdateStyle("fontWeight", Number(event.target.value))}>
                <option value="400">Regular</option><option value="500">Medium</option><option value="600">Semibold</option><option value="700">Bold</option>
              </select>
            </div>
            <div className="control-row">
              <label htmlFor="line-height-style">Line height</label>
              <input id="line-height-style" className="text-style-control" disabled={!canEdit} placeholder="1.4" value={String(styles.lineHeight ?? "")} onChange={(event) => onUpdateStyle("lineHeight", event.target.value || undefined)} />
            </div>
            <div className="control-row">
              <label htmlFor="letter-spacing-style">Letter spacing</label>
              <input id="letter-spacing-style" className="text-style-control" disabled={!canEdit} placeholder="0px" value={styles.letterSpacing ?? ""} onChange={(event) => onUpdateStyle("letterSpacing", event.target.value || undefined)} />
            </div>
            <div className="control-row">
              <label htmlFor="decoration-style">Decoration</label>
              <select id="decoration-style" className="select-control" disabled={!canEdit} value={styles.textDecoration ?? "none"} onChange={(event) => onUpdateStyle("textDecoration", event.target.value as NodeStyles["textDecoration"])}>
                <option value="none">None</option><option value="underline">Underline</option><option value="line-through">Strike through</option>
              </select>
            </div>
          </section>
          <section className="inspector-section">
            <div className="section-label">Appearance <Icon name="chevron" size={14} /></div>
            <ColorControl label="Text color" value={active?.color ?? "#20231f"} disabled={!canEdit} onChange={(value) => onUpdate("color", value)} />
            <ColorControl label="Background" value={styles.backgroundColor ?? "#ffffff"} disabled={!canEdit} onChange={(value) => onUpdateStyle("backgroundColor", value)} />
            <div className="style-field-grid">
              <LengthControl key={`${active?.id ?? "selection"}-border-radius`} label="Radius" value={styles.borderRadius} disabled={!canEdit} onChange={(value) => onUpdateStyle("borderRadius", value)} />
              <LengthControl key={`${active?.id ?? "selection"}-border-width`} label="Border width" value={styles.borderWidth} disabled={!canEdit} onChange={(value) => onUpdateStyle("borderWidth", value)} />
            </div>
            <div className="control-row">
              <label htmlFor="border-style">Border style</label>
              <select id="border-style" className="select-control" disabled={!canEdit} value={styles.borderStyle ?? "solid"} onChange={(event) => onUpdateStyle("borderStyle", event.target.value as NodeStyles["borderStyle"])}>
                <option value="none">None</option><option value="solid">Solid</option><option value="dashed">Dashed</option><option value="dotted">Dotted</option>
              </select>
            </div>
            <ColorControl label="Border color" value={styles.borderColor ?? "#d9d9dd"} disabled={!canEdit} onChange={(value) => onUpdateStyle("borderColor", value)} />
            <div className="control-row">
              <label htmlFor="shadow-style">Shadow</label>
              <select id="shadow-style" className="select-control" disabled={!canEdit} value={styles.boxShadow ?? "none"} onChange={(event) => onUpdateStyle("boxShadow", event.target.value || undefined)}>
                <option value="none">None</option><option value="0 1px 4px #00000020">Soft</option><option value="0 8px 24px #00000018">Raised</option><option value="0 12px 36px #00000030">Strong</option>
              </select>
            </div>
            <div className="control-row">
              <label htmlFor="overflow-style">Overflow</label>
              <select id="overflow-style" className="select-control" disabled={!canEdit} value={styles.overflow ?? "visible"} onChange={(event) => onUpdateStyle("overflow", event.target.value as NodeStyles["overflow"])}>
                <option value="visible">Visible</option><option value="hidden">Hidden</option><option value="auto">Scroll</option>
              </select>
            </div>
            <div className="style-control-row opacity-control">
              <label htmlFor="opacity-style">Opacity · {Math.round((styles.opacity ?? 1) * 100)}%</label>
              <input id="opacity-style" type="range" min="0" max="100" value={Math.round((styles.opacity ?? 1) * 100)} disabled={!canEdit} onChange={(event) => onUpdateStyle("opacity", Number(event.target.value) / 100)} />
            </div>
          </section>
        </div>
  );
}
