import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const excluded = new Set([
  ".git",
  ".next",
  ".expo",
  "node_modules",
  "dist",
  "build",
  ".venv",
  "test-results",
  "playwright-report",
  ".cache",
  "coverage",
  "tmp",
]);

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (excluded.has(entry.name)) continue;
    const path = resolve(dir, entry.name);
    yield relative(root, path).split(sep).join("/");
    if (entry.isDirectory()) yield* walk(path);
  }
}

// Compare names case-sensitively even on Windows. GitHub resolves links on Linux.
const files = new Set(walk(root));
test("Local Markdown links point to files or directories in this checkout", () => {
  const missing = [];
  for (const path of files) {
    if (!path.endsWith(".md")) continue;
    const source = readFileSync(resolve(root, path), "utf8").replace(
      /```[\s\S]*?```/g,
      "",
    );
    for (const [, link] of source.matchAll(/\]\(([^\s)]+)\)/g)) {
      if (/^(?:[a-z]+:|#|\/\/)/i.test(link)) continue;
      const target = resolve(
        root,
        dirname(path),
        decodeURIComponent(link.split(/[?#]/)[0]),
      );
      const name = relative(root, target).split(sep).join("/");
      if (name && !files.has(name)) missing.push(path + " -> " + link);
    }
  }
  assert.deepEqual(missing, []);
});

test("Client imports stay in their app or the shared search package", () => {
  const invalid = [];
  for (const file of files) {
    const area = file.match(/^(apps\/(?:web|mobile)|packages\/search)\//)?.[1];
    if (!area || !/\.tsx?$/.test(file) || file.endsWith(".d.ts")) continue;
    const source = readFileSync(resolve(root, file), "utf8");
    for (const [, spec] of source.matchAll(
      /(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["']([^"']+)["']/g,
    )) {
      const webAlias = area === "apps/web" && spec.startsWith("@/");
      if (!spec.startsWith(".") && !webAlias) {
        if (area === "packages/search") invalid.push(file + " -> " + spec);
        continue;
      }
      const target = webAlias
        ? resolve(root, "apps/web/src", spec.slice(2))
        : resolve(root, dirname(file), spec);
      const path = relative(root, target).split(sep).join("/");
      const outside =
        !path.startsWith(area + "/") && !path.startsWith("packages/search/");
      const reverseDependency =
        (file.startsWith("apps/web/src/shared/") ||
          file.startsWith("apps/web/src/scenes/")) &&
        path.startsWith("apps/web/src/features/");
      if (outside || reverseDependency) invalid.push(file + " -> " + spec);
    }
  }
  assert.deepEqual(invalid, []);
});
