# Ono

Minimalist JSX static site generator powered by sucrase and UnoCSS.

## Design Goals

- Minimal pure-JS dependencies; core runs identically in Node and Web Workers.
- Small SSG subset: JSX -> HTML, UnoCSS, `public/`, and `barrels/`. No top-level `await`.

## Commands

```bash
pnpm install
pnpm test
pnpm build
pnpm --filter @hashrock/ono typecheck
```

See `packages/` (`ono`, `create-ono`, `repl`, `visual-editor`, `example`) for source and CLI usage (`npx ono --help`).

## License

MIT
