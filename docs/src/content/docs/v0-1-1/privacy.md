---
title: Privacy and offline use
slug: v0-1-1/privacy
---

## Your files stay on your device

The tools read and process files inside your browser. There is no upload step and no server that receives your files.

The app stores a few things in your browser: your recent tools (up to 25 entries, which can include the words you searched for), your language and layout choice, and the file open in Studio, so you can carry on later. **Recent → Clear** removes the list. Starting a new file in Studio replaces the saved one.

The microphone is used only after you press a record button and allow it.

## What the app does download

* The page, its scripts and helper files come from the host that serves the app.
* The first time you run OCR, the Tesseract engine is downloaded from the jsDelivr CDN. The image or PDF you are reading is not sent anywhere.

As with any website, these hosts can see your IP address and which files were requested.

## Offline use

The app is not yet installable and has no offline cache of its own, so you need a connection to open it. Once a tool has loaded, most tools keep working if the connection drops. OCR may need the network.
