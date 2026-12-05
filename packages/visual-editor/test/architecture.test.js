import { test } from "node:test";
import assert from "node:assert";
import { readFile, readdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const SRC_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "src");

const MUTATING_EDIT_FNS = [
  "setAttr",
  "setText",
  "removeElement",
  "duplicateElement",
  "moveElementTo",
  "insertSnippet",
];

test("headless core modules do not import react or react-dom", async () => {
  for (const file of ["core.js", "editor.js", "jsx-source.js", "uno-controls.js"]) {
    const source = await readFile(join(SRC_DIR, file), "utf-8");
    assert.doesNotMatch(
      source,
      /from\s+["']react(?:-dom)?["']/,
      `${file} must stay headless (no react/react-dom imports)`,
    );
  }
});

test("UI components never import mutating source-edit functions directly", async () => {
  const componentFiles = (await readdir(join(SRC_DIR, "components")))
    .filter((f) => f.endsWith(".jsx") || f.endsWith(".js"))
    .map((f) => join("components", f));

  const uiFiles = ["VisualEditor.jsx", "useCompiler.js", ...componentFiles];
  const mutatorPattern = new RegExp(`\\b(?:${MUTATING_EDIT_FNS.join("|")})\\b`);

  for (const rel of uiFiles) {
    const source = await readFile(join(SRC_DIR, rel), "utf-8");
    const jsxSourceImports = source.matchAll(/import\s*\{([^}]+)\}\s*from\s*["'][^"']*jsx-source\.js["']/g);
    for (const [, imported] of jsxSourceImports) {
      assert.doesNotMatch(
        imported,
        mutatorPattern,
        `${rel} must dispatch reducer commands instead of calling jsx-source mutators directly`,
      );
    }
  }
});
