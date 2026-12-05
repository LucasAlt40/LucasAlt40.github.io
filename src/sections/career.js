import { h, mount, svg } from "../core/dom.js";
import { formatDuration, formatYearMonth, monthsBetween } from "../lib/dates.js";
import { tagList, textList } from "./shared.js";

const when = (iso, lang) => h("time", { datetime: iso, text: formatYearMonth(iso, lang) });

function startFlag() {
  const icon = svg("svg", { viewBox: "0 0 24 24", class: "job__pole" });
  icon.append(svg("path", { d: "M5 22V3" }), svg("path", { d: "M5 4h12l-2.5 4 2.5 4H5" }));
  return icon;
}

function jobNode(isStart) {
  return h("span", { class: "job__node", "aria-hidden": "true" }, [isStart && startFlag()]);
}

function metricList(metrics) {
  if (!metrics.length) return null;
  return h(
    "ul",
    { class: "job__metrics" },
    metrics.map((metric) => h("li", {}, [h("strong", { text: metric.value }), h("span", { text: metric.label })])),
  );
}

function futureStep(ui) {
  return h("li", { class: "job job--future job--right" }, [
    h("div", { class: "job__when" }, [
      h("span", { class: "job__year", "aria-hidden": "true", text: "20??" }),
      h("p", { class: "job__range mono" }, [h("span", { class: "now", text: ui.futureWhen })]),
    ]),
    jobNode(false),
    h("article", { class: "job__card" }, [h("h3", { class: "job__title", text: ui.futureTitle }), h("p", { class: "job__summary", text: ui.futureText })]),
  ]);
}

function jobStep(job, { index, isFirstJob, lang, ui }) {
  const isCurrent = !job.end;
  const classes = ["job", index % 2 === 0 ? "job--left" : "job--right", isCurrent && "job--current", isFirstJob && "job--start"];
  const flags = [
    isCurrent && h("span", { class: "job__flag job__flag--now", text: ui.trailNow }),
    isFirstJob && h("span", { class: "job__flag job__flag--start", text: `⚑ ${ui.trailStart}` }),
  ];
  return h("li", { class: classes.filter(Boolean).join(" ") }, [
    h("div", { class: "job__when" }, [
      h("span", { class: "job__year", "aria-hidden": "true", text: job.start.slice(0, 4) }),
      h("p", { class: "job__range mono" }, [when(job.start, lang), " → ", isCurrent ? h("span", { class: "now", text: ui.present }) : when(job.end, lang)]),
      h("p", { class: "job__dur mono", text: `${formatDuration(monthsBetween(job.start, job.end), lang)} · ${job.location}` }),
      flags.some(Boolean) && h("p", { class: "job__flags" }, flags),
    ]),
    jobNode(isFirstJob),
    h("article", { class: "job__card" }, [
      h("header", { class: "job__head" }, [
        h("span", { class: "job__logo", "aria-hidden": "true", text: job.company.charAt(0) }),
        h("div", {}, [h("h3", { class: "job__title", text: job.company }), h("p", { class: "job__role", text: job.role })]),
      ]),
      h("p", { class: "job__summary", text: job.summary }),
      metricList(job.metrics),
      h("ul", { class: "job__list" }, textList(job.highlights)),
      tagList(job.tags, "tags job__tags"),
    ]),
  ]);
}

/** Lista do mais recente (topo) ao início (base); o primeiro item é o próximo passo. */
export function renderCareer(list, experience, { lang, ui }) {
  const last = experience.length - 1;
  mount(list, [futureStep(ui), ...experience.map((job, index) => jobStep(job, { index, isFirstJob: index === last, lang, ui }))]);
}
