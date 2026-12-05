import { test } from "node:test";
import assert from "node:assert/strict";
import { MAZE, parseMaze, TILE } from "../src/features/game/maze.js";

test("todas as linhas têm a mesma largura", () => {
  assert.ok(MAZE.every((row) => row.length === MAZE[0].length));
});

test("todo commit e café é alcançável a partir do início", () => {
  const maze = parseMaze();
  const seen = new Set([maze.start.y * maze.width + maze.start.x]);
  const queue = [maze.start];
  while (queue.length) {
    const { x, y } = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const index = ny * maze.width + nx;
      if (nx < 0 || ny < 0 || nx >= maze.width || ny >= maze.height) continue;
      if (maze.tiles[index] === TILE.wall || seen.has(index)) continue;
      seen.add(index);
      queue.push({ x: nx, y: ny });
    }
  }
  const unreachable = maze.tiles.filter((tile, index) => (tile === TILE.commit || tile === TILE.coffee) && !seen.has(index));
  assert.equal(unreachable.length, 0);
});

test("recusa labirinto sem início ou com linhas tortas", () => {
  assert.throws(() => parseMaze(["###", "#.#", "###"]));
  assert.throws(() => parseMaze(["####", "#@B#", "###"]));
});
