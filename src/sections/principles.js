import { h, mount } from "../core/dom.js";

export function renderPrinciples(list, principles) {
  mount(
    list,
    principles.map((principle, index) =>
      h("li", { class: "principle reveal" }, [
        h("span", { class: "principle__n mono", "aria-hidden": "true", text: String(index + 1).padStart(2, "0") }),
        h("h3", { class: "principle__title", text: principle.title }),
        h("p", { text: principle.text }),
      ]),
    ),
  );
}
