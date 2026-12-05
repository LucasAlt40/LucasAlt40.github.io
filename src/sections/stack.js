import { h, mount } from "../core/dom.js";

export function renderStack(list, stack) {
  mount(
    list,
    stack.map((group) => h("div", { class: "reveal" }, [h("dt", { class: "mono", text: group.label }), h("dd", { text: group.text })])),
  );
}
