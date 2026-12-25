---
title: Mitwirken
slug: v0-2-1/v0-2-0/v0-1-1/de/v0-1-0/contributing
---

Quellcode und Fehlerberichte finden Sie auf [GitHub](https://github.com/jepixo/tools).

## Vor einem Pull Request

```sh
npm run typecheck
npm run i18n:check
npm run build
```

## Übersetzungen

* Oberflächentexte stehen in `src/i18n/locales/<language>/ui.ts`, `shell.ts`. Englisch ist die Quelle; jede Sprache braucht dieselben Schlüssel.
* Studio-Texte nutzen `studio.*`-Schlüssel in `studio.ts`.
* Namen und Beschreibungen der Tools stehen nach Tool-ID in `tools.ts`.

Korrekturen von Muttersprachlern sind sehr willkommen.

## Dokumentation

Die Doku liegt in `docs/`. So starten Sie sie:

```sh
cd docs
npm install
npm run dev
```

Die Seiten unter `tools/` werden aus der Tool-Liste der App erzeugt. Bitte nicht von Hand ändern.
