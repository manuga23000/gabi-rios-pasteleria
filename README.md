# Gabi Rios Pastelería

Página de productos de **Gabi Rios Pastelería** (San Nicolás de los Arroyos) con un panel `/admin` para cargar, ocultar y borrar productos con hasta 5 fotos y 1 video cada uno.

- **Next.js 16 + TypeScript**, exportado como sitio estático (sin servidor).
- **Firebase**: Authentication (login de Gabi), Firestore (productos), Storage (fotos y videos), Hosting (la página).
- Pensado para **no salir de la capa gratuita** de Firebase (ver "Costos").

## Qué hace

**Página pública** (`/`)
- Portada con el logo, productos destacados, catálogo con filtro por categoría, cómo pedir, habilitación de Bromatología y contacto.
- Cada producto abre una ficha con galería de fotos, video y botón "Consultar por WhatsApp" con el mensaje ya escrito.
- Cada producto tiene un link propio para compartir (`/#torta-ID`).
- **Carrito "Mi pedido"**: se agregan productos con cantidad, se completa nombre, fecha, retiro/envío y comentarios, y "Enviar pedido por WhatsApp" abre el chat con Gabi con el pedido ya escrito y el total. Los productos sin precio van "a consultar". No hay pago online: el pedido se confirma por WhatsApp. El carrito queda guardado en el navegador del cliente.

**Panel** (`/admin`)
- Login con email y contraseña ("Olvidé mi contraseña" incluido).
- Publicados / Ocultos / Papelera.
- Nuevo producto: nombre, categoría, descripción, precio (vacío = "Consultar"), porciones, hasta 5 fotos (la primera es la portada, se pueden reordenar) y 1 video.
- Botones por producto: subir/bajar orden, destacar, ocultar/publicar, editar, mandar a la papelera.
- **Papelera**: lo que se manda ahí deja de verse y se borra solo a los 30 días (fotos y video incluidos). Se puede restaurar antes o borrar ya.
- Muestra el espacio usado contra los 5 GB gratis.

## Puesta en marcha (una sola vez)

Necesitás Node.js 20 o más nuevo y una cuenta de Google (ideal: una cuenta a nombre de Gabi, así el proyecto queda de ella).

### 1. Crear el proyecto en Firebase
1. Entrá a <https://console.firebase.google.com> → **Agregar proyecto** (Google Analytics no hace falta).
2. **Configuración del proyecto → Tus apps → Web (`</>`)**. Registrá la app y copiá los valores de `firebaseConfig`.
3. Copiá `.env.local.example` como `.env.local` y pegá esos valores.

### 2. Authentication
1. **Authentication → Método de acceso → Correo electrónico/contraseña** → Habilitar.
2. **Users → Agregar usuario**: el email y una contraseña para Gabi.
3. En **Settings → Acciones del usuario**, si aparece la opción de permitir que se creen cuentas nuevas (sign-up), desactivala. Así nadie más puede registrarse. Aunque alguien lo lograra, las reglas no le dejan tocar nada.

### 3. Firestore
**Firestore Database → Crear base de datos** → modo producción → ubicación `southamerica-east1` (São Paulo), la más cercana.

### 4. Storage (fotos y videos)
Hoy Firebase pide activar el **plan Blaze** para usar Storage. Blaze tiene la misma capa gratis: **si no se pasan los límites, no se cobra nada**, pero hay que cargar una tarjeta.
1. Pasá el proyecto a **Blaze**.
2. Andá a Google Cloud → **Facturación → Presupuestos y alertas** y creá un presupuesto de **US$ 1** con alertas por email. Así, si algo raro pasara, te enterás enseguida. (La alerta avisa, no corta el servicio.)
3. **Storage → Comenzar**. Elegí una ubicación de EE. UU. (`us-east1`, `us-central1` o `us-west1`), que son las que tienen la capa gratis "Always Free".

### 5. Dar permiso de admin (sin escribir ningún email en el código)
1. **Authentication → Usuarios**: copiá el **UID** de la cuenta que va a administrar.
2. **Firestore Database → Datos → Iniciar colección**: ID de colección `admins`.
3. **ID del documento**: pegá el UID. Agregá un campo `rol` (string) con el valor `admin` → **Guardar**.
4. **Firestore → Reglas**: pegá el contenido de `firestore.rules` → **Publicar**.
5. **Storage → Reglas**: pegá el contenido de `storage.rules` → **Publicar**. Si la consola pide permiso para que Storage lea Firestore, aceptalo (lo usa para saber quién es admin).

Para sumar otra persona más adelante, creá otro documento en `admins` con su UID.

### 6. Publicar (opción A: Firebase Hosting, gratis)
```bash
npm install
npx firebase login
cp .firebaserc.example .firebaserc   # y poné el ID de tu proyecto adentro
npm run deploy                       # sube la página + las reglas
```
Queda en `https://ID-DEL-PROYECTO.web.app` y el panel en `https://ID-DEL-PROYECTO.web.app/admin`.
Cambiá `NEXT_PUBLIC_SITE_URL` en `.env.local` por esa URL (o por el dominio propio) y volvé a correr `npm run deploy:web`.

### Opción B: publicar en Vercel
1. Subí el proyecto a GitHub.
2. En <https://vercel.com/new>, importá el repositorio. Detecta Next.js solo, no hay que tocar nada.
3. En **Settings → Environment Variables**, cargá las mismas variables de `.env.local`.
4. Deploy. Cada `git push` a `main` publica solo.
5. Las reglas de Firebase se siguen subiendo desde la compu con `npm run deploy:rules`.

> El plan gratis de Vercel (Hobby) es para uso personal y no comercial. Para un emprendimiento que vende, Vercel pide el plan Pro (pago). Firebase Hosting (opción A) es gratis y no tiene esa restricción.

**Dominio propio (opcional):** Hosting → Agregar dominio personalizado. El `.com.ar` se compra en NIC Argentina y lo paga la dueña.

## Desarrollo local

```bash
npm run dev          # http://localhost:3000 (usa el proyecto real de .env.local)
```

Para probar sin tocar los datos reales, con los emuladores de Firebase:
```bash
cp .env.emulators .env.local
npx firebase emulators:start --project demo-gabi --only auth,firestore,storage
# en otra terminal:
npm run dev
```
Creá una usuaria de prueba en el emulador y después, en Firestore del emulador, un documento `admins/{UID}` para darle permiso.

## Costos: por qué queda en $0

| Qué | Cómo se cuida |
|---|---|
| **Fotos** | Se achican en el celular antes de subir: 1600 px en WebP (~150-400 KB) + miniatura de 640 px. El catálogo carga solo miniaturas, con carga diferida. |
| **Videos** | Máximo 90 s y 50 MB. En la página tienen `preload="none"`: no se descarga nada hasta que alguien aprieta play. Se genera una portada liviana. |
| **Lecturas de Firestore** | La página pública usa Firestore *lite* (más liviano) y guarda el catálogo 5 minutos en el navegador, así las recargas no gastan lecturas. |
| **Caché** | Fotos y videos tienen caché de 1 año (cada archivo tiene nombre único). |
| **Abuso** | Las reglas solo dejan escribir a la cuenta de Gabi, con topes de 3 MB por foto y 50 MB por video. |
| **Papelera** | Al abrir el panel se borra lo vencido. No usa Cloud Functions, así que no suma costo. |

Los límites gratuitos cambian cada tanto. Revisalos en <https://firebase.google.com/pricing>.

## Estructura

```
src/app/page.tsx                 Página pública
src/app/admin/                   Panel (/admin)
src/components/Catalog.tsx       Catálogo, destacados y links por producto
src/components/ProductModal.tsx  Ficha con galería y video
src/components/admin/            Login, Dashboard y formulario de producto
src/lib/config.ts                Datos de contacto, categorías y límites ← editar acá
src/lib/media.ts                 Compresión de fotos y portada de video
src/lib/admin-api.ts             Altas, bajas, papelera y subidas
firestore.rules / storage.rules  Seguridad
```

Para cambiar el WhatsApp, el Instagram, las categorías o los límites, editá `src/lib/config.ts`.
