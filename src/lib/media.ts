// Procesamiento en el navegador antes de subir: así Storage guarda archivos chicos
// y las visitas descargan poco (clave para no salir del plan gratis).

export type Encoded = { blob: Blob; w: number; h: number; ext: "webp" | "jpg" };

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((res) => canvas.toBlob(res, type, quality));
}

async function encode(canvas: HTMLCanvasElement, quality: number): Promise<Omit<Encoded, "w" | "h">> {
  const webp = await canvasToBlob(canvas, "image/webp", quality);
  // Safari viejo no sabe generar WebP y devuelve PNG: en ese caso usamos JPG
  if (webp && webp.type === "image/webp") return { blob: webp, ext: "webp" };
  const jpg = await canvasToBlob(canvas, "image/jpeg", quality);
  if (!jpg) throw new Error("No se pudo procesar la imagen");
  return { blob: jpg, ext: "jpg" };
}

function drawScaled(source: CanvasImageSource, sw: number, sh: number, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const w = Math.round(sw * scale);
  const h = Math.round(sh * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no permite procesar imágenes");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, w, h);
  return { canvas, w, h };
}

async function loadImage(file: File): Promise<{ src: CanvasImageSource; w: number; h: number; done: () => void }> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { src: bmp, w: bmp.width, h: bmp.height, done: () => bmp.close() };
  } catch {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    try {
      await img.decode();
    } catch {
      URL.revokeObjectURL(url);
      throw new Error(`No se pudo leer "${file.name}". Probá con una foto JPG o PNG.`);
    }
    return { src: img, w: img.naturalWidth, h: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
  }
}

export async function processImage(file: File, fullSide: number, thumbSide: number) {
  const img = await loadImage(file);
  try {
    const f = drawScaled(img.src, img.w, img.h, fullSide);
    const full = { ...(await encode(f.canvas, 0.82)), w: f.w, h: f.h };
    const t = drawScaled(img.src, img.w, img.h, thumbSide);
    const thumb = { ...(await encode(t.canvas, 0.78)), w: t.w, h: t.h };
    return { full, thumb };
  } finally {
    img.done();
  }
}

export async function inspectVideo(file: File, posterSide: number) {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  try {
    await new Promise<void>((res, rej) => {
      video.onloadeddata = () => res();
      video.onerror = () => rej(new Error("No se pudo leer el video. Probá con un MP4."));
    });
    const duration = video.duration || 0;
    let poster: Encoded | null = null;
    try {
      video.currentTime = Math.min(1, duration / 3);
      await new Promise<void>((res) => {
        video.onseeked = () => res();
        setTimeout(res, 2500);
      });
      const p = drawScaled(video, video.videoWidth, video.videoHeight, posterSide);
      poster = { ...(await encode(p.canvas, 0.78)), w: p.w, h: p.h };
    } catch {
      poster = null; // sin portada el video igual funciona
    }
    return { duration, w: video.videoWidth, h: video.videoHeight, poster };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function formatMB(bytes: number) {
  return (bytes / 1024 / 1024).toLocaleString("es-AR", { maximumFractionDigits: 1 }) + " MB";
}
