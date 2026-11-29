import { vi } from "vitest";

type Listener = (event: MediaQueryListEvent) => void;

/**
 * jsdom has no `window.matchMedia`. This installs a stand-in that answers
 * `false` to every query until a test says otherwise, and lets a test flip a
 * query and fire its `change` listeners (a window widening past a breakpoint,
 * say). Call it from `beforeEach`; each test file gets a fresh jsdom.
 */
export function installMatchMedia() {
  const answers = new Map<string, boolean>();
  const listeners = new Map<string, Set<Listener>>();

  const listenersFor = (query: string) => {
    let set = listeners.get(query);
    if (!set) {
      set = new Set();
      listeners.set(query, set);
    }
    return set;
  };

  const matchMedia = vi.fn((query: string) => ({
    get matches() {
      return answers.get(query) ?? false;
    },
    media: query,
    onchange: null,
    addEventListener: (_type: string, listener: Listener) => listenersFor(query).add(listener),
    removeEventListener: (_type: string, listener: Listener) => listenersFor(query).delete(listener),
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: matchMedia,
  });

  return {
    matchMedia,
    /** Sets the answer for `query` and tells everything listening to it. */
    change(query: string, matches: boolean) {
      answers.set(query, matches);
      for (const listener of listenersFor(query)) {
        listener({ matches, media: query } as MediaQueryListEvent);
      }
    },
    listenerCount: (query: string) => listenersFor(query).size,
  };
}
