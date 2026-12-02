"use client";

import { useMemo, useRef, useState } from "react";
import { CATEGORIES, LIMITS } from "@/lib/config";
import { deleteFiles, newProductId, randomName, saveProduct, uploadFile } from "@/lib/admin-api";
import { formatMB, inspectVideo, processImage } from "@/lib/media";
import { productFiles, type Product, type ProductData, type ProductImage, type ProductVideo } from "@/lib/types";
import { Close, ImageIcon, Left, Right, Trash, Video } from "../icons";

type Uploading = { key: string; preview: string; progress: number; label: string };

export default function ProductForm({ product, onDone }: { product?: Product; onDone: (msg?: string) => void }) {
  const isNew = !product;
  const id = useMemo(() => product?.id ?? newProductId(), [product]);

  const [name, setName] = useState(product?.name ?? "");
  const [category, setCategory] = useState(product?.category ?? CATEGORIES[0]);
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product?.price != null ? String(product.price) : "");
  const [portions, setPortions] = useState(product?.portions ?? "");
  const [visible, setVisible] = useState(product?.visible ?? true);
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [images, setImages] = useState<ProductImage[]>(product?.images ?? []);
  const [video, setVideo] = useState<ProductVideo | null>(product?.video ?? null);

  const [uploading, setUploading] = useState<Uploading[]>([]);
  const [videoProgress, setVideoProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Archivos subidos en esta edición (se borran si cancela) y archivos quitados (se borran al guardar)
  const sessionPaths = useRef<string[]>([]);
  const removedPaths = useRef<string[]>([]);
  const imgInput = useRef<HTMLInputElement>(null);
  const vidInput = useRef<HTMLInputElement>(null);

  const slotsLeft = LIMITS.images - images.length - uploading.length;
  const busy = uploading.length > 0 || videoProgress !== null || saving;

  async function addImages(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const list = Array.from(files).slice(0, Math.max(0, slotsLeft));
    if (files.length > list.length) setError(`Máximo ${LIMITS.images} fotos por producto.`);

    for (const file of list) {
      const key = randomName();
      const preview = URL.createObjectURL(file);
      setUploading((u) => [...u, { key, preview, progress: 0, label: "Preparando…" }]);
      const setU = (patch: Partial<Uploading>) => setUploading((u) => u.map((x) => (x.key === key ? { ...x, ...patch } : x)));
      try {
        const { full, thumb } = await processImage(file, LIMITS.imageMaxSide, LIMITS.thumbMaxSide);
        setU({ label: "Subiendo…" });
        const base = `products/${id}/${key}`;
        const thumbFile = await uploadFile(`${base}-thumb.${thumb.ext}`, thumb.blob);
        sessionPaths.current.push(thumbFile.path);
        const fullFile = await uploadFile(`${base}-full.${full.ext}`, full.blob, (f) => setU({ progress: f }));
        sessionPaths.current.push(fullFile.path);
        setImages((imgs) => [
          ...imgs,
          { full: { ...fullFile, w: full.w, h: full.h }, thumb: { ...thumbFile, w: thumb.w, h: thumb.h } },
        ]);
      } catch (e) {
        console.error(e);
        setError(e instanceof Error && e.message.startsWith("No se") ? e.message : `No se pudo subir "${file.name}". Probá de nuevo.`);
      } finally {
        URL.revokeObjectURL(preview);
        setUploading((u) => u.filter((x) => x.key !== key));
      }
    }
  }

  function removeImage(i: number) {
    const img = images[i];
    removedPaths.current.push(img.full.path, img.thumb.path);
    setImages((imgs) => imgs.filter((_, j) => j !== i));
  }

  function moveImage(i: number, d: number) {
    setImages((imgs) => {
      const next = [...imgs];
      const j = i + d;
      if (j < 0 || j >= next.length) return imgs;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function addVideo(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setError("");
    if (file.size > LIMITS.videoMaxMB * 1024 * 1024) {
      setError(
        `El video pesa ${formatMB(file.size)}. El máximo es ${LIMITS.videoMaxMB} MB: recortalo o grabalo en 720p desde la cámara del celular.`,
      );
      return;
    }
    setVideoProgress(0);
    try {
      const info = await inspectVideo(file, LIMITS.posterMaxSide);
      if (info.duration > LIMITS.videoMaxSeconds + 1) {
        setError(`El video dura ${Math.round(info.duration)} segundos. El máximo es ${LIMITS.videoMaxSeconds}: recortalo un poco.`);
        return;
      }
      const key = randomName();
      const base = `products/${id}/${key}`;
      let poster = null;
      if (info.poster) {
        const pf = await uploadFile(`${base}-poster.${info.poster.ext}`, info.poster.blob);
        sessionPaths.current.push(pf.path);
        poster = { ...pf, w: info.poster.w, h: info.poster.h };
      }
      const ext = file.type.includes("quicktime") ? "mov" : file.type.includes("webm") ? "webm" : "mp4";
      const typed = file.type ? file : new Blob([file], { type: "video/mp4" });
      const vf = await uploadFile(`${base}-video.${ext}`, typed, (f) => setVideoProgress(f));
      sessionPaths.current.push(vf.path);
      if (video) removeVideo();
      setVideo({ ...vf, w: info.w, h: info.h, poster, duration: Math.round(info.duration) });
    } catch (e) {
      console.error(e);
      setError(e instanceof Error && e.message.startsWith("No se") ? e.message : "No se pudo subir el video. Probá de nuevo.");
    } finally {
      setVideoProgress(null);
    }
  }

  function removeVideo() {
    if (video) removedPaths.current.push(video.path, ...(video.poster ? [video.poster.path] : []));
    setVideo(null);
  }

  async function cancel() {
    if (busy && !saving) return;
    // Borrar lo que se subió en esta edición y no se guardó
    const keep = new Set(product ? productFiles(product).map((f) => f.path) : []);
    deleteFiles(sessionPaths.current.filter((p) => !keep.has(p)));
    onDone();
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Poné un nombre al producto.");
    if (images.length === 0) return setError("Subí al menos una foto.");
    const priceNum = price.trim() ? Number(price.replace(/\D/g, "")) : null;

    setSaving(true);
    const now = Date.now();
    const data: ProductData = {
      name: name.trim(),
      category,
      description: description.trim(),
      price: priceNum,
      portions: portions.trim(),
      images,
      video,
      visible,
      featured,
      deleted: product?.deleted ?? false,
      deletedAt: product?.deletedAt ?? null,
      order: product?.order ?? now,
      createdAt: product?.createdAt ?? now,
      updatedAt: now,
    };
    try {
      await saveProduct(id, data);
      const inUse = new Set(productFiles(data).map((f) => f.path));
      await deleteFiles(removedPaths.current.filter((p) => !inUse.has(p)));
      onDone(isNew ? "Producto creado" : "Cambios guardados");
    } catch (err) {
      console.error(err);
      setError("No se pudo guardar. Revisá tu conexión y probá de nuevo.");
      setSaving(false);
    }
  }

  return (
    <div className="adm">
      <header className="adm-top">
        <div className="adm-wrap adm-top-row">
          <button className="adm-icon-btn" onClick={cancel} disabled={busy && !saving}>
            <Close />
            <span>Cancelar</span>
          </button>
          <strong>{isNew ? "Nuevo producto" : "Editar producto"}</strong>
          <span style={{ width: 40 }} />
        </div>
      </header>

      <form className="adm-wrap adm-main adm-form" onSubmit={save}>
        <fieldset>
          <legend>
            <ImageIcon /> Fotos <small>({images.length}/{LIMITS.images}) · la primera es la portada</small>
          </legend>
          <div className="adm-media-grid">
            {images.map((img, i) => (
              <div key={img.full.path} className="adm-media">
                <img src={img.thumb.url} alt={`Foto ${i + 1}`} />
                {i === 0 && <span className="adm-cover">Portada</span>}
                <div className="adm-media-actions">
                  <button type="button" onClick={() => moveImage(i, -1)} disabled={i === 0} aria-label="Mover a la izquierda">
                    <Left />
                  </button>
                  <button type="button" onClick={() => removeImage(i)} aria-label="Quitar foto">
                    <Trash />
                  </button>
                  <button type="button" onClick={() => moveImage(i, 1)} disabled={i === images.length - 1} aria-label="Mover a la derecha">
                    <Right />
                  </button>
                </div>
              </div>
            ))}
            {uploading.map((u) => (
              <div key={u.key} className="adm-media is-loading">
                <img src={u.preview} alt="" />
                <div className="adm-progress">
                  <span>{u.progress ? `${Math.round(u.progress * 100)}%` : u.label}</span>
                  <i style={{ width: `${u.progress * 100}%` }} />
                </div>
              </div>
            ))}
            {slotsLeft > 0 && (
              <button type="button" className="adm-add" onClick={() => imgInput.current?.click()}>
                <ImageIcon />
                Agregar fotos
              </button>
            )}
          </div>
          <input
            ref={imgInput}
            id="images"
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              addImages(e.target.files);
              e.target.value = "";
            }}
          />
          <p className="adm-help">Las fotos se achican solas antes de subir, así la página carga rápido y no se gasta espacio.</p>
        </fieldset>

        <fieldset>
          <legend>
            <Video /> Video <small>(opcional · hasta {LIMITS.videoMaxSeconds} s y {LIMITS.videoMaxMB} MB)</small>
          </legend>
          {video ? (
            <div className="adm-video">
              <video src={video.url} poster={video.poster?.url} controls playsInline preload="none" />
              <div>
                <small>
                  {video.duration} s · {formatMB(video.size)}
                </small>
                <button type="button" className="adm-btn sm danger" onClick={removeVideo}>
                  <Trash /> Quitar video
                </button>
              </div>
            </div>
          ) : videoProgress !== null ? (
            <div className="adm-progress big">
              <span>Subiendo video… {Math.round(videoProgress * 100)}%</span>
              <i style={{ width: `${videoProgress * 100}%` }} />
            </div>
          ) : (
            <button type="button" className="adm-add wide" onClick={() => vidInput.current?.click()}>
              <Video /> Agregar video
            </button>
          )}
          <input
            ref={vidInput}
            id="video"
            type="file"
            accept="video/mp4,video/quicktime,video/webm"
            hidden
            onChange={(e) => {
              addVideo(e.target.files);
              e.target.value = "";
            }}
          />
        </fieldset>

        <fieldset>
          <legend>Datos</legend>
          <label htmlFor="name">
            Nombre
            <input id="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Chocotorta clásica" />
          </label>
          <label htmlFor="category">
            Categoría
            <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
              {!(CATEGORIES as readonly string[]).includes(category) && <option>{category}</option>}
            </select>
          </label>
          <label htmlFor="description">
            Descripción
            <textarea
              id="description"
              rows={4}
              maxLength={1500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Sabores, rellenos, decoración…"
            />
          </label>
          <div className="adm-two">
            <label htmlFor="price">
              Precio
              <input
                id="price"
                inputMode="numeric"
                value={price ? Number(price.replace(/\D/g, "") || 0).toLocaleString("es-AR") : ""}
                onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
                placeholder="Vacío = Consultar"
              />
            </label>
            <label htmlFor="portions">
              Tamaño / porciones
              <input id="portions" maxLength={60} value={portions} onChange={(e) => setPortions(e.target.value)} placeholder="Ej: 12 porciones" />
            </label>
          </div>
        </fieldset>

        <fieldset className="adm-switches">
          <label className="adm-switch" htmlFor="visible">
            <input id="visible" type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
            <span>
              <strong>Publicado</strong>
              <small>Si lo apagás, queda guardado pero oculto en la página.</small>
            </span>
          </label>
          <label className="adm-switch" htmlFor="featured">
            <input id="featured" type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
            <span>
              <strong>Destacado</strong>
              <small>Aparece arriba de todo, en “Destacadas”.</small>
            </span>
          </label>
        </fieldset>

        {error && <p className="adm-error">{error}</p>}

        <div className="adm-savebar">
          <button type="button" className="adm-btn" onClick={cancel} disabled={busy && !saving}>
            Cancelar
          </button>
          <button className="adm-btn primary" disabled={busy}>
            {saving ? "Guardando…" : uploading.length || videoProgress !== null ? "Esperá que termine de subir…" : "Guardar"}
          </button>
        </div>
      </form>
    </div>
  );
}
