---
title: योगदान द्या
slug: v0-2-1/v0-2-0/v0-1-1/mr/v0-1-0/contributing
---

स्रोत कोड आणि समस्या [GitHub](https://github.com/jepixo/tools) वर आहेत.

## पुल रिक्वेस्ट उघडण्यापूर्वी

```sh
npm run typecheck
npm run i18n:check
npm run build
```

## भाषांतर

* इंटरफेसचा मजकूर `src/i18n/locales/<language>/ui.ts`, `shell.ts` मध्ये आहे. इंग्रजी हा स्रोत; प्रत्येक भाषेत त्याच कळा हव्यात.
* स्टुडिओचा मजकूर `studio.ts` मधील `studio.*` कळा वापरतो.
* टूलची नावे आणि वर्णने `tools.ts` मध्ये टूल id नुसार आहेत.

मातृभाषिकांच्या सुधारणांचे स्वागत आहे.

## दस्तऐवज

दस्तऐवज `docs/` मध्ये आहेत. असे चालवा:

```sh
cd docs
npm install
npm run dev
```

`tools/` मधील पाने ॲपच्या टूल यादीतून आपोआप तयार होतात. ती हाताने बदलू नका.
