---
title: Cómo contribuir
slug: v0-2-1/v0-2-0/v0-1-1/es/v0-1-0/contributing
---

El código y las incidencias están en [GitHub](https://github.com/jepixo/tools).

## Antes de abrir un pull request

```sh
npm run typecheck
npm run i18n:check
npm run build
```

## Traducciones

* Los textos de la interfaz están en `src/i18n/locales/<language>/ui.ts`, `shell.ts`. El inglés es la fuente; todos los idiomas deben tener las mismas claves.
* Los textos de los estudios usan claves `studio.*` en `studio.ts`.
* Los nombres y descripciones de las herramientas están en `tools.ts`, por id.

Se agradecen mucho las correcciones de hablantes nativos.

## Documentación

La documentación está en `docs/`. Para ejecutarla:

```sh
cd docs
npm install
npm run dev
```

Las páginas de `tools/` se generan a partir de la lista de herramientas. No las edites a mano.
