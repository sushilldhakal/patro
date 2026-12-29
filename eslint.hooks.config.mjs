// React's hook rules for the phone app and the shared packages, which have no other ESLint run
// (the website lints itself in apps/web). Only these two rules: a hook called conditionally crashes
// the app, and a missing dependency leaves a stale value on screen.
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default [
  { ignores: ["**/node_modules/**", "**/dist/**", "**/.expo/**", "**/*.d.ts", "apps/mobile/ios/**", "apps/mobile/android/**"] },
  {
    files: ["apps/mobile/**/*.{ts,tsx}", "packages/*/src/**/*.{ts,tsx}"],
    languageOptions: { parser: tseslint.parser },
    // The TypeScript plugin is loaded only so the files' own disable comments for its rules resolve.
    plugins: { "react-hooks": reactHooks, "@typescript-eslint": tseslint.plugin },
    linterOptions: { reportUnusedDisableDirectives: "off" },
    rules: { "react-hooks/rules-of-hooks": "error", "react-hooks/exhaustive-deps": "error" },
  },
];
