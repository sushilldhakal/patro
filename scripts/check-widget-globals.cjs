// Each iOS / Android widget and Live Activity layout ("widget" directive) is turned into text and run on its own in the widget
// runtime: a name it uses from outside its own body (an import, a module constant) is missing there and blanks the
// whole widget. This lists such names and fails if any is not a runtime global (@expo/ui or a JS built-in).
const babel = require("@babel/core");
const parser = require("@babel/parser");
const traverse = require("@babel/traverse").default;
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const mobile = path.join(root, "apps/mobile");
const ui = new Set(
  execSync("grep -rhoE 'export declare (function|const) [A-Za-z0-9_]+' node_modules/@expo/ui/build/swift-ui node_modules/@expo/ui/build/jetpack-compose", { cwd: root })
    .toString()
    .split("\n")
    .map((l) => l.split(" ").pop())
    .filter(Boolean),
);
const builtin = new Set([...Object.getOwnPropertyNames(globalThis), "undefined"]);
// Babel helpers come from this script's plain preset (the app's Hermes build keeps the syntax), and the JSX runtime.
const helper = (n) => /^_[a-zA-Z]/.test(n);

let bad = 0;
const files = fs.readdirSync(path.join(mobile, "widgets")).filter((f) => f.endsWith(".ios.tsx") || f.endsWith(".android.tsx"));
for (const f of files) {
  const file = path.join(mobile, "widgets", f);
  const code = babel.transformFileSync(file, {
    cwd: mobile,
    babelrc: false,
    configFile: false,
    presets: [["babel-preset-expo", {}]],
    caller: { name: "metro", platform: f.endsWith(".android.tsx") ? "android" : "ios", bundler: "metro" },
  }).code;
  traverse(parser.parse(code, { sourceType: "module" }), {
    TemplateLiteral(p) {
      const raw = p.node.quasis[0]?.value.cooked ?? "";
      if (!raw.startsWith("function")) return;
      const free = new Set();
      traverse(parser.parse(`(${raw})`), {
        ReferencedIdentifier(q) {
          const n = q.node.name;
          if (!q.scope.hasBinding(n) && !ui.has(n) && !builtin.has(n) && !helper(n)) free.add(n);
        },
      });
      if (free.size) {
        bad += 1;
        console.error(`widgets/${f}: the layout uses ${[...free].join(", ")}, which the widget runtime does not have — define it inside the layout.`);
      }
    },
  });
}
if (bad) process.exit(1);
console.log(`${files.length} widget layouts use only runtime globals`);
