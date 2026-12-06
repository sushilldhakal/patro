#!/usr/bin/env node
/**
 * No `any` in the apps or the shared packages, tests included: every value is typed from its data.
 * Parses each tracked .ts/.tsx file and fails on any `any` type, so a word "any" in text or a
 * variable named `any` does not count. Outside tests, the ways round the type checker fail too: `as never`,
 * `as unknown as …`, and `@ts-ignore` / `@ts-expect-error` / `@ts-nocheck` comments (test fixtures may
 * stand in for part of a value).
 *
 *   npm run check:no-any
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ts = createRequire(join(root, "apps/web/package.json"))("typescript");

const files = execSync("git ls-files 'apps/web/*' 'apps/mobile/*' 'packages/*'", { cwd: root, encoding: "utf8" })
  .split("\n")
  .filter((f) => /\.(ts|tsx|mts)$/.test(f) && !f.endsWith(".d.ts") && !/\/(node_modules|ios|android)\//.test(f));

const found = [];
for (const file of files) {
  const text = readFileSync(join(root, file), "utf8");
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const report = (pos, what) => {
    const { line } = source.getLineAndCharacterOfPosition(pos);
    found.push(`${file}:${line + 1}: ${what}: ${text.split("\n")[line].trim()}`);
  };
  const isTest = /(^|\/)test\/|\.test\.tsx?$/.test(file);
  (function visit(node) {
    if (node.kind === ts.SyntaxKind.AnyKeyword) report(node.getStart(source), "any");
    if (!isTest && ts.isAsExpression(node)) {
      if (node.type.kind === ts.SyntaxKind.NeverKeyword) report(node.getStart(source), "as never");
      const inner = ts.isParenthesizedExpression(node.expression) ? node.expression.expression : node.expression;
      if (ts.isAsExpression(inner) && inner.type.kind === ts.SyntaxKind.UnknownKeyword) report(node.getStart(source), "as unknown as");
    }
    ts.forEachChild(node, visit);
  })(source);
  if (!isTest) for (const match of text.matchAll(/@ts-(ignore|expect-error|nocheck)\b/g)) report(match.index, `@ts-${match[1]}`);
}

if (found.length) {
  console.error(`check-no-any: ${found.length} untyped spot(s). Type them from their data:\n${found.join("\n")}`);
  process.exit(1);
}
console.log(`check-no-any: ${files.length} files, no \`any\`, \`as never\`, \`as unknown as\` or @ts- suppressions.`);
