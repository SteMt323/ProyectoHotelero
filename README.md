# Bruma del Pacífico

Sitio estático en React, TypeScript y Vite para un hotel boutique ficticio de San Juan del Sur, Nicaragua. Incluye inicio, catálogo, fichas de habitación, servicios, promociones, reservaciones, contacto y un documento 404 independiente.

## Desarrollo local

Necesitas Node.js 20.19 o 22.12 en adelante y npm.

1. Ejecuta `npm ci`.
2. Ejecuta `npm run dev` y abre la dirección local indicada en la terminal.
3. Ejecuta `npm run build` para verificar TypeScript y generar la distribución en `dist/`.
4. Ejecuta `npm run preview` para revisar la versión compilada. Visita `/404.html` para comprobar el documento de error.

La entrega estática es la carpeta `dist/` completa. La compilación predeterminada usa la raíz del sitio. Si más adelante se aloja bajo un prefijo conocido, como `/hotel/`, se puede compilar con `npm run build -- --base=/hotel/`. Conserva ese prefijo al servir los archivos. El documento 404 usa la misma base para sus recursos y el enlace de inicio.

## GitHub Pages

El sitio público está en [stemt323.github.io/ProyectoHotelero](https://stemt323.github.io/ProyectoHotelero/). Cada envío de cambios a `main` ejecuta `npm ci`, comprueba TypeScript y compila con la base `/ProyectoHotelero/`. GitHub Actions publica el contenido de `dist/`, incluido `404.html`. Para actualizar el catálogo publicado, edita `public/contenido.json` y sube el cambio a `main`.

## Estructura

- `src/components/` contiene la navegación, el pie, los formularios y los elementos reutilizables.
- `src/views/` contiene las vistas del sitio. Los archivos HTML en la raíz y en sus subcarpetas son las entradas de Vite.
- `src/content.ts` lee y valida el contenido editorial y centraliza las funciones de rutas, medios y precios.
- `public/contenido.json` contiene la información del hotel, las habitaciones, los servicios y las promociones. `public/media/` guarda las fotos WebP y `public/licencias/` los avisos de las tipografías y dependencias distribuidas.
- `404.html` es una entrada HTML que funciona sin JavaScript. Su integración como documento de error de Apache corresponde a la segunda etapa.
- `PRODUCT.md` y `DESIGN.md` describen el alcance y la identidad visual.

## Actualizar contenido

Edita `public/contenido.json` durante el desarrollo. En la distribución, puedes reemplazar `dist/contenido.json` para cambiar una tarifa, descripción o promoción sin compilar. Conserva la estructura, los identificadores de fichas existentes y las referencias a archivos reales. Sustituye una fotografía de `dist/media/` conservando su nombre y formato. Para cambiar la foto principal, sustituye ambas resoluciones. Mantén las mismas modificaciones en `public/` si luego vuelves a compilar.

Una nueva ficha de habitación requiere una entrada HTML para su ruta y una nueva compilación. Las tarifas se expresan en USD. Las fotografías se generaron para este establecimiento ficticio.

## Simulaciones

Las reservas validan campos obligatorios, fechas, cantidad de huéspedes y capacidad. El formulario de contacto valida los datos antes de mostrar la confirmación. Los campos personales se procesan en memoria durante la interacción. La confirmación de reserva muestra únicamente la habitación, fechas y número de huéspedes. El contenido se carga desde un JSON estático del mismo sitio.
