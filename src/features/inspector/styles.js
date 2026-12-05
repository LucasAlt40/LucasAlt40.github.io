/** Leitura de estilos calculados para o painel do modo inspecionar. */

export function toHex(color) {
  const match = (color || "").match(/rgba?\(([^)]+)\)/);
  if (!match) return color;
  const [r, g, b, alpha = 1] = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  if (alpha === 0) return "transparent";
  const hex = `#${[r, g, b].map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;
  return alpha < 1 ? `${hex} / ${Math.round(alpha * 100)}%` : hex;
}

const px = (value) => Math.round(parseFloat(value) || 0);
const unit = (value) => (value ? `${value}px` : "0");

/** Encurta como no CSS: 4 lados iguais → 1 valor; topo=base e lados iguais → 2 valores. */
export function shorthand(style, property) {
  const [top, right, bottom, left] = ["Top", "Right", "Bottom", "Left"].map((side) => px(style[property + side]));
  if (top === right && right === bottom && bottom === left) return unit(top);
  if (top === bottom && right === left) return `${unit(top)} ${unit(right)}`;
  return [top, right, bottom, left].map(unit).join(" ");
}

export const fontFamily = (style) => style.fontFamily.split(",")[0].replace(/["']/g, "").trim();

const IGNORED_CLASSES = new Set(["reveal", "is-in", "in"]);

export function selectorOf(element) {
  let selector = element.tagName.toLowerCase();
  if (element.id) selector += `#${element.id}`;
  const classes = [...element.classList].filter((name) => !IGNORED_CLASSES.has(name)).slice(0, 2);
  if (classes.length) selector += `.${classes.join(".")}`;
  return selector;
}

export function cssRules(element) {
  const style = getComputedStyle(element);
  const lineHeight = style.lineHeight === "normal" ? "normal" : `${px(style.lineHeight)}px`;
  const rules = [
    { property: "display", value: style.display },
    { property: "font", value: `${style.fontWeight} ${px(style.fontSize)}px/${lineHeight} "${fontFamily(style)}"` },
    { property: "color", value: toHex(style.color), swatch: style.color },
  ];
  const background = toHex(style.backgroundColor);
  if (background !== "transparent") rules.push({ property: "background", value: background, swatch: style.backgroundColor });
  rules.push({ property: "margin", value: shorthand(style, "margin") }, { property: "padding", value: shorthand(style, "padding") });
  if (/grid|flex/.test(style.display)) rules.push({ property: "gap", value: style.gap === "normal" ? "0" : style.gap });
  if (px(style.borderTopLeftRadius)) rules.push({ property: "border-radius", value: `${px(style.borderTopLeftRadius)}px` });
  return rules;
}

export const boxSides = (style, property, suffix = "") =>
  ["Top", "Right", "Bottom", "Left"].map((side) => px(style[`${property}${side}${suffix}`]));
