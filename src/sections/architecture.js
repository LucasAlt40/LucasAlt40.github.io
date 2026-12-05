import { $, h, mount } from "../core/dom.js";
import { textList } from "./shared.js";

export function renderArchitecture(section, architecture) {
  mount($("[data-arch-text]", section), architecture.text.map((text) => h("p", { text })));
  mount($("[data-arch-done]", section), textList(architecture.done));
  mount($("[data-arch-study]", section), textList(architecture.studying));
}
