import { h } from "../../core/dom.js";
import { boxSides, cssRules, fontFamily, selectorOf, toHex } from "./styles.js";

const root = document.documentElement;
const IGNORED = ".ix, .ix-bar, .ix-panel, .dock, .pal-pop, .gx";
const VOID_TAGS = /^(img|input|br|hr|meta|link)$/;
const CRUMB_DEPTH = 4;
const MAX_ATTRIBUTES = 4;

const span = (className, text) => h("span", { class: className, text });
const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 3)}…` : text);

/**
 * "DevTools" de mentira por cima da própria página: caixa de margem/padding ao passar o mouse,
 * e um painel com caminho, HTML e CSS calculado ao clicar.
 */
export class Inspector {
  #enabled = false;
  #hovered = null;
  #pinned = null;
  #frame = 0;

  constructor({ i18n, onExit }) {
    this.i18n = i18n;
    this.onExit = onExit;

    this.layer = h("div", { class: "ix", hidden: true, "aria-hidden": "true" }, [
      (this.marginBox = h("div", { class: "ix-margin" })),
      (this.paddingBox = h("div", { class: "ix-padding" })),
      (this.tooltip = h("div", { class: "ix-tip" })),
    ]);
    this.bar = h("div", { class: "ix-bar mono", role: "status", hidden: true });
    this.panel = h("aside", { class: "ix-panel mono", hidden: true });
    document.body.append(this.layer, this.bar, this.panel);
  }

  get text() {
    return this.i18n.dict.inspector;
  }

  setEnabled(enabled) {
    if (enabled === this.#enabled) return;
    this.#enabled = enabled;
    root.classList.toggle("inspect", enabled);
    this.bar.hidden = !enabled;
    const method = enabled ? "addEventListener" : "removeEventListener";
    document[method]("mousemove", this.#onMove, true);
    document[method]("click", this.#onClick, true);
    document[method]("keydown", this.#onKey, true);
    root[method]("mouseleave", this.#onLeave);
    window[method]("scroll", this.#schedule, true);
    window[method]("resize", this.#schedule);
    if (enabled) {
      this.#renderBar();
    } else {
      this.#hovered = this.#pinned = null;
      this.panel.hidden = this.layer.hidden = true;
    }
  }

  /** Reaplica os textos depois de trocar de idioma. */
  refresh() {
    if (!this.#enabled) return;
    this.#renderBar();
    if (this.#pinned) this.#pin(this.#pinned);
  }

  #isOwn(target) {
    return !target || target === document.body || target === root || target.closest(IGNORED);
  }

  #onMove = (event) => {
    const target = this.#isOwn(event.target) ? null : event.target;
    if (target === this.#hovered) return;
    this.#hovered = target;
    this.#schedule();
  };

  #onClick = (event) => {
    if (this.#isOwn(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    this.#pin(event.target);
  };

  #onKey = (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    if (this.#pinned) this.#unpin();
    else this.onExit();
  };

  #onLeave = () => {
    this.#hovered = null;
    this.#schedule();
  };

  #schedule = () => {
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(() => this.#highlight(this.#hovered ?? this.#pinned));
  };

  #highlight(element) {
    if (!element?.isConnected) {
      this.layer.hidden = true;
      return;
    }
    this.layer.hidden = false;
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const margin = boxSides(style, "margin").map((value) => Math.max(0, value));
    const inner = boxSides(style, "border", "Width").map((border, index) => border + boxSides(style, "padding")[index]);

    Object.assign(this.marginBox.style, {
      left: `${rect.left - margin[3]}px`,
      top: `${rect.top - margin[0]}px`,
      width: `${rect.width + margin[1] + margin[3]}px`,
      height: `${rect.height + margin[0] + margin[2]}px`,
      borderWidth: margin.map((value) => `${value}px`).join(" "),
    });
    Object.assign(this.paddingBox.style, {
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      borderWidth: inner.map((value) => `${value}px`).join(" "),
    });

    const swatch = h("i");
    swatch.style.background = style.color;
    this.tooltip.replaceChildren(
      h("div", { class: "ix-tip__head" }, [h("b", { text: selectorOf(element) }), span("", `${Math.round(rect.width)} × ${Math.round(rect.height)}`)]),
      h("div", { class: "ix-tip__row" }, [swatch, span("", `${Math.round(parseFloat(style.fontSize))}px ${fontFamily(style)} · ${toHex(style.color)}`)]),
    );

    const { offsetWidth: width, offsetHeight: height } = this.tooltip;
    const x = Math.min(Math.max(8, rect.left), innerWidth - width - 8);
    let y = rect.top - height - 8 - margin[0];
    if (y < 8) y = Math.min(innerHeight - height - 8, rect.bottom + margin[2] + 8);
    this.tooltip.style.transform = `translate(${x}px, ${y}px)`;
  }

  #renderBar() {
    const text = this.text;
    this.bar.replaceChildren(
      span("ix-bar__dot", ""),
      span("", text.bar),
      span("ix-dim", text.hint),
      h("button", { type: "button", text: `${text.exit} ✕`, on: { click: () => this.onExit() } }),
    );
  }

  #pin(element) {
    this.#pinned = element;
    const text = this.text;
    this.panel.replaceChildren(
      h("header", { class: "ix-panel__head" }, [
        h("div", { class: "ix-tabs" }, [span("is-on", text.elements), span("", text.styles)]),
        h("button", {
          type: "button",
          class: "ix-close",
          "aria-label": text.close,
          text: "×",
          on: {
            click: (event) => {
              event.stopPropagation();
              this.#unpin();
            },
          },
        }),
      ]),
      this.#breadcrumbs(element),
      this.#htmlSnippet(element),
      this.#cssSnippet(element),
    );
    this.panel.hidden = false;
    this.#schedule();
  }

  #unpin() {
    this.#pinned = null;
    this.panel.hidden = true;
    this.#schedule();
  }

  #breadcrumbs(element) {
    const path = [];
    for (let node = element; node && node !== document.body; node = node.parentElement) path.unshift(node);
    const items = path.slice(-CRUMB_DEPTH).flatMap((node, index, list) => [
      h("button", {
        type: "button",
        text: selectorOf(node),
        "aria-current": node === element ? "true" : null,
        on: {
          click: (event) => {
            event.stopPropagation();
            this.#pin(node);
          },
        },
      }),
      index < list.length - 1 ? span("ix-dim", "›") : null,
    ]);
    return h("nav", { class: "ix-crumbs" }, items);
  }

  #htmlSnippet(element) {
    const tag = element.tagName.toLowerCase();
    const attributes = [...element.attributes]
      .filter((attribute) => attribute.name !== "style")
      .slice(0, MAX_ATTRIBUTES)
      .flatMap((attribute) => [
        " ",
        span("ix-attr", attribute.name),
        attribute.value && [span("ix-pun", '="'), span("ix-val", truncate(attribute.value, 48)), span("ix-pun", '"')],
      ]);
    const open = [span("ix-pun", "<"), span("ix-tag", tag), attributes, span("ix-pun", ">")];
    if (VOID_TAGS.test(tag)) return h("pre", { class: "ix-code" }, open);
    const inner = element.children.length ? span("ix-dim", "…") : truncate((element.textContent || "").trim().replace(/\s+/g, " "), 70);
    return h("pre", { class: "ix-code" }, [open, inner, span("ix-pun", "</"), span("ix-tag", tag), span("ix-pun", ">")]);
  }

  #cssSnippet(element) {
    const lines = cssRules(element).map(({ property, value, swatch }) => {
      const color = swatch ? span("ix-swatch", "") : null;
      if (color) color.style.background = swatch;
      return ["  ", span("ix-prop", property), span("ix-pun", ": "), color, span("ix-val", value), span("ix-pun", ";\n")];
    });
    return h("pre", { class: "ix-code" }, [span("ix-sel", selectorOf(element)), span("ix-pun", " {\n"), lines, span("ix-pun", "}")]);
  }
}
