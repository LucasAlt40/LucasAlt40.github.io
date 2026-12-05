import { $, $$, h } from "../../core/dom.js";
import { clock, template } from "../../lib/format.js";
import { BoardView } from "./board.js";
import { BugHuntGame } from "./engine.js";
import { playInstall } from "./install.js";
import { askInitials, leaderboardTable, Overlay } from "./overlay.js";

const KEY_TO_DIRECTION = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
const BEST_SCORE_KEY = "bughunt-best";
const MAX_FRAME_MS = 64;
const SWIPE_PX = 24;

/**
 * Controla a janela do jogo: instalação → pronto → jogando → (iniciais) → fim.
 * As regras ficam em BugHuntGame; aqui só entrada, desenho e fluxo de telas.
 */
export class BugHunt {
  #phase = "closed";
  #game = new BugHuntGame();
  #installation = null;
  #round = 0;
  #frameId = 0;
  #lastFrame = 0;
  #touch = null;
  #toastTimer = 0;

  constructor(dialog, { i18n, leaderboard, storage, reducedMotion, onClose }) {
    this.dialog = dialog;
    this.i18n = i18n;
    this.leaderboard = leaderboard;
    this.storage = storage;
    this.reducedMotion = reducedMotion;
    this.onClose = onClose;
    this.best = Number(storage.getItem(BEST_SCORE_KEY) || 0);
    this.ui = {
      hud: $(".gx__hud", dialog),
      screen: $(".gx__screen", dialog),
      log: $(".gx__log", dialog),
      stage: $(".gx__stage", dialog),
      pad: $(".gx__pad", dialog),
      toast: $(".gx__toast", dialog),
    };
    this.board = new BoardView($(".gx__board", dialog), this.#game.maze);
    this.overlay = new Overlay($(".gx__msg", dialog));
    this.#bindEvents();
  }

  get text() {
    return this.i18n.dict.game;
  }

  open() {
    if (this.dialog.open) return;
    document.documentElement.classList.add("gx-lock");
    this.dialog.classList.remove("gx--max");
    this.dialog.showModal();
    this.#lastFrame = 0;
    this.#frameId = requestAnimationFrame(this.#frame);
    this.#install();
  }

  close() {
    if (this.dialog.open) this.dialog.close();
  }

  async #install() {
    const { log, stage, pad, hud } = this.ui;
    this.#phase = "installing";
    this.#round += 1;
    log.hidden = false;
    log.replaceChildren();
    stage.hidden = true;
    pad.hidden = true;
    hud.textContent = "";
    this.overlay.hide();

    if (!this.reducedMotion) {
      this.#installation = new AbortController();
      try {
        await playInstall(log, this.text, this.#installation.signal);
      } catch (error) {
        if (error?.name !== "AbortError") throw error;
      }
    }
    if (this.dialog.open && this.#phase === "installing") this.#newRound();
  }

  #newRound() {
    const { log, stage, pad } = this.ui;
    const text = this.text;
    const round = ++this.#round;
    this.#game.reset();
    this.#phase = "ready";
    log.hidden = true;
    stage.hidden = false;
    pad.hidden = false;
    this.#fit();
    this.#render();
    this.overlay.show({ title: text.title, lines: [text.goal, text.startHint] });

    this.leaderboard.list().then((entries) => {
      if (round !== this.#round || this.#phase !== "ready" || !entries.length) return;
      const top = entries.slice(0, 3).map((entry, index) => `${index + 1}. ${entry.name} ${entry.score}`).join("   ");
      this.overlay.append(h("p", { class: "gx__muted", text: `${text.rankTitle}: ${top}` }));
    });
  }

  #begin() {
    this.#game.start();
    this.#phase = "playing";
    this.overlay.hide();
  }

  #steer(direction) {
    if (this.#phase === "ready") this.#begin();
    if (this.#phase === "playing") this.#game.steer(direction);
  }

  #frame = (now) => {
    this.#frameId = requestAnimationFrame(this.#frame);
    const dt = Math.min(MAX_FRAME_MS, now - (this.#lastFrame || now));
    this.#lastFrame = now;
    if (this.#phase !== "playing") return;
    for (const event of this.#game.update(dt)) this.#handle(event);
    if (this.#phase === "playing") this.#render();
  };

  #handle({ type }) {
    const text = this.text;
    if (type === "coffee") this.#toast(text.coffeeOn);
    else if (type === "bug-fixed") this.#toast(text.fixed);
    else if (type === "hit") {
      this.#toast(text.hit, true);
      navigator.vibrate?.(120);
    } else if (type === "won") this.#finish(true);
    else if (type === "lost") this.#finish(false);
  }

  #render() {
    const game = this.#game;
    const text = this.text;
    this.board.draw(game);
    const hearts = "♥".repeat(Math.max(0, game.lives)) + "♡".repeat(Math.max(0, game.rules.lives - game.lives));
    this.ui.hud.textContent = [
      `${text.commits} ${game.collected}/${game.total}`,
      hearts,
      `${game.score} ${text.points}`,
      `${text.best} ${Math.max(this.best, game.score)}`,
    ].join("  ·  ");
  }

  #summary() {
    const game = this.#game;
    return template(this.text.final, { n: game.score, c: game.collected, t: game.total, time: clock(game.elapsedMs) });
  }

  async #finish(won) {
    const game = this.#game;
    const text = this.text;
    const round = this.#round;
    this.#render();
    if (game.score > this.best) {
      this.best = game.score;
      this.storage.setItem(BEST_SCORE_KEY, String(this.best));
    }

    if (!won) {
      this.#phase = "over";
      this.overlay.show({ title: text.lose, lines: [this.#summary()], tone: "bad" });
      this.#appendLeaderboard(await this.leaderboard.list(), null, round);
      return;
    }

    this.#phase = "naming";
    this.overlay.show({ title: text.win, lines: [this.#summary()] });
    const prompt = askInitials(text);
    this.overlay.append(prompt.element);
    setTimeout(prompt.focus, 60);

    const entry = { name: await prompt.submitted, score: game.score, time: Math.round(game.elapsedMs), date: new Date().toISOString() };
    if (round !== this.#round) return;
    let entries;
    try {
      entries = await this.leaderboard.submit(entry);
      this.#toast(text.saved);
    } catch {
      entries = await this.leaderboard.list();
    }
    this.#phase = "over";
    this.overlay.show({ title: text.win, lines: [this.#summary()] });
    this.#appendLeaderboard(entries, entry, round);
  }

  #appendLeaderboard(entries, mine, round) {
    if (round !== this.#round) return;
    this.overlay.append(leaderboardTable(entries, this.text, mine), h("p", { class: "gx__again", text: this.text.again }));
  }

  #toast(message, bad = false) {
    const { toast } = this.ui;
    toast.textContent = message;
    toast.classList.toggle("is-bad", bad);
    toast.classList.add("is-on");
    clearTimeout(this.#toastTimer);
    this.#toastTimer = setTimeout(() => toast.classList.remove("is-on"), 1400);
  }

  #fit() {
    const { screen, pad } = this.ui;
    const padHeight = pad.offsetParent ? pad.offsetHeight + 16 : 0;
    this.board.fit(screen.clientWidth - 32, screen.clientHeight - padHeight - 48);
  }

  #bindEvents() {
    const { dialog } = this;
    const { screen, pad } = this.ui;

    $$("[data-window]", dialog).forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.window === "maximize") {
          dialog.classList.toggle("gx--max");
          requestAnimationFrame(() => this.#fit());
        } else {
          this.close();
        }
      });
    });

    dialog.addEventListener("close", () => {
      document.documentElement.classList.remove("gx-lock");
      this.#installation?.abort();
      cancelAnimationFrame(this.#frameId);
      const score = this.#phase === "installing" ? 0 : this.#game.score;
      this.#phase = "closed";
      this.#round += 1;
      this.onClose?.(score);
    });

    dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape" || this.#phase === "naming") return;
      if (this.#phase === "installing") {
        event.preventDefault();
        this.#installation?.abort();
        return;
      }
      const direction = KEY_TO_DIRECTION[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      if (direction) {
        event.preventDefault();
        this.#steer(direction);
        return;
      }
      const confirm = event.key === " " || event.key === "Enter";
      if (this.#phase === "ready" && confirm) {
        event.preventDefault();
        this.#begin();
      } else if ((this.#phase === "over" && confirm) || (event.key.toLowerCase() === "r" && this.#phase !== "playing")) {
        event.preventDefault();
        this.#newRound();
      }
    });

    screen.addEventListener("pointerdown", (event) => {
      if (pad.contains(event.target)) return;
      this.#touch = { x: event.clientX, y: event.clientY };
      if (this.#phase === "installing") this.#installation?.abort();
      else if (this.#phase === "ready") this.#begin();
      else if (this.#phase === "over") this.#newRound();
    });
    screen.addEventListener("pointermove", (event) => {
      if (!this.#touch || event.pointerType === "mouse") return;
      const dx = event.clientX - this.#touch.x;
      const dy = event.clientY - this.#touch.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
      this.#steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
      this.#touch = { x: event.clientX, y: event.clientY };
    });
    window.addEventListener("pointerup", () => (this.#touch = null));

    $$("[data-direction]", pad).forEach((button) => {
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        this.#steer(button.dataset.direction);
      });
    });

    window.addEventListener("resize", () => {
      if (dialog.open) this.#fit();
    });
  }
}
