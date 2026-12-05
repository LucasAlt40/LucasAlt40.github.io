const root = document.documentElement;

export function bindTheme(store, button, i18n) {
  const label = () => {
    const { ui } = i18n.dict;
    const text = store.state.theme === "dark" ? ui.themeToLight : ui.themeToDark;
    button.setAttribute("aria-label", text);
    button.title = text;
  };
  store.select("theme", (theme) => {
    root.dataset.theme = theme;
    label();
  });
  store.select("lang", label, { immediate: true });

  const toggle = () => {
    store.set({ theme: store.state.theme === "dark" ? "light" : "dark" });
    return store.state.theme;
  };
  button.addEventListener("click", toggle);
  return { toggle };
}
