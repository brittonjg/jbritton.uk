"use client";

import { useSyncExternalStore } from "react";
import { getDuration } from "@/lib/dates";

interface LiveDurationProps {
  startDate: string;
  /** Duration calculated at build time, shown until the browser recalculates. */
  initial: string;
}

const subscribe = () => () => {};
// Month resolution is enough and keeps the snapshot a stable primitive.
const getMonthKey = () => {
  const now = new Date();
  return now.getFullYear() * 12 + now.getMonth();
};
const getServerMonthKey = () => null;

/**
 * The length of a role that hasn't ended, recalculated in the browser because
 * the static export would otherwise freeze it at the last build date. Only
 * "Present" roles hydrate this; see Duration.
 */
export default function LiveDuration({ startDate, initial }: LiveDurationProps) {
  const monthKey = useSyncExternalStore(subscribe, getMonthKey, getServerMonthKey);

  if (monthKey === null) return <>{initial}</>;

  // getDuration reads UTC fields, so build the date in UTC. A local date would
  // fall in the previous month's UTC for visitors ahead of UTC.
  const now = new Date(Date.UTC(Math.floor(monthKey / 12), monthKey % 12));
  return <>{getDuration(startDate, undefined, now)}</>;
}
