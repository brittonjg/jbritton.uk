import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { lightColours } from "@/lib/tokens";

// tokens.ts mirrors the light theme for the build-time share image, which
// can't read CSS variables. globals.css is the source of truth, so this test
// fails when the two drift apart.

const css = readFileSync(fileURLToPath(new URL("../styles/globals.css", import.meta.url)), "utf8");

/** The `@theme { ... }` block. It holds the light values; the dark ones live under `.dark`. */
function themeBlock(source: string) {
  const start = source.indexOf("@theme {");
  if (start === -1) throw new Error("globals.css has no @theme block");
  const end = source.indexOf("\n}", start);
  if (end === -1) throw new Error("globals.css: the @theme block never closes");
  return source.slice(start, end);
}

/** `textPrimary` becomes `text-primary`. */
const toTokenName = (key: string) => key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

function lightValueOf(name: string) {
  const match = new RegExp(`--color-${name}:\\s*([^;]+);`).exec(themeBlock(css));
  return match?.[1]?.trim().toLowerCase();
}

describe("lightColours", () => {
  it("mirrors at least the colours the share image needs", () => {
    expect(Object.keys(lightColours).length).toBeGreaterThan(0);
  });

  it.each(Object.entries(lightColours))("%s matches its light value in globals.css", (key, value) => {
    const name = toTokenName(key);
    const cssValue = lightValueOf(name);

    expect(cssValue, `--color-${name} is missing from the @theme block in globals.css`).toBeDefined();
    expect(value.toLowerCase()).toBe(cssValue);
  });

  it("reads the light value, not the dark override of the same token", () => {
    // `--color-accent` appears in both the @theme block and the .dark block
    expect(css.match(/--color-accent:/g)?.length).toBeGreaterThan(1);
    expect(lightValueOf("accent")).toBe(lightColours.accent);
  });
});
