import { $, h, prefersReducedMotion } from "./core/dom.js";
import { createI18n, translateStatic } from "./core/i18n.js";
import { createStore, persist } from "./core/store.js";
import { config } from "./config.js";
import { content } from "./data/content.js";
import { links } from "./data/links.js";
import { createAccentPicker } from "./features/accent.js";
import { CareerTrail } from "./features/career-trail.js";
import { greetCurious } from "./features/console-greeting.js";
import { bindDock } from "./features/dock.js";
import { BugHunt } from "./features/game/bug-hunt.js";
import { Inspector } from "./features/inspector/inspector.js";
import { createLeaderboard } from "./features/ranking/stores.js";
import { createRevealer } from "./features/reveal.js";
import { createRegistry } from "./features/terminal/commands.js";
import { Terminal } from "./features/terminal/terminal.js";
import { bindTheme } from "./features/theme.js";
import { template } from "./lib/format.js";
import { renderArchitecture } from "./sections/architecture.js";
import { renderCareer } from "./sections/career.js";
import { renderEducation, renderLanguages } from "./sections/education.js";
import { renderPrinciples } from "./sections/principles.js";
import { renderFeaturedProject, renderSideProjects } from "./sections/projects.js";
import { renderStack } from "./sections/stack.js";

const root = document.documentElement;
const reducedMotion = prefersReducedMotion();

// Tema, idioma e cor já foram aplicados pelo script inline do <head>; o store parte deles.
const store = createStore({
  lang: root.dataset.lang,
  theme: root.dataset.theme,
  accent: localStorage.getItem("accent")?.toLowerCase() ?? null,
  inspect: false,
});
persist(store, ["lang", "theme", "accent"], localStorage);
const i18n = createI18n(content, store);

const theme = bindTheme(store, $("#theme-toggle"), i18n);
const accent = createAccentPicker({
  store,
  i18n,
  swatches: $("#swatches"),
  popover: $("#all-colors"),
  moreButton: $("#more-colors"),
  resetButton: $("#reset-color"),
});
bindDock($("#dock"), { toggle: $("#dock-toggle"), panel: $("#dock-panel"), accent });

const inspector = new Inspector({ i18n, onExit: () => store.set({ inspect: false }) });
const inspectButton = $("#inspect-toggle");
inspectButton.addEventListener("click", () => store.set({ inspect: !store.state.inspect }));
store.select("inspect", (enabled) => {
  inspector.setEnabled(enabled);
  inspectButton.setAttribute("aria-pressed", String(enabled));
  inspectButton.textContent = enabled ? i18n.dict.ui.inspectOff : i18n.dict.ui.inspectOn;
});

const leaderboard = createLeaderboard({ ...config.ranking, storage: localStorage });
const OPEN_GAME_DELAY_MS = 450;
const openGame = () => setTimeout(() => game.open(), OPEN_GAME_DELAY_MS);

const terminal = new Terminal($("#term"), {
  registry: createRegistry(),
  i18n,
  reducedMotion,
  context: {
    links,
    app: {
      toggleTheme: theme.toggle,
      nextAccent: accent.next,
      toggleInspect: () => {
        store.set({ inspect: !store.state.inspect });
        return store.state.inspect;
      },
      leaderboard: () => leaderboard.list(),
      openGame,
      setLang: (lang) => store.set({ lang }),
      toggleFullscreen: () => terminal.toggleFullscreen(),
      exitFullscreen: () => {
        const wasFull = terminal.isFullscreen;
        terminal.toggleFullscreen(false);
        return wasFull;
      },
      open: (url) => (url.startsWith("mailto:") ? location.assign(url) : window.open(url, "_blank", "noopener")),
      download: (href) => h("a", { href, download: "" }).click(),
    },
  },
});

const game = new BugHunt($("#bug-hunt"), {
  i18n,
  leaderboard,
  storage: localStorage,
  reducedMotion,
  onClose: (score) => terminal.print("out", template(i18n.dict.game.closed, { n: score })),
});

for (const button of document.querySelectorAll("[data-play]")) {
  button.addEventListener("click", () => {
    terminal.wake();
    terminal.print("cmd", `$ ${i18n.lang === "en" ? "play" : "jogar"}`);
    terminal.print("hi", i18n.dict.terminal.play);
    openGame();
  });
}

for (const button of document.querySelectorAll("[data-set-lang]")) {
  button.addEventListener("click", () => store.set({ lang: button.dataset.setLang }));
}

const trail = new CareerTrail($("#trail"), { reducedMotion });
const revealer = createRevealer({ reducedMotion });

function render() {
  const { lang } = i18n;
  const dict = i18n.dict;
  const { ui } = dict;

  root.lang = lang === "pt" ? "pt-BR" : "en";
  document.title = dict.meta.title;
  $('meta[name="description"]').content = dict.meta.description;
  translateStatic(ui);
  for (const button of document.querySelectorAll("[data-set-lang]")) button.setAttribute("aria-pressed", String(button.dataset.setLang === lang));
  for (const link of document.querySelectorAll("[data-cv]")) link.href = links.cv[lang];
  inspectButton.textContent = store.state.inspect ? ui.inspectOff : ui.inspectOn;

  renderPrinciples($("#principles"), dict.principles);
  renderArchitecture($("#arquitetura"), dict.architecture);
  renderFeaturedProject($("#featured-project"), dict.project);
  renderSideProjects($("#side-projects"), dict.sideProjects, ui);
  renderCareer($("#jobs"), dict.experience, { lang, ui });
  renderEducation($("#education"), dict.education, { lang });
  renderLanguages($("#languages"), dict.languages);
  renderStack($("#stack"), dict.stack);

  terminal.reset();
  inspector.refresh();
  revealer.observe();
  requestAnimationFrame(() => trail.refresh());
}

$("#year").textContent = new Date().getFullYear();
store.select("lang", render, { immediate: true });
greetCurious(i18n.lang);
