import { h } from "../../core/dom.js";
import { TILE } from "./maze.js";

export const BUG_COLORS = ["#FF6B6B", "#F78FB3", "#B388FF"];
const DEATH_FRAMES = ["@", "*", "+", "·", " "];
const BLINK_BEFORE_END_MS = 1800;
const SHOW_BEFORE_RELEASE_MS = 600;

/** Desenha o estado do jogo numa grade de <span>, tocando o DOM só no que mudou. */
export class BoardView {
  constructor(element, { width, height }) {
    this.element = element;
    this.width = width;
    this.height = height;
    this.cells = Array.from({ length: width * height }, () => h("span"));
    element.style.setProperty("--cols", width);
    element.replaceChildren(...this.cells);
  }

  fit(availableWidth, availableHeight) {
    const size = Math.floor(Math.min(availableWidth / this.width, availableHeight / this.height));
    this.element.style.setProperty("--cell", `${Math.max(12, Math.min(38, size))}px`);
  }

  draw(game) {
    const { width } = this;
    const bugAt = new Map();
    game.bugs.forEach((bug, index) => {
      if (bug.free || bug.releaseInMs < SHOW_BEFORE_RELEASE_MS) bugAt.set(bug.y * width + bug.x, index);
    });
    const scared = game.scaredMs > 0;
    const blinking = scared && game.scaredMs < BLINK_BEFORE_END_MS && Math.floor(game.scaredMs / 180) % 2 === 0;
    const playerIndex = game.phase === "lost" ? -1 : game.player.y * width + game.player.x;

    game.tiles.forEach((tile, index) => {
      let char = tile;
      let className = "";
      let color = "";
      if (index === playerIndex) {
        char = game.dyingMs ? this.#deathFrame(game) : "@";
        className = "gx-me";
      } else if (bugAt.has(index)) {
        char = scared ? "ж" : "Ж";
        className = scared ? `gx-bug gx-bug--scared${blinking ? " gx-bug--blink" : ""}` : "gx-bug";
        color = scared ? "" : BUG_COLORS[bugAt.get(index) % BUG_COLORS.length];
      } else if (tile === TILE.wall) {
        char = "";
        className = "gx-wall";
      } else if (tile === TILE.commit) {
        char = "·";
        className = "gx-dot";
      } else if (tile === TILE.coffee) {
        className = "gx-coffee";
      }
      const cell = this.cells[index];
      if (cell.className !== className) cell.className = className;
      if (cell.textContent !== char) cell.textContent = char;
      if (cell.style.color !== color) cell.style.color = color;
    });
  }

  #deathFrame(game) {
    const progress = 1 - game.dyingMs / game.rules.dyingMs;
    return DEATH_FRAMES[Math.min(DEATH_FRAMES.length - 1, Math.floor(progress * DEATH_FRAMES.length))];
  }
}
