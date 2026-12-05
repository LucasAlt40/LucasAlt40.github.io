export const LEADERBOARD_SIZE = 10;

/** Deixa só 3 letras/dígitos maiúsculos: "lu c!" → "LUC" */
export const normalizeName = (raw) =>
  String(raw ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 3);

/** Valida e normaliza uma entrada vinda de qualquer fonte (JSON, storage, API). */
export function toEntry(raw) {
  if (!raw || !/^[A-Z0-9]{3}$/.test(raw.name) || !Number.isFinite(raw.score)) return null;
  return { name: raw.name, score: Math.round(raw.score), time: Math.round(raw.time || 0), date: String(raw.date || "") };
}

/** Mais pontos primeiro; empate decidido pelo menor tempo. */
export function rank(entries, size = LEADERBOARD_SIZE) {
  return entries
    .map(toEntry)
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.time - b.time)
    .slice(0, size);
}

export const isSameEntry = (a, b) => Boolean(a && b) && a.name === b.name && a.score === b.score && a.date === b.date;

/**
 * Ranking com fontes de dados intercambiáveis (padrão Strategy/Repository):
 * lê de várias fontes e grava em uma. Qualquer objeto com read()/write() serve.
 */
export class Leaderboard {
  constructor({ readers, writer }) {
    this.readers = readers;
    this.writer = writer;
  }

  async list() {
    const lists = await Promise.all(this.readers.map((store) => store.read().catch(() => [])));
    return rank(lists.flat());
  }

  async submit(raw) {
    const entry = toEntry(raw);
    if (!entry) throw new TypeError("Entrada de ranking inválida");
    await this.writer.write(entry);
    return this.list();
  }
}
