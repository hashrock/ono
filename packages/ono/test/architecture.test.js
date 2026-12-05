import { test } from "node:test";
import assert from "node:assert";
import { access, readFile, readdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const PKG_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = join(PKG_DIR, "src");
const REPO_ROOT = join(PKG_DIR, "..", "..");

const BROWSER_SAFE_FILES = [
  "jsx-runtime.js",
  "renderer.js",
  "transformer.js",
  "bundler.js",
  "constants.js",
];

test("jsx-runtime.js is self-contained with zero imports", async () => {
  const source = await readFile(join(SRC_DIR, "jsx-runtime.js"), "utf-8");
  assert.doesNotMatch(source, /^\s*import\s+/m, "jsx-runtime.js must not have import statements");
});

test("browser-compatible core modules do not import node:* built-ins", async () => {
  const browserDir = join(SRC_DIR, "browser");
  const browserFiles = (await readdir(browserDir))
    .filter((f) => f.endsWith(".js"))
    .map((f) => join("browser", f));

  for (const rel of [...BROWSER_SAFE_FILES, ...browserFiles]) {
    const source = await readFile(join(SRC_DIR, rel), "utf-8");
    assert.doesNotMatch(
      source,
      /from\s+["']node:/,
      `${rel} must remain browser-compatible (no node:* imports)`,
    );
  }
});

test("package.json exports all resolve to existing files", async () => {
  const pkg = JSON.parse(await readFile(join(PKG_DIR, "package.json"), "utf-8"));
  for (const [subpath, target] of Object.entries(pkg.exports)) {
    await assert.doesNotReject(
      () => access(join(PKG_DIR, target)),
      `package.json export "${subpath}" -> "${target}" does not exist`,
    );
  }
});

test("CI workflow scripts for @hashrock/ono exist in package.json", async () => {
  const pkg = JSON.parse(await readFile(join(PKG_DIR, "package.json"), "utf-8"));
  const ci = await readFile(join(REPO_ROOT, ".github", "workflows", "ci.yml"), "utf-8");
  for (const [, script] of ci.matchAll(/pnpm\s+--filter\s+@hashrock\/ono\s+([A-Za-z0-9:_-]+)/g)) {
    assert.ok(
      script in pkg.scripts,
      `CI references "pnpm --filter @hashrock/ono ${script}" which is missing from package.json scripts`,
    );
  }
});
