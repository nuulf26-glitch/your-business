# Local launch examples

These four fictional businesses use the native CYB compiler and renderer with
hand-authored plans. They demonstrate rendering and navigation. They do not
represent fresh AI output or verified merchant inventory. The contact form
acknowledges a local mock submission only.

From the repository root, compile the backend and regenerate the examples:

```sh
(cd backend && ./node_modules/.bin/tsc -p tsconfig.json)
node tests/launch-demo/build.cjs
npm run dev -- --host 127.0.0.1 --port 4181 --strictPort
```

Open [the local preview](http://127.0.0.1:4181/tests/launch-demo/preview.html).

With the server running, set `CHROMIUM_PATH` to a local Chrome executable if
Playwright Chromium is unavailable, then run
`node tests/launch-demo/verify.mjs`. Screenshots and results are written to
`artifacts/launch-sprint-demo`.
