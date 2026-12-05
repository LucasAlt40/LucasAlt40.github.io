import { test } from "node:test";
import assert from "node:assert/strict";
import { Leaderboard, LEADERBOARD_SIZE, normalizeName, rank, toEntry } from "../src/features/ranking/leaderboard.js";
import { LocalStore } from "../src/features/ranking/stores.js";

const entry = (name, score, time = 1000) => ({ name, score, time, date: "2026-12-04" });

class MemoryStorage {
  #data = new Map();
  getItem(key) { return this.#data.get(key) ?? null; }
  setItem(key, value) { this.#data.set(key, String(value)); }
}

test("normalizeName deixa só 3 letras ou dígitos maiúsculos", () => {
  assert.equal(normalizeName("lu c!"), "LUC");
  assert.equal(normalizeName("abcd"), "ABC");
  assert.equal(normalizeName(null), "");
});

test("toEntry descarta entradas inválidas", () => {
  assert.equal(toEntry({ name: "ab", score: 10 }), null);
  assert.equal(toEntry({ name: "ABC", score: "10" }), null);
  assert.deepEqual(toEntry({ name: "ABC", score: 10.4 }), { name: "ABC", score: 10, time: 0, date: "" });
});

test("rank ordena por pontos e desempata pelo menor tempo", () => {
  const ranked = rank([entry("AAA", 100, 9000), entry("BBB", 300), entry("CCC", 100, 5000)]);
  assert.deepEqual(ranked.map((item) => item.name), ["BBB", "CCC", "AAA"]);
});

test("rank corta no tamanho do placar", () => {
  const many = Array.from({ length: 15 }, (_, index) => entry("AAA", index));
  assert.equal(rank(many).length, LEADERBOARD_SIZE);
});

test("Leaderboard junta as fontes e ignora uma que falha", async () => {
  const broken = { read: () => Promise.reject(new Error("offline")) };
  const local = new LocalStore(new MemoryStorage(), "test");
  const board = new Leaderboard({ readers: [broken, { read: async () => [entry("BBB", 50)] }, local], writer: local });
  const result = await board.submit(entry("LUC", 80));
  assert.deepEqual(result.map((item) => item.name), ["LUC", "BBB"]);
});

test("Leaderboard recusa entrada inválida", async () => {
  const local = new LocalStore(new MemoryStorage(), "test");
  const board = new Leaderboard({ readers: [local], writer: local });
  await assert.rejects(board.submit({ name: "??", score: 1 }), TypeError);
});

test("LocalStore sobrevive a JSON corrompido", async () => {
  const storage = new MemoryStorage();
  storage.setItem("test", "{oops");
  assert.deepEqual(await new LocalStore(storage, "test").read(), []);
});
