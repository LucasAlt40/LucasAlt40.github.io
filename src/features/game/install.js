import { h } from "../../core/dom.js";
import { BUG_COLORS } from "./board.js";

const PACKAGES = ["café@3.2.1", "coragem@1.0.0", "ddd-estrategico@0.9.0", "padroes-de-integracao@2.4.0", "adr@1.1.0", "testes@∞", "bugs@latest"];
const SPINNER = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏";
const BAR_WIDTH = 34;

/** setTimeout em forma de Promise, cancelável por AbortSignal. */
export function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const id = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(id);
      reject(signal.reason);
    }, { once: true });
  });
}

/** Animação de "instalação" do jogo no terminal. Rejeita se o signal for abortado (pular). */
export async function playInstall(log, text, signal) {
  const line = (className, content = "") => log.appendChild(h("div", { class: className, text: content }));

  const command = line("gx-cmd");
  for (const char of `$ ${text.cmd}`) {
    command.textContent += char;
    await sleep(34, signal);
  }
  await sleep(260, signal);

  await spin(line("gx-step"), text.boot[0], 650, signal);

  line("gx-step", `→ ${text.boot[1]}`);
  const bar = line("gx-progress");
  const current = line("gx-pkg");
  for (let step = 0; step <= BAR_WIDTH; step++) {
    const percent = String(Math.round((step / BAR_WIDTH) * 100)).padStart(3);
    bar.replaceChildren(
      "  [",
      h("span", { class: "gx-eaten", text: "=".repeat(step) }),
      h("span", { class: "gx-me", text: step % 2 ? "@" : "©" }),
      h("span", { class: "gx-dot", text: "·".repeat(BAR_WIDTH - step) }),
      `] ${percent}%`,
    );
    current.textContent = `    + ${PACKAGES[Math.min(PACKAGES.length - 1, Math.floor((step / BAR_WIDTH) * PACKAGES.length))]}`;
    await sleep(52, signal);
  }
  current.textContent = `    ${text.added}`;
  await sleep(220, signal);

  await spin(line("gx-step"), text.boot[2], 520, signal);

  const bugs = line("gx-step", `→ ${text.boot[3]} `);
  for (const color of BUG_COLORS) {
    await sleep(200, signal);
    const bug = h("span", { class: "gx-bug", text: "Ж " });
    bug.style.color = color;
    bugs.append(bug);
  }
  await sleep(300, signal);
  line("gx-warn", text.found);
  await sleep(650, signal);
}

async function spin(node, label, durationMs, signal) {
  const startedAt = performance.now();
  for (let frame = 0; performance.now() - startedAt < durationMs; frame++) {
    node.textContent = `→ ${label} ${SPINNER[frame % SPINNER.length]}`;
    await sleep(70, signal);
  }
  node.textContent = `→ ${label} `;
  node.append(h("span", { class: "gx-ok", text: "ok" }));
  await sleep(140, signal);
}
