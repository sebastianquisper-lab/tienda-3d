# Tienda 3D · Origen

Visor local con Vite, JavaScript y Three.js. El restaurante "El Rocoto" (modelo 3D creado con código en `restaurant.js`) y sus platos son un ejemplo. No incluye un escaneo real ni un número de WhatsApp.

## Iniciar

Necesitas Node.js 20.19+ o una versión posterior compatible con Vite.

```bash
cd tienda-3d
npm install
npm run dev
```

Abre la URL que imprima Vite, normalmente http://127.0.0.1:5173. No abras index.html directamente. `npm install` copia los decodificadores Draco desde Three.js a `public/draco/`.

## Archivos

```text
tienda-3d/
├── index.html
├── main.js
├── style.css
├── package.json
├── package-lock.json
├── scripts/copy-draco.mjs
└── public/
    ├── config.json
    ├── products.json
    ├── images/ (ilustraciones SVG de ejemplo)
    ├── draco/ (generado al instalar)
    └── local.glb (añade tu propio modelo)
```

## Usar tu negocio

1. Copia tu GLB a `public/local.glb`. Si no se puede cargar, el visor muestra una escena de ejemplo y lo indica en pantalla. Se admiten GLB normales y comprimidos con Draco. Conserva el eje Y vertical al exportar desde Blender. Se conservan el origen y la escala del archivo; la cámara se ajusta a sus dimensiones. Los modelos animados se muestran estáticos.
2. Edita `public/config.json`: `modelo` es la ruta relativa a `public/`, `whatsapp` es tu número con código de país y solo dígitos (Perú: `51` seguido de tu número), `moneda` es `PEN` y `debug` activa las coordenadas. WhatsApp permanece desactivado mientras no haya un número válido.
3. Cambia el nombre, rubro, ubicación y textos en `index.html`. El letrero de la escena de ejemplo se edita en `createDemo()` de `main.js`; no altera tu GLB.
4. Sustituye las ilustraciones por fotos propias dentro de `public/images/` y actualiza `imagen` en los productos.

## Agregar un producto y ubicarlo

Añade un objeto a la lista de `public/products.json` (separa objetos con comas; no dejes coma al final):

```json
{
  "id": "espresso",
  "nombre": "Espresso",
  "precio": 8,
  "descripcion": "Café peruano recién molido.",
  "imagen": "images/espresso.jpg",
  "categoria": "CAFÉ DE ESPECIALIDAD",
  "posicion": [0, 1.5, 0]
}
```

Cada `id` debe ser único; `precio` debe ser numérico. `categoria` es opcional. Agrega también la imagen referenciada.

Activa **Debug**, abre la página con `?debug=1` o configura `debug: true`. Haz clic sobre una superficie del modelo: verás `[x,y,z]` en la consola del navegador y debajo de la carta. Copia esos valores a `posicion`; incrementa un poco `y` para que el punto flote. El modo debug prioriza las superficies del modelo en lugar de seleccionar productos. Desactívalo para probar los puntos. Las coordenadas son mundiales y no se transforma el modelo al cargarlo; si cambias su origen o escala debes volver a ubicarlas.

## Controles y rendimiento

Arrastra con ratón o un dedo para orbitar; usa la rueda o dos dedos para zoom. Los productos de la carta permiten seleccionar sin apuntar a las esferas. **Vista general** devuelve la cámara y cierra la tarjeta. **Escape** cierra la tarjeta. La cámara respeta límites de distancia y ángulo; la panorámica está desactivada. Ajusta esos límites en `fitCamera()` y `createViewer()` para modelos que necesiten otra navegación. El vuelo enfoca el punto desde la dirección de la vista general; en escaneos cerrados conviene ajustar la vista inicial para evitar paredes entre la cámara y los productos.

Se limita la resolución a dos veces la densidad de píxeles. No hay sombras en tiempo real ni bucle de render permanente: solo se dibuja durante cambios, inercia y vuelos. La barra muestra porcentaje cuando el servidor informa el tamaño; en caso contrario muestra progreso indeterminado y bytes descargados. Inter se carga desde Google Fonts y tiene una alternativa local del sistema. El resto de los recursos se sirve desde el proyecto.

## Compilar y publicar

```bash
npm run build
npm run preview
```

Sube `dist/` a un alojamiento estático, o configura Vercel/Netlify con comando `npm run build` y directorio de salida `dist`. Después de cambiar el GLB, la configuración o los productos, vuelve a compilar para actualizar `dist`.

Para reducir un GLB puedes usar la CLI de glTF Transform sin instalarla globalmente:

```bash
npx @gltf-transform/cli optimize public/local.glb public/local-opt.glb --compress draco --texture-compress webp
```

Después cambia `modelo` a `local-opt.glb`. No sobrescribas tu archivo original sin guardar una copia.

Las API de carga se basan en la documentación oficial: https://threejs.org/docs/pages/GLTFLoader.html y https://threejs.org/docs/pages/DRACOLoader.html.
