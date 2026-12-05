import { test } from "node:test";
import assert from "node:assert/strict";
import { BugHuntGame, RULES } from "../src/features/game/engine.js";
import { parseMaze } from "../src/features/game/maze.js";

const rules = (overrides) => ({ ...RULES, startFreezeMs: 0, ...overrides });
const tick = (game, ms, step = 10) => {
  const events = [];
  for (let t = 0; t < ms; t += step) events.push(...game.update(step));
  return events.map((event) => event.type);
};

test("coletar tudo vence e soma commits e café", () => {
  const maze = parseMaze(["#######", "#@..*B#", "#######"]);
  const game = new BugHuntGame({ maze, rules: rules({ firstReleaseMs: [60_000] }) });
  game.steer("right");
  const events = tick(game, RULES.playerStepMs * 4);
  assert.deepEqual(events, ["coffee", "won"]);
  assert.equal(game.phase, "won");
  assert.equal(game.collected, game.total);
  assert.equal(game.score, 3 * RULES.points.commit + RULES.points.coffee);
});

test("encostar num bug tira uma vida e reinicia a posição", () => {
  const maze = parseMaze(["#####", "#@.B#", "#####"]);
  const game = new BugHuntGame({ maze, rules: rules({ firstReleaseMs: [0], chaseChance: 1 }), random: () => 0 });
  game.start();
  assert.deepEqual(tick(game, RULES.bugStepMs * 3), ["hit"]);
  assert.equal(game.lives, RULES.lives - 1);
  tick(game, RULES.dyingMs);
  assert.equal(game.phase, "playing");
  assert.deepEqual({ x: game.player.x, y: game.player.y }, maze.start);
});

test("sem vidas, o jogo termina em derrota", () => {
  const maze = parseMaze(["#####", "#@.B#", "#####"]);
  const game = new BugHuntGame({ maze, rules: rules({ lives: 1, firstReleaseMs: [0], chaseChance: 1 }), random: () => 0 });
  game.start();
  const events = tick(game, RULES.bugStepMs * 3 + RULES.dyingMs + 20);
  assert.deepEqual(events, ["hit", "lost"]);
  assert.equal(game.phase, "lost");
});

test("com café ativo, pegar um bug devolve ele ao ninho e dá pontos", () => {
  const maze = parseMaze(["#######", "#@*.B.#", "#######"]);
  const game = new BugHuntGame({ maze, rules: rules({ firstReleaseMs: [0], fleeChance: 0 }), random: () => 0 });
  game.steer("right");
  const events = tick(game, RULES.playerStepMs * 3 + 5);
  assert.ok(events.includes("coffee"));
  assert.ok(events.includes("bug-fixed"));
  assert.equal(game.lives, RULES.lives);
});

test("nada acontece antes de começar", () => {
  const game = new BugHuntGame();
  assert.deepEqual(game.update(1000), []);
  assert.equal(game.phase, "ready");
});
