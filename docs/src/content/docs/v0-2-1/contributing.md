---
title: Contributing
slug: v0-2-1/contributing
---

Source code and issues are on [GitHub](https://github.com/jepixo/tools).

## Before you open a pull request

```sh
npm run typecheck
npm run i18n:check
npm run build
```

## Translations

* Interface text lives in `src/i18n/locales/<language>/ui.ts`, `shell.ts`. English is the source; every other language must have the same keys.
* Studio text uses `studio.*` keys in `studio.ts`.
* Tool names and descriptions are in `tools.ts`, keyed by tool id.

Corrections from native speakers are very welcome.

## Documentation

The docs are in `docs/`. Run them with:

```sh
cd docs
npm install
npm run dev
```

Pages under `tools/` are generated from the app's tool list. Do not edit them by hand.
