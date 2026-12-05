export const $ = (selector, scope = document) => scope.querySelector(selector);
export const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

/**
 * Fábrica de elementos: h("a", { class: "btn", href, text: "Oi", on: { click } }, [filhos]).
 * Valores null/false não viram atributo; filhos null/false são ignorados.
 */
export function h(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === "text") node.textContent = value;
    else if (key === "on") for (const [type, handler] of Object.entries(value)) node.addEventListener(type, handler);
    else if (key === "dataset") Object.assign(node.dataset, value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...[children].flat(Infinity).filter((child) => child != null && child !== false));
  return node;
}

export function svg(tag, attrs = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

export const mount = (target, nodes) => target.replaceChildren(...nodes);

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
