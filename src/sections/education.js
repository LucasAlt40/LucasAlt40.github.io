import { h, mount } from "../core/dom.js";
import { formatYearMonth } from "../lib/dates.js";

export function renderEducation(list, education, { lang }) {
  mount(
    list,
    education.map((item) =>
      h("li", { class: "course reveal" }, [
        h("p", { class: "course__when mono" }, [
          h("time", { datetime: item.start, text: formatYearMonth(item.start, lang) }),
          " → ",
          h("time", { datetime: item.end, text: formatYearMonth(item.end, lang) }),
        ]),
        h("h3", { class: "course__title", text: item.course }),
        h("p", { class: "course__school", text: `${item.school} · ${item.place}` }),
        item.note &&
          (item.link
            ? h("a", { class: "course__note", href: item.link, text: `${item.note} →` })
            : h("p", { class: "course__note", text: item.note })),
      ]),
    ),
  );
}

export function renderLanguages(target, languages) {
  mount(
    target,
    languages.flatMap((language, index) => [index ? " · " : null, `${language.name} `, h("span", { class: "muted", text: language.level.toLowerCase() })]).filter(Boolean),
  );
}
