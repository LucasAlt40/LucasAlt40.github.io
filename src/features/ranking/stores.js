import { Leaderboard, rank } from "./leaderboard.js";

/** Ranking base versionado no repositório (somente leitura). */
export class StaticJsonStore {
  constructor(url, fetcher = fetch) {
    this.url = url;
    this.fetcher = fetcher;
  }

  async read() {
    const response = await this.fetcher(this.url, { cache: "no-store" });
    if (!response.ok) return [];
    const json = await response.json();
    return json.entries ?? [];
  }
}

/** Vitórias de quem joga, guardadas em JSON no próprio navegador. */
export class LocalStore {
  constructor(storage, key) {
    this.storage = storage;
    this.key = key;
  }

  async read() {
    try {
      return JSON.parse(this.storage.getItem(this.key) ?? "[]");
    } catch {
      return [];
    }
  }

  async write(entry) {
    const entries = rank([...(await this.read()), entry]);
    this.storage.setItem(this.key, JSON.stringify(entries));
  }
}

/** Ranking global: GET devolve { entries }, POST recebe uma entrada. */
export class RemoteStore {
  constructor(endpoint, fetcher = fetch) {
    this.endpoint = endpoint;
    this.fetcher = fetcher;
  }

  async read() {
    const response = await this.fetcher(this.endpoint, { cache: "no-store" });
    const json = await response.json();
    return json.entries ?? json;
  }

  async write(entry) {
    await this.fetcher(this.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    });
  }
}

export function createLeaderboard({ endpoint, staticUrl, storage, storageKey }) {
  if (endpoint) {
    const remote = new RemoteStore(endpoint);
    return new Leaderboard({ readers: [remote], writer: remote });
  }
  const local = new LocalStore(storage, storageKey);
  return new Leaderboard({ readers: [new StaticJsonStore(staticUrl), local], writer: local });
}
