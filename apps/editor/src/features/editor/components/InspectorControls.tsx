import { useState } from "react";

type LengthControlProps = {
  label: string;
  value?: string;
  disabled: boolean;
  onChange: (value: string | undefined) => void;
};

export function LengthControl({
  label,
  value,
  disabled,
  onChange,
}: LengthControlProps) {
  const match = /^(-?\d*\.?\d+)(px|%|rem|vh|vw)$/.exec(value ?? "");
  const unit = value === "auto" ? "auto" : match?.[2] ?? "px";
  const number = match?.[1] ?? "";
  const [draft, setDraft] = useState(number);
  const [editing, setEditing] = useState(false);

  const finishEditing = () => {
    setEditing(false);
    const numericValue = Number(draft);
    const nextNumber = draft.trim() && Number.isFinite(numericValue)
      ? String(numericValue)
      : "0";
    setDraft(nextNumber);
    onChange(`${nextNumber}${unit === "auto" ? "px" : unit}`);
  };

  return (
    <div className="style-control-row">
      <label>{label}</label>
      <div className="length-control">
        <input
          aria-label={label}
          type="text"
          inputMode="decimal"
          disabled={disabled || unit === "auto"}
          value={editing ? draft : number}
          placeholder={unit === "auto" ? "auto" : "0"}
          onFocus={(event) => {
            setDraft(number);
            setEditing(true);
            event.currentTarget.select();
          }}
          onBlur={finishEditing}
          onChange={(event) => {
            const next = event.target.value;
            if (!/^-?\d*\.?\d*$/.test(next)) return;
            setDraft(next);
            const incomplete = ["", "-", ".", "-."].includes(next);
            onChange(incomplete ? undefined : `${next}${unit}`);
          }}
        />
        <select
          aria-label={`${label} unit`}
          disabled={disabled}
          value={unit}
          onChange={(event) => {
            const nextUnit = event.target.value;
            if (nextUnit === "auto") {
              onChange("auto");
              return;
            }

            const currentNumber = editing ? draft : number;
            const nextNumber = currentNumber && Number.isFinite(Number(currentNumber))
              ? String(Number(currentNumber))
              : "0";
            setDraft(nextNumber);
            onChange(`${nextNumber}${nextUnit}`);
          }}
        >
          <option value="px">px</option>
          <option value="%">%</option>
          <option value="rem">rem</option>
          <option value="vh">vh</option>
          <option value="vw">vw</option>
          <option value="auto">auto</option>
        </select>
      </div>
    </div>
  );
}

type ColorControlProps = {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
};

export function ColorControl({
  label,
  value,
  disabled,
  onChange,
}: ColorControlProps) {
  return (
    <label className="color-control">
      <span>{label}</span>
      <input
        aria-label={label}
        type="color"
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <code>{value}</code>
    </label>
  );
}
