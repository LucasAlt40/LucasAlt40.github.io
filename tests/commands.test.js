import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMANDS, createRegistry, normalizeCommand } from "../src/features/terminal/commands.js";

test("resolve nome e apelido, ignorando caixa e espaços extras", () => {
  const registry = createRegistry();
  assert.equal(registry.resolve("  AJUDA ")?.name, "help");
  assert.equal(registry.resolve("cat   agora.txt")?.name, "now");
  assert.equal(registry.resolve("make coffee"), null);
});

test("todo comando tem nome e função", () => {
  for (const command of COMMANDS) {
    assert.equal(typeof command.name, "string");
    assert.equal(typeof command.run, "function");
  }
});

test("recusa nomes duplicados", () => {
  const noop = () => {};
  assert.throws(() => createRegistry([{ name: "a", run: noop }, { name: "b", aliases: ["a"], run: noop }]));
});

test("normalizeCommand", () => {
  assert.equal(normalizeCommand("  Sudo   HIRE-lucas "), "sudo hire-lucas");
});

test("comandos com argumentos recebem o resto da linha", () => {
  const registry = createRegistry();
  assert.deepEqual(registry.parse("echo Olá Mundo").args, "olá mundo");
  assert.equal(registry.parse("git log").command.name, "git");
  assert.equal(registry.parse("sudo contratar-lucas").command.name, "hire");
  assert.equal(registry.parse("whoami agora").command, null);
});

test("autocompletar sugere pelos nomes e apelidos", () => {
  const registry = createRegistry();
  assert.deepEqual(registry.complete("lin"), ["linkedin"]);
  assert.ok(registry.complete("e").includes("experiencia"));
  assert.deepEqual(registry.complete(""), []);
});

test("todo apelido dos chips existe nos dois idiomas", async () => {
  const { content } = await import("../src/data/content.js");
  const registry = createRegistry();
  for (const lang of ["pt", "en"]) {
    for (const chip of content[lang].terminal.chips) assert.ok(registry.resolve(chip), `${lang}: ${chip}`);
  }
});
