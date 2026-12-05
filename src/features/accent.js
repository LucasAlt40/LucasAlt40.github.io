import { h, mount } from "../core/dom.js";
import { ALL_COLORS, DEFAULT_ACCENT, QUICK_COLORS } from "../data/palette.js";

const root = document.documentElement;

/** Cor de destaque escolhida por quem visita: 5 cores rápidas e um "+" com todas. */
export function createAccentPicker({ store, i18n, swatches, popover, moreButton, resetButton }) {
  const current = () => store.state.accent ?? DEFAULT_ACCENT;
  const choose = (hex) => store.set({ accent: hex === DEFAULT_ACCENT ? null : hex });

  const swatch = (color) =>
    h("button", {
      type: "button",
      class: "swatch",
      style: `--swatch: ${color.hex}`,
      dataset: { hex: color.hex },
      "aria-label": color.name[i18n.lang],
      title: color.name[i18n.lang],
      on: { click: () => choose(color.hex) },
    });

  const markSelected = () => {
    for (const button of root.querySelectorAll(".swatch")) button.setAttribute("aria-pressed", String(button.dataset.hex === current()));
  };

  const render = () => {
    mount(swatches, QUICK_COLORS.map((color) => h("li", {}, [swatch(color)])));
    mount(popover.querySelector("[data-colors]"), ALL_COLORS.map((color) => h("li", {}, [swatch(color)])));
    markSelected();
  };

  const setPopover = (open) => {
    popover.hidden = !open;
    moreButton.setAttribute("aria-expanded", String(open));
  };

  moreButton.addEventListener("click", (event) => {
    event.stopPropagation();
    setPopover(popover.hidden);
  });
  resetButton.addEventListener("click", () => choose(DEFAULT_ACCENT));
  document.addEventListener("click", (event) => {
    if (!popover.hidden && !popover.contains(event.target)) setPopover(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || popover.hidden) return;
    setPopover(false);
    moreButton.focus();
  });

  store.select("accent", (accent) => {
    if (accent) root.style.setProperty("--accent", accent);
    else root.style.removeProperty("--accent");
    markSelected();
  });
  store.select("lang", render, { immediate: true });

  return {
    closePopover: () => setPopover(false),
    isPopoverOpen: () => !popover.hidden,
    /** Usado pelo comando "cor" do terminal. Devolve o nome da nova cor. */
    next() {
      const index = QUICK_COLORS.findIndex((color) => color.hex === current());
      const next = QUICK_COLORS[(index + 1) % QUICK_COLORS.length];
      choose(next.hex);
      return next.name[i18n.lang].replace(/ \(.*\)/, "").toLowerCase();
    },
  };
}
