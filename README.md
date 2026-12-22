# raso.

Propuesta de rediseño para el sello raso. No es el sitio oficial. Es HTML, CSS y JavaScript, sin dependencias ni compilación.

## Publicarlo en GitHub Pages

1. Crea un repositorio público y sube el contenido de esta carpeta, incluida `.github`. En Mac está oculta: se muestra con Cmd + Mayús + punto.
2. En **Settings > Pages**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. En un par de minutos queda en `https://USUARIO.github.io/REPOSITORIO/`.

Para verlo sin publicar, abre `index.html`.

## Qué hay en cada archivo

| Archivo | Contenido |
| --- | --- |
| `index.html` | Estructura y textos |
| `estilo.css` | Aspecto |
| `tela.js` | La tela: pliegues, arrastre y tapas |
| `app.js` | Búsqueda, ficha, lista, artistas y reproductor |
| `datos/catalogo.js` | Los 658 lanzamientos, copiados de Bandcamp el 22/12/2026 |
| `scripts/actualizar.mjs` | Vuelve a copiar el catálogo |

## Actualizar el catálogo

`.github/workflows/actualizar.yml` corre `scripts/actualizar.mjs` cada día y publica si hay novedades. También se puede lanzar a mano desde **Actions**, o en local con `node scripts/actualizar.mjs`.

Usa una dirección de Bandcamp sin documentación pública, que puede cambiar o rechazar a los servidores de GitHub. Si falla, el catálogo existente queda como estaba.

## Antes de que sea oficial

- Cambiar el nombre de la cabecera, escrito en Nunito Sans, por el logo original.
- Quitar `noindex` de `index.html` y la nota de propuesta de la sección Sello.
- Confirmar con el sello el uso de las tapas, que se cargan desde los servidores de Bandcamp.

Tipografía: Nunito Sans, licencia OFL (`fuentes/LICENCIA-OFL.txt`).
