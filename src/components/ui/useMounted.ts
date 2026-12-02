import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getMounted = () => true;
const getServerMounted = () => false;

/**
 * False on the server and during hydration, true afterwards. React renders the
 * server snapshot while it hydrates and then re-renders with the client one, so
 * markup that depends on it never causes a hydration mismatch.
 */
export function useMounted() {
  return useSyncExternalStore(subscribe, getMounted, getServerMounted);
}
