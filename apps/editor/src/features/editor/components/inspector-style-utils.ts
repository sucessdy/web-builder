export function boxSideValue(
  value: string | undefined,
  side: number,
): string | undefined {
  if (!value) return undefined;

  const parts = value.trim().split(/\s+/);
  const valueAtSide =
    parts.length === 1
      ? parts[0]
      : parts.length === 2
        ? side === 0 || side === 2
          ? parts[0]
          : parts[1]
        : parts.length === 3
          ? side === 0
            ? parts[0]
            : side === 2
              ? parts[2]
              : parts[1]
          : parts[side];

  if (!valueAtSide) return undefined;
  if (valueAtSide === "auto") return "auto";
  return /^-?\d*\.?\d+$/.test(valueAtSide)
    ? `${valueAtSide}px`
    : valueAtSide;
}
