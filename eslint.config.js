import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["dist", "dev-dist", "scripts/.cache", "playwright-report", "test-results"] },
  js.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
];
