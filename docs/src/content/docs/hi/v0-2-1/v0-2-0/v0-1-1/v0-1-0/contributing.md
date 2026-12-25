---
title: योगदान करें
slug: v0-2-1/v0-2-0/v0-1-1/hi/v0-1-0/contributing
---

सोर्स कोड और समस्याएँ [GitHub](https://github.com/jepixo/tools) पर हैं।

## पुल रिक्वेस्ट खोलने से पहले

```sh
npm run typecheck
npm run i18n:check
npm run build
```

## अनुवाद

* इंटरफ़ेस का टेक्स्ट `src/i18n/locales/<language>/ui.ts`, `shell.ts` में है। अंग्रेज़ी स्रोत है; हर भाषा में वही कुंजियाँ होनी चाहिए।
* स्टूडियो का टेक्स्ट `studio.ts` में `studio.*` कुंजियों का उपयोग करता है।
* टूल के नाम और विवरण `tools.ts` में टूल id के अनुसार हैं।

मातृभाषी लोगों के सुधार का स्वागत है।

## दस्तावेज़

दस्तावेज़ `docs/` में हैं। इन्हें ऐसे चलाएँ:

```sh
cd docs
npm install
npm run dev
```

`tools/` के पेज ऐप की टूल सूची से अपने-आप बनते हैं। इन्हें हाथ से न बदलें।
