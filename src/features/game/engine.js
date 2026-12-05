import { parseMaze, TILE } from "./maze.js";

export const DIRECTIONS = Object.freeze({
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
});
const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };

export const RULES = Object.freeze({
  lives: 3,
  playerStepMs: 140,
  bugStepMs: 215,
  scaredBugStepMs: 330,
  scaredMs: 6500,
  dyingMs: 1100,
  startFreezeMs: 400,
  respawnFreezeMs: 700,
  firstReleaseMs: [1200, 3800, 6400],
  respawnReleaseMs: [900, 2300, 3700],
  fixedBugReleaseMs: 1500,
  chaseChance: 0.72,
  fleeChance: 0.6,
  points: { commit: 10, coffee: 50, bug: 200 },
});

const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/**
 * Regras do bug-hunt, sem DOM (dá para testar no Node).
 * Máquina de estados: ready → playing → won | lost.
 * update(dt) avança o tempo e devolve os eventos que aconteceram, para a interface reagir.
 */
export class BugHuntGame {
  constructor({ maze = parseMaze(), rules = RULES, random = Math.random } = {}) {
    this.maze = maze;
    this.rules = rules;
    this.random = random;
    this.reset();
  }

  reset() {
    const { maze, rules } = this;
    this.phase = "ready";
    this.tiles = [...maze.tiles];
    this.collected = 0;
    this.score = 0;
    this.lives = rules.lives;
    this.elapsedMs = 0;
    this.scaredMs = 0;
    this.dyingMs = 0;
    this.freezeMs = 0;
    this.playerClock = 0;
    this.bugClock = 0;
    this.player = { ...maze.start, dir: "left", next: "left" };
    this.bugs = rules.firstReleaseMs.map((releaseInMs) => this.#nestedBug(releaseInMs));
  }

  get total() {
    return this.maze.collectibles;
  }

  tileAt(x, y) {
    return this.tiles[y * this.maze.width + x];
  }

  isOpen(x, y) {
    return x >= 0 && y >= 0 && x < this.maze.width && y < this.maze.height && this.tileAt(x, y) !== TILE.wall;
  }

  start() {
    if (this.phase !== "ready") return;
    this.phase = "playing";
    this.freezeMs = this.rules.startFreezeMs;
  }

  steer(direction) {
    if (!DIRECTIONS[direction]) return;
    this.start();
    if (this.phase === "playing") this.player.next = direction;
  }

  update(dt) {
    const events = [];
    if (this.phase !== "playing") return events;

    if (this.dyingMs) {
      this.dyingMs = Math.max(0, this.dyingMs - dt);
      if (!this.dyingMs) this.#respawn(events);
      return events;
    }
    if (this.freezeMs) {
      this.freezeMs = Math.max(0, this.freezeMs - dt);
      return events;
    }

    const { rules } = this;
    this.elapsedMs += dt;
    this.scaredMs = Math.max(0, this.scaredMs - dt);

    this.playerClock += dt;
    while (this.playerClock >= rules.playerStepMs && this.#isRunning()) {
      this.playerClock -= rules.playerStepMs;
      this.#movePlayer(events);
    }

    const bugStepMs = this.scaredMs ? rules.scaredBugStepMs : rules.bugStepMs;
    this.bugClock += dt;
    while (this.bugClock >= bugStepMs && this.#isRunning()) {
      this.bugClock -= bugStepMs;
      for (const bug of this.bugs) this.#moveBug(bug, bugStepMs);
      this.#collide(events);
    }
    return events;
  }

  #isRunning() {
    return this.phase === "playing" && !this.dyingMs;
  }

  #nestedBug(releaseInMs) {
    return { ...this.maze.nest, dir: "up", free: false, releaseInMs };
  }

  #step(actor, direction) {
    const { x, y } = DIRECTIONS[direction];
    if (!this.isOpen(actor.x + x, actor.y + y)) return false;
    actor.x += x;
    actor.y += y;
    return true;
  }

  #movePlayer(events) {
    const { player, rules } = this;
    const wanted = DIRECTIONS[player.next];
    if (this.isOpen(player.x + wanted.x, player.y + wanted.y)) player.dir = player.next;
    if (!this.#step(player, player.dir)) return;

    const index = player.y * this.maze.width + player.x;
    const tile = this.tiles[index];
    if (tile === TILE.commit || tile === TILE.coffee) {
      this.tiles[index] = TILE.empty;
      this.collected += 1;
      if (tile === TILE.coffee) {
        this.score += rules.points.coffee;
        this.scaredMs = rules.scaredMs;
        events.push({ type: "coffee" });
      } else {
        this.score += rules.points.commit;
      }
      if (this.collected === this.total) {
        this.phase = "won";
        events.push({ type: "won" });
        return;
      }
    }
    this.#collide(events);
  }

  #moveBug(bug, stepMs) {
    if (!bug.free) {
      bug.releaseInMs -= stepMs;
      if (bug.releaseInMs <= 0) Object.assign(bug, { free: true, dir: "up" });
      return;
    }
    let options = Object.keys(DIRECTIONS).filter((direction) => {
      const { x, y } = DIRECTIONS[direction];
      return direction !== OPPOSITE[bug.dir] && this.isOpen(bug.x + x, bug.y + y);
    });
    if (!options.length) options = [OPPOSITE[bug.dir]];

    const scared = this.scaredMs > 0;
    let direction;
    if (this.random() < (scared ? this.rules.fleeChance : this.rules.chaseChance)) {
      const distance = (dir) => manhattan({ x: bug.x + DIRECTIONS[dir].x, y: bug.y + DIRECTIONS[dir].y }, this.player);
      options.sort((a, b) => (scared ? distance(b) - distance(a) : distance(a) - distance(b)));
      direction = options[0];
    } else {
      direction = options[Math.floor(this.random() * options.length)];
    }
    bug.dir = direction;
    this.#step(bug, direction);
  }

  #collide(events) {
    for (const bug of this.bugs) {
      if (!bug.free || bug.x !== this.player.x || bug.y !== this.player.y) continue;
      if (this.scaredMs) {
        this.score += this.rules.points.bug;
        Object.assign(bug, this.#nestedBug(this.rules.fixedBugReleaseMs));
        events.push({ type: "bug-fixed" });
      } else {
        this.lives -= 1;
        this.dyingMs = this.rules.dyingMs;
        events.push({ type: "hit" });
        return;
      }
    }
  }

  #respawn(events) {
    if (this.lives <= 0) {
      this.phase = "lost";
      events.push({ type: "lost" });
      return;
    }
    Object.assign(this.player, this.maze.start, { dir: "left", next: "left" });
    this.bugs = this.rules.respawnReleaseMs.map((releaseInMs) => this.#nestedBug(releaseInMs));
    this.scaredMs = 0;
    this.freezeMs = this.rules.respawnFreezeMs;
  }
}
