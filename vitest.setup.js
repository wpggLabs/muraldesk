// Node 25/26 exposes a built-in global `localStorage` getter that returns
// `undefined` unless `--localstorage-file` is passed, which prevents Vitest
// from copying jsdom's working `window.localStorage` onto `globalThis`.
// Only shim when `window` is present (jsdom env) and `localStorage` is missing.
if (typeof window !== 'undefined' && typeof globalThis.localStorage === 'undefined') {
  const store = new Map()
  const shim = {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key) {
      const k = String(key)
      return store.has(k) ? store.get(k) : null
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null
    },
    removeItem(key) {
      store.delete(String(key))
    },
    setItem(key, value) {
      store.set(String(key), String(value))
    },
  }
  Object.defineProperty(globalThis, 'localStorage', {
    value: shim,
    configurable: true,
    writable: true,
  })
  if (typeof window !== 'undefined' && typeof window.localStorage === 'undefined') {
    Object.defineProperty(window, 'localStorage', {
      value: shim,
      configurable: true,
      writable: true,
    })
  }
}
