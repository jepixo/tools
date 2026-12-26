---
title: So funktionieren Releases
slug: v0-2-1/v0-2-0/de/v0-1-1/releases
---

Ein Release ist ein Git-Tag wie `v1.2.0`. Die Nummer muss zu `version` in `package.json` passen, die auch in der App angezeigt wird.

Das Pushen des Tags startet einen GitHub-Actions-Workflow, der:

1. Typen und Übersetzungen prüft,
2. App und Dokumentation baut,
3. eine Kopie der Doku für diese Version speichert,
4. ein GitHub-Release mit Notizen und einer ZIP der gebauten Website anlegt,
5. den Branch `releases` aktualisiert, aus dem Cloudflare baut und ausliefert.

Nach dem ersten Release lassen sich ältere Versionen über das Versionsmenü lesen.
