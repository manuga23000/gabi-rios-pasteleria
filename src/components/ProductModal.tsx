"use client";

import { useEffect, useRef, useState } from "react";
import { SITE, formatPrice, waLink } from "@/lib/config";
import type { Product } from "@/lib/types";
import { Bag, Chat, Close, Play } from "./icons";

export default function ProductModal({
  product,
  inCart,
  onAdd,
  onOpenCart,
  onClose,
}: {
  product: Product;
  inCart: number;
  onAdd: (qty: number) => void;
  onOpenCart: () => void;
  onClose: () => void;
}) {
  const [qty, setQty] = useState(1);
  const slidesRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(0);
  const [shareMsg, setShareMsg] = useState("");

  const total = product.images.length + (product.video ? 1 : 0);
  const link = `${SITE.url}/#torta-${product.id}`;

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function goTo(i: number) {
    const el = slidesRef.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }
  function go(d: number) {
    const el = slidesRef.current;
    if (!el) return;
    const cur = Math.round(el.scrollLeft / el.clientWidth);
    goTo(Math.max(0, Math.min(total - 1, cur + d)));
  }
  function onScroll() {
    const el = slidesRef.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  }

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setShareMsg("¡Link copiado!");
    } catch {
      setShareMsg(link);
    }
  }

  const message = `¡Hola Gabi! Vi "${product.name}" en tu página y te quería consultar. ${link}`;

  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet on-ivory" role="dialog" aria-modal="true" aria-labelledby="pm-title">
        <button ref={closeRef} className="close" onClick={onClose} aria-label="Cerrar">
          <Close />
        </button>

        <div className="gallery">
          <div className="slides" ref={slidesRef} onScroll={onScroll}>
            {product.images.map((img, i) => (
              <div className="slide" key={img.full.path}>
                <img
                  src={img.full.url}
                  srcSet={`${img.thumb.url} ${img.thumb.w ?? 640}w, ${img.full.url} ${img.full.w ?? 1600}w`}
                  sizes="(max-width: 800px) 100vw, 560px"
                  width={img.full.w}
                  height={img.full.h}
                  alt={`${product.name}, foto ${i + 1}`}
                  loading={i === 0 ? "eager" : "lazy"}
                  decoding="async"
                />
              </div>
            ))}
            {product.video && (
              <div className="slide">
                {/* preload="none": el video solo se descarga si la persona aprieta play */}
                <video
                  src={product.video.url}
                  poster={product.video.poster?.url}
                  controls
                  playsInline
                  preload="none"
                />
              </div>
            )}
          </div>
          {total > 1 && (
            <div className="thumbs" role="tablist" aria-label="Fotos">
              {product.images.map((img, i) => (
                <button key={img.thumb.path} aria-current={index === i} onClick={() => goTo(i)} aria-label={`Ver foto ${i + 1}`}>
                  <img src={img.thumb.url} alt="" loading="lazy" />
                </button>
              ))}
              {product.video && (
                <button aria-current={index === product.images.length} onClick={() => goTo(product.images.length)} aria-label="Ver video">
                  {product.video.poster && <img src={product.video.poster.url} alt="" loading="lazy" />}
                  <span className="play">
                    <Play />
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="info">
          <span className="kicker muted">
            {product.category}
          </span>
          <h2 id="pm-title">{product.name}</h2>
          {product.description && <p className="desc">{product.description}</p>}
          <dl>
            <dt>Precio</dt>
            <dd className="price">{formatPrice(product.price)}</dd>
            {product.portions && (
              <>
                <dt>Tamaño</dt>
                <dd>{product.portions}</dd>
              </>
            )}
          </dl>
          <div className="buy">
            <div className="qty" aria-label="Cantidad">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Menos">
                −
              </button>
              <span>{qty}</span>
              <button onClick={() => setQty((q) => Math.min(99, q + 1))} aria-label="Más">
                +
              </button>
            </div>
            <button className="btn grow" onClick={() => onAdd(qty)}>
              <Bag /> Agregar al pedido
            </button>
          </div>
          {inCart > 0 && (
            <button className="in-cart" onClick={onOpenCart}>
              Tenés {inCart} en tu pedido · Ver pedido
            </button>
          )}
          <a className="btn outline" href={waLink(message)} target="_blank" rel="noopener noreferrer">
            <Chat /> Consultar por WhatsApp
          </a>
          <button className="share" onClick={share} style={{ marginTop: 0 }}>
            {shareMsg || "Compartir esta torta"}
          </button>
        </div>
      </div>
    </div>
  );
}
