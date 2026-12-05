const LOCALES = { pt: "pt-BR", en: "en-US" };
const UNITS = {
  pt: { year: ["ano", "anos"], month: ["mês", "meses"], join: " e " },
  en: { year: ["yr", "yrs"], month: ["mo", "mos"], join: " " },
};

const localeOf = (lang) => LOCALES[lang] ?? LOCALES.pt;

/** "2026-09" → { year: 2026, month: 9 } */
export function parseYearMonth(iso) {
  const [year, month = 1] = String(iso).split("-").map(Number);
  return { year, month };
}

/** Meses entre início e fim, contando os dois (como o LinkedIn). Sem fim = até `today`. */
export function monthsBetween(start, end, today = new Date()) {
  const a = parseYearMonth(start);
  const b = end ? parseYearMonth(end) : { year: today.getUTCFullYear(), month: today.getUTCMonth() + 1 };
  return Math.max(1, (b.year - a.year) * 12 + (b.month - a.month) + 1);
}

/** 16 → "1 ano e 4 meses" / "1 yr 4 mos" */
export function formatDuration(months, lang) {
  const units = UNITS[lang] ?? UNITS.pt;
  const part = (n, [one, many]) => (n ? `${n} ${n > 1 ? many : one}` : "");
  return [part(Math.floor(months / 12), units.year), part(months % 12, units.month)].filter(Boolean).join(units.join);
}

/** "2026-09" → "Set. 2026" / "Sep 2026" */
export function formatYearMonth(iso, lang) {
  const { year, month } = parseYearMonth(iso);
  const name = new Intl.DateTimeFormat(localeOf(lang), { month: "short", timeZone: "UTC" }).format(Date.UTC(year, month - 1, 1));
  const label = name.charAt(0).toUpperCase() + name.slice(1).replace(/\.$/, "");
  return `${label}${lang === "en" ? "" : "."} ${year}`;
}

/** "2026-11-20" → "20 de nov. de 2026" / "Nov 20, 2026" */
export function formatDay(iso, lang) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(localeOf(lang), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    Date.UTC(year, month - 1, day),
  );
}
