---
title: Erste Schritte
slug: v0-2-1/v0-2-0/v0-1-1/de/v0-1-0/getting-started
---

## Die App benutzen

1. Öffnen Sie die App. Ein Konto ist nicht nötig.
2. Wählen Sie ein Tool aus der Liste oder tippen Sie Ihr Anliegen in die Suche. Mit `/` springen Sie ins Eingabefeld.
3. Legen Sie eine Datei ab, fügen Sie sie ein oder fügen Sie Text ein. Die App schlägt passende Tools vor.
4. Tool ausführen und Ergebnis herunterladen.

Die Sprache wählen Sie über die Weltkugel auf der Startseite, unter **Tools** und im Studio. **Tools** zeigt alles nach Kategorien, **Zuletzt** auf der Startseite die zuletzt genutzten Tools.

## Selbst betreiben

Sie brauchen [Node.js](https://nodejs.org/) 24 oder neuer.

```sh
git clone https://github.com/jepixo/tools.git
cd tools
npm install
npm run dev
```

`npm run build` schreibt die fertige Website nach `dist/`.
