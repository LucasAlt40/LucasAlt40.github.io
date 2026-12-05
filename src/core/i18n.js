import { $$ } from "./dom.js";

export function createI18n(content, store) {
  return {
    get lang() {
      return store.state.lang === "en" ? "en" : "pt";
    },
    get dict() {
      return content[this.lang];
    },
  };
}

/**
 * Traduz o HTML estático:
 *   data-i18n="chave"                       → textContent
 *   data-i18n-attr="aria-label:chave;alt:x" → atributos
 */
export function translateStatic(ui, scope = document) {
  for (const node of $$("[data-i18n]", scope)) node.textContent = ui[node.dataset.i18n] ?? "";
  for (const node of $$("[data-i18n-attr]", scope)) {
    for (const pair of node.dataset.i18nAttr.split(";")) {
      const [attr, key] = pair.split(":").map((part) => part.trim());
      node.setAttribute(attr, ui[key] ?? "");
    }
  }
}
