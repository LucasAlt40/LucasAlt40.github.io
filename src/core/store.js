/**
 * Estado global mínimo (padrão Observer): quem precisa reagir a idioma, tema,
 * cor ou modo inspecionar assina o store, em vez de um módulo chamar o outro.
 */
export function createStore(initial) {
  let state = Object.freeze({ ...initial });
  const listeners = new Set();

  return {
    get state() {
      return state;
    },
    set(patch) {
      const changed = Object.keys(patch).filter((key) => !Object.is(state[key], patch[key]));
      if (!changed.length) return;
      const previous = state;
      state = Object.freeze({ ...state, ...patch });
      for (const listener of listeners) listener(state, previous, changed);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Chama `listener(valor)` sempre que `key` mudar (e já na assinatura, com `immediate`). */
    select(key, listener, { immediate = false } = {}) {
      if (immediate) listener(state[key]);
      return this.subscribe((next, _previous, changed) => {
        if (changed.includes(key)) listener(next[key]);
      });
    },
  };
}

/** Grava as chaves escolhidas no storage sempre que mudarem; null remove a chave. */
export function persist(store, keys, storage) {
  return store.subscribe((state, _previous, changed) => {
    for (const key of changed) {
      if (!keys.includes(key)) continue;
      if (state[key] == null) storage.removeItem(key);
      else storage.setItem(key, String(state[key]));
    }
  });
}
