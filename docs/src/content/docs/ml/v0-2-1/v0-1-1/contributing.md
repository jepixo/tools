---
title: സംഭാവന ചെയ്യുക
slug: v0-2-1/ml/v0-1-1/contributing
---

സോഴ്സ് കോഡും പ്രശ്നങ്ങളും [GitHub](https://github.com/jepixo/tools)-ൽ ഉണ്ട്.

## pull request തുറക്കും മുമ്പ്

```sh
npm run typecheck
npm run i18n:check
npm run build
```

## പരിഭാഷകൾ

* ഇന്റർഫേസ് ടെക്സ്റ്റ് `src/i18n/locales/<language>/ui.ts`, `shell.ts`-ൽ ആണ്. ഇംഗ്ലീഷാണ് ഉറവിടം; എല്ലാ ഭാഷയിലും അതേ കീകൾ വേണം.
* സ്റ്റുഡിയോ ടെക്സ്റ്റ് `studio.ts`-ൽ `studio.*` കീകൾ ഉപയോഗിക്കുന്നു.
* ടൂൾ പേരുകളും വിവരണങ്ങളും `tools.ts`-ൽ ടൂൾ id പ്രകാരം ഉണ്ട്.

മാതൃഭാഷക്കാരുടെ തിരുത്തലുകൾ സ്വാഗതം.

## ഡോക്യുമെന്റേഷൻ

ഡോക്സ് `docs/`-ൽ ആണ്. ഇങ്ങനെ പ്രവർത്തിപ്പിക്കാം:

```sh
cd docs
npm install
npm run dev
```

`tools/`-ലെ പേജുകൾ ആപ്പിന്റെ ടൂൾ പട്ടികയിൽ നിന്ന് സ്വയം ഉണ്ടാകുന്നു. അവ കൈകൊണ്ട് തിരുത്തരുത്.
