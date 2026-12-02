import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const fromRoot = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  test: {
    globals: true,
    // Library tests run in Node. A component test (*.test.tsx) opts in to the
    // DOM with `// @vitest-environment jsdom` as its first line.
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}", "test/**/*.test.{ts,tsx}"],
    exclude: ["**/node_modules/**", ".claude/**", ".next/**", "out/**"],
    // Adds the jest-dom matchers (toBeInTheDocument and friends) to expect.
    // `globals: true` also lets Testing Library clean up after every test.
    setupFiles: ["./vitest.setup.ts"],
  },
  resolve: {
    alias: {
      "@": fromRoot("./src"),
      // `server-only` throws when imported outside a React Server environment.
      // An empty module lets library tests import server-side code.
      "server-only": fromRoot("./test/stubs/server-only.ts"),
    },
  },
});
