const CLOSE_DELAY_MS = 600;

/** Barra do canto: recolhida por padrão, abre no clique (e ao passar o mouse, em telas com mouse). */
export function bindDock(dock, { toggle, panel, accent }) {
  const hoverCapable = matchMedia("(hover: hover) and (pointer: fine)").matches;
  let closeTimer = 0;

  const isOpen = () => dock.classList.contains("is-open");
  const setOpen = (open) => {
    clearTimeout(closeTimer);
    dock.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    panel.inert = !open;
    if (!open) accent.closePopover();
  };

  toggle.addEventListener("click", () => setOpen(!isOpen()));
  if (hoverCapable) {
    dock.addEventListener("mouseenter", () => setOpen(true));
    dock.addEventListener("mouseleave", () => {
      if (accent.isPopoverOpen() || dock.contains(document.activeElement)) return;
      closeTimer = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
    });
  }
  dock.addEventListener("focusout", (event) => {
    if (!dock.contains(event.relatedTarget)) setOpen(false);
  });
  document.addEventListener("click", (event) => {
    if (isOpen() && !dock.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !isOpen() || accent.isPopoverOpen()) return;
    setOpen(false);
    toggle.focus();
  });
}
