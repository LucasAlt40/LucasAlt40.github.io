import { h } from "../../core/dom.js";
import { clock } from "../../lib/format.js";
import { isSameEntry, normalizeName } from "../ranking/leaderboard.js";

/** Painel de mensagens por cima do labirinto (início, vitória, derrota, ranking). */
export class Overlay {
  constructor(element) {
    this.element = element;
  }

  show({ title, lines = [], tone = "default" }) {
    this.element.hidden = false;
    this.element.dataset.tone = tone;
    this.element.replaceChildren(h("p", { class: "gx__big", text: title }), ...lines.map((text) => h("p", { text })));
  }

  append(...nodes) {
    this.element.append(...nodes);
  }

  hide() {
    this.element.hidden = true;
    this.element.replaceChildren();
  }
}

/** Campo das 3 letras. Resolve com o nome quando a pessoa confirma. */
export function askInitials(text) {
  const input = h("input", {
    id: "gx-initials",
    maxlength: 3,
    autocomplete: "off",
    spellcheck: "false",
    autocapitalize: "characters",
    enterkeyhint: "done",
    required: true,
  });
  const slots = [0, 1, 2].map(() => h("span", { "aria-hidden": "true" }));
  const form = h("form", { class: "gx__name" }, [
    h("label", { for: input.id, text: text.nameAsk }),
    h("div", { class: "gx__slots" }, slots),
    input,
    h("p", { class: "gx__hint", text: text.nameHint }),
  ]);

  const sync = () => {
    input.value = normalizeName(input.value);
    slots.forEach((slot, index) => {
      slot.textContent = input.value[index] ?? "_";
      slot.classList.toggle("is-current", index === Math.min(input.value.length, 2));
    });
  };
  input.addEventListener("input", sync);
  form.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
    input.focus();
  });
  sync();

  const submitted = new Promise((resolve) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      sync();
      if (input.value.length !== 3) {
        form.classList.remove("is-invalid");
        void form.offsetWidth;
        form.classList.add("is-invalid");
        return;
      }
      input.disabled = true;
      resolve(input.value);
    });
  });

  return { element: form, focus: () => input.focus(), submitted };
}

export function leaderboardTable(entries, text, mine = null) {
  const box = h("section", { class: "gx__rank", "aria-label": text.rankTitle }, [h("p", { class: "gx__muted", text: `— ${text.rankTitle} —` })]);
  if (!entries.length) {
    box.append(h("p", { class: "gx__muted", text: text.rankEmpty }));
    return box;
  }
  let found = false;
  const rows = entries.map((entry, index) => {
    const isMine = !found && isSameEntry(entry, mine);
    found ||= isMine;
    return h("li", { class: isMine ? "is-mine" : null }, [
      h("span", { class: "gx__pos", text: String(index + 1).padStart(2, "0") }),
      h("span", { class: "gx__who", text: entry.name }),
      h("span", { class: "gx__pts", text: String(entry.score) }),
      h("span", { class: "gx__time", text: clock(entry.time) }),
      h("span", { class: "gx__you", text: isMine ? text.you : "" }),
    ]);
  });
  box.append(h("ol", {}, rows));
  if (mine && !found) box.append(h("p", { class: "gx__muted", text: text.notTop }));
  return box;
}
