import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@commitflow/shared": path.resolve(__dirname, "./packages/shared/src"),
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: [
      "packages/cli/src/**/*.test.ts",
      "packages/react/src/**/*.test.tsx",
    ],
    exclude: ["packages/**/dist/**", "node_modules/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["packages/*/src/**/*.{ts,tsx}"],
      exclude: ["packages/*/src/**/*.test.{ts,tsx}", "packages/*/dist/**"],
    },
  },
});
