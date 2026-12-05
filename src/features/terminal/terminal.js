import { $, $$, h, mount } from "../../core/dom.js";
import { normalizeCommand } from "./commands.js";

const VISIBLE_LINES = 8;
const MAX_LINES = 300;
const DEMO_DELAY_MS = 2200;
const DEMO_TYPING_MS = 120;
const DEMO_COMMAND = "whoami";

/**
 * Mini terminal do topo: guarda as linhas, executa comandos do registro,
 * tem histórico (↑/↓), autocompletar (Tab) e modo tela cheia.
 */
export class Terminal {
  #lines = [];
  #history = [];
  #cursor = 0;
  #touched = false;
  #full = false;

  constructor(element, { registry, context, i18n, reducedMotion }) {
    this.element = element;
    this.registry = registry;
    this.context = context;
    this.i18n = i18n;
    this.output = $("[data-term-output]", element);
    this.form = $("[data-term-form]", element);
    this.input = $("[data-term-input]", element);
    this.chips = $("[data-term-chips]", element);
    this.fullButtons = $$("[data-term-full]", element);
    this.hint = $("[data-term-hint]");

    this.out = {
      line: (text) => this.print("out", text),
      lines: (texts) => texts.forEach((text) => this.print("out", text)),
      highlight: (text) => this.print("hi", text),
      clear: () => this.clear(),
    };

    this.form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.wake();
      this.run(this.input.value);
      this.input.value = "";
    });
    this.input.addEventListener("focus", () => this.wake());
    this.input.addEventListener("keydown", (event) => this.#onKey(event));
    for (const button of this.fullButtons) button.addEventListener("click", () => this.toggleFullscreen());
    $("[data-term-close]", element)?.addEventListener("click", () => this.toggleFullscreen(false));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && this.#full) this.toggleFullscreen(false);
    });
    if (!reducedMotion) setTimeout(() => this.#demo(), DEMO_DELAY_MS);
  }

  get text() {
    return this.i18n.dict.terminal;
  }

  get isFullscreen() {
    return this.#full;
  }

  reset() {
    this.#lines = [...this.text.boot];
    this.#paint();
    mount(
      this.chips,
      this.text.chips.map((name) =>
        h("li", {}, [
          h("button", {
            type: "button",
            class: this.registry.resolve(name)?.name === "play" ? "chip--play" : null,
            text: name,
            on: {
              click: () => {
                this.wake();
                this.run(name);
              },
            },
          }),
        ]),
      ),
    );
  }

  print(kind, text) {
    this.#lines.push([kind, text]);
    if (this.#lines.length > MAX_LINES) this.#lines.splice(0, this.#lines.length - MAX_LINES);
    this.#paint();
  }

  clear() {
    this.#lines = [];
    this.#paint();
  }

  async run(raw) {
    const input = normalizeCommand(raw);
    if (!input) return;
    this.#history.push(input);
    this.#cursor = this.#history.length;
    this.print("cmd", `$ ${input}`);
    const { command, args } = this.registry.parse(input);
    if (!command) {
      this.out.lines([this.text.notFound + input, this.text.tryHelp]);
      return;
    }
    await command.run({
      ...this.context,
      text: this.text,
      dict: this.i18n.dict,
      lang: this.i18n.lang,
      args,
      history: [...this.#history],
      out: this.out,
    });
  }

  /** Liga/desliga a tela cheia. Devolve o estado final. */
  toggleFullscreen(force = !this.#full) {
    if (force === this.#full) return this.#full;
    this.#full = force;
    this.wake();
    this.element.classList.toggle("term--full", force);
    document.documentElement.classList.toggle("term-lock", force);
    for (const button of this.fullButtons) button.setAttribute("aria-pressed", String(force));
    this.#paint();
    if (force) this.input.focus({ preventScroll: true });
    return force;
  }

  /** Primeira interação: some o brilho de "me use". */
  wake() {
    if (this.#touched) return;
    this.#touched = true;
    this.element.classList.remove("term--idle");
    this.hint?.classList.add("is-gone");
  }

  #onKey(event) {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      if (!this.#history.length) return;
      event.preventDefault();
      const step = event.key === "ArrowUp" ? -1 : 1;
      this.#cursor = Math.max(0, Math.min(this.#history.length, this.#cursor + step));
      this.input.value = this.#history[this.#cursor] ?? "";
    } else if (event.key === "Tab" && this.input.value.trim()) {
      event.preventDefault();
      const matches = this.registry.complete(this.input.value);
      if (matches.length === 1) this.input.value = `${matches[0]} `;
      else if (matches.length > 1) this.print("out", matches.join("  "));
    }
  }

  #paint() {
    const visible = this.#full ? this.#lines : this.#lines.slice(-VISIBLE_LINES);
    mount(this.output, visible.map(([kind, text]) => h("p", { class: kind, text })));
    this.output.scrollTop = this.output.scrollHeight;
  }

  /** Se ninguém mexer, o terminal digita um comando sozinho, uma vez. */
  #demo() {
    if (this.#touched) return;
    let typed = 0;
    const timer = setInterval(() => {
      if (this.#touched) {
        clearInterval(timer);
        this.input.value = "";
        return;
      }
      this.input.value = DEMO_COMMAND.slice(0, ++typed);
      if (typed < DEMO_COMMAND.length) return;
      clearInterval(timer);
      setTimeout(() => {
        if (this.#touched) return;
        this.input.value = "";
        this.run(DEMO_COMMAND);
      }, 450);
    }, DEMO_TYPING_MS);
  }
}
