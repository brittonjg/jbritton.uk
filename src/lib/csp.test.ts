import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");

// If the two drift, the browser blocks every report and nothing says so.
it("lets the browser send reports to the Sentry host in the DSN", () => {
  const dsn = read("../instrumentation-client.ts").match(/dsn: "([^"]+)"/)?.[1];
  const connectSrc = read("../../public/_headers").match(/Content-Security-Policy:.*connect-src ([^;]+);/)?.[1];

  expect(dsn).toBeDefined();
  expect(connectSrc?.split(" ")).toContain(new URL(dsn ?? "").origin);
});
