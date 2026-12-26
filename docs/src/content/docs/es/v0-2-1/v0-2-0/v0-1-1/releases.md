---
title: Cómo funcionan las versiones
slug: v0-2-1/v0-2-0/es/v0-1-1/releases
---

Una versión es una etiqueta de git como `v1.2.0`. El número debe coincidir con `version` en `package.json`, que la aplicación también muestra.

Al subir la etiqueta se inicia un flujo de GitHub Actions que:

1. comprueba los tipos y las traducciones,
2. compila la aplicación y esta documentación,
3. guarda una copia de la documentación de esa versión,
4. crea una release en GitHub con notas y un zip del sitio compilado,
5. actualiza la rama `releases`, desde la que Cloudflare compila y despliega.

Tras la primera versión, un menú de versiones permite leer las anteriores.
