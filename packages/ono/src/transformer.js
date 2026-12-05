/**
 * Transformer - JSX (and TypeScript) to JavaScript, using sucrase.
 *
 * sucrase is a small, pure-JS transpiler that runs in the browser as well
 * as Node. It does not type-check; syntax errors are thrown with the file
 * name and line/column in the message.
 */
import { transform } from "sucrase";

/**
 * Transforms to apply for a given file name
 * @param {string} filename
 * @returns {import("sucrase").Transform[]}
 */
function transformsFor(filename) {
  if (filename.endsWith(".ts")) return ["typescript"];
  if (filename.endsWith(".tsx")) return ["typescript", "jsx"];
  return ["jsx"];
}

const JSX_IMPORT_SOURCE_PRAGMA = /(?:\/\*[\s\S]*?@jsxImportSource\b[\s\S]*?\*\/|\/\/[^\n]*@jsxImportSource\b)/;
const NAMESPACED_JSX_ATTR = /<[A-Za-z][^>]*\s[a-zA-Z_][\w-]*:[a-zA-Z_][\w-]*\s*=/;

/**
 * @param {string} source
 * @param {string} filename
 * @param {import("sucrase").Transform[]} extra
 */
function run(source, filename, extra) {
  if (JSX_IMPORT_SOURCE_PRAGMA.test(source)) {
    throw new Error(
      `${filename}: @jsxImportSource pragma is not supported; Ono uses classic JSX mode (h/Fragment) automatically.`,
    );
  }
  try {
    return transform(source, {
      transforms: [...transformsFor(filename), ...extra],
      jsxRuntime: "classic",
      jsxPragma: "h",
      jsxFragmentPragma: "Fragment",
      production: true,
      disableESTransforms: true,
      preserveDynamicImport: true,
      filePath: filename,
    }).code;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("Expected either /> or > at the end of the tag") &&
      NAMESPACED_JSX_ATTR.test(source)
    ) {
      error.message +=
        ' (Namespaced JSX attributes like xlink:href are not supported; use spread syntax: {...{ "xlink:href": "..." }})';
    }
    throw error;
  }
}

/**
 * Transform JSX to JavaScript, keeping ES module syntax.
 * @param {string} source - JSX source code
 * @param {string} [filename='input.jsx'] - File name, used to pick transforms and in errors
 * @returns {string} Transformed JavaScript code
 */
export function transformJSX(source, filename = "input.jsx") {
  return run(source, filename, []);
}

/**
 * Transform JSX to JavaScript and rewrite ES module syntax to
 * `require()` / `exports` so the bundler can link modules.
 * @param {string} source
 * @param {string} [filename='input.jsx']
 * @returns {string}
 */
export function transformModule(source, filename = "input.jsx") {
  return run(source, filename, ["imports"]);
}
