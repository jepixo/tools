---
title: Privacidad y uso sin conexión
slug: v0-2-1/v0-2-0/v0-1-1/es/v0-1-0/privacy
---

## Tus archivos no salen de tu dispositivo

Las herramientas leen y procesan los archivos dentro del navegador. No hay subida ni servidor que reciba tus archivos.

La aplicación guarda algunas cosas en tu navegador: las herramientas recientes (hasta 25, que pueden incluir lo que buscaste), tu idioma y vista, y el archivo abierto en Studio, para que puedas seguir después. **Reciente → Borrar** elimina la lista. Empezar un archivo nuevo en Studio reemplaza el guardado.

El micrófono solo se usa cuando pulsas un botón de grabar y lo permites.

## Qué descarga la aplicación

* La página, sus scripts y archivos auxiliares vienen del servidor que aloja la aplicación.
* La primera vez que usas OCR, el motor Tesseract se descarga del CDN jsDelivr. Tu imagen o PDF no se envía a ningún sitio.

Como en cualquier web, esos servidores pueden ver tu dirección IP y los archivos solicitados.

## Uso sin conexión

La aplicación todavía no se puede instalar ni tiene caché propia sin conexión, así que necesitas red para abrirla. Una vez cargada una herramienta, la mayoría sigue funcionando aunque se corte la conexión. El OCR puede necesitar la red.
