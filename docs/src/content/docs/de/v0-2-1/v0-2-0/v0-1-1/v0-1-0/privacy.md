---
title: Datenschutz und Offline-Nutzung
slug: v0-2-1/v0-2-0/v0-1-1/de/v0-1-0/privacy
---

## Ihre Dateien bleiben auf Ihrem Gerät

Die Tools lesen und verarbeiten Dateien in Ihrem Browser. Es gibt keinen Upload und keinen Server, der Ihre Dateien empfängt.

Die App speichert einiges in Ihrem Browser: die letzten Tools (bis zu 25 Einträge, auch mit Ihren Suchbegriffen), Ihre Sprache und Ansicht sowie die im Studio geöffnete Datei, damit Sie später weiterarbeiten können. **Zuletzt → Leeren** entfernt die Liste. Eine neue Datei im Studio ersetzt die gespeicherte.

Das Mikrofon wird erst genutzt, wenn Sie eine Aufnahmetaste drücken und zustimmen.

## Was die App herunterlädt

* Seite, Skripte und Hilfsdateien kommen vom Host, der die App bereitstellt.
* Beim ersten OCR-Lauf wird die Tesseract-Engine vom CDN jsDelivr geladen. Ihr Bild oder PDF wird nirgendwohin gesendet.

Wie bei jeder Website können diese Hosts Ihre IP-Adresse und die angeforderten Dateien sehen.

## Offline-Nutzung

Die App lässt sich noch nicht installieren und hat keinen eigenen Offline-Cache. Zum Öffnen brauchen Sie daher eine Verbindung. Ist ein Tool geladen, funktionieren die meisten auch ohne Netz weiter. OCR benötigt möglicherweise das Netz.
