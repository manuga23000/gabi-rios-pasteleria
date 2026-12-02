"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, formatPrice } from "@/lib/config";
import { cacheIsFresh, fetchPublicProducts, readCache } from "@/lib/public-products";
import type { Product } from "@/lib/types";
import { Heart, ImageIcon, Play } from "./icons";
import ProductModal from "./ProductModal";

const HASH = "#torta-";

export default function Catalog() {
  const [items, setItems] = useState<Product[] | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState("Todo");
  const [open, setOpen] = useState<Product | null>(null);
  const pushed = useRef(false);

  useEffect(() => {
    const cache = readCache();
    if (cache) setItems(cache.items);
    if (cacheIsFresh(cache)) return;
    fetchPublicProducts()
      .then(setItems)
      .catch(() => {
        if (!cache) setError(true);
      });
  }, []);

  // Abrir una torta desde un link compartido (#torta-ID) y cerrar con el botón "atrás"
  useEffect(() => {
    if (!items) return;
    const sync = () => {
      const h = window.location.hash;
      if (h.startsWith(HASH)) {
        const p = items.find((x) => x.id === h.slice(HASH.length));
        setOpen(p ?? null);
      } else {
        setOpen(null);
        pushed.current = false;
      }
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [items]);

  const show = useCallback((p: Product) => {
    history.pushState(null, "", HASH + p.id);
    pushed.current = true;
    setOpen(p);
  }, []);

  const close = useCallback(() => {
    if (pushed.current) history.back();
    else history.replaceState(null, "", window.location.pathname);
    setOpen(null);
  }, []);

  const categories = useMemo(() => {
    const used = new Set(items?.map((p) => p.category));
    return ["Todo", ...CATEGORIES.filter((c) => used.has(c)), ...[...used].filter((c) => !(CATEGORIES as readonly string[]).includes(c))];
  }, [items]);

  const featured = items?.filter((p) => p.featured && p.images.length) ?? [];
  const list = items?.filter((p) => filter === "Todo" || p.category === filter) ?? [];

  return (
    <>
      {featured.length > 0 && (
        <section className="section" id="destacadas">
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">Las favoritas</span>
                <h2>Destacadas</h2>
              </div>
            </div>
            <div className="featured-strip">
              {featured.map((p) => (
                <button key={p.id} className="featured-card" onClick={() => show(p)}>
                  <img src={p.images[0].thumb.url} alt={p.name} loading="lazy" decoding="async" width={p.images[0].thumb.w} height={p.images[0].thumb.h} />
                  <span className="cap">
                    <strong>{p.name}</strong>
                    <span>{formatPrice(p.price)}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section on-ivory" id="productos">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">Lo que hago</span>
              <h2>Productos</h2>
              <p>Tocá cualquier producto para ver más fotos, videos y consultarme por WhatsApp.</p>
            </div>
            {categories.length > 2 && (
              <div className="chips" role="group" aria-label="Filtrar por categoría">
                {categories.map((c) => (
                  <button key={c} className="chip" aria-pressed={filter === c} onClick={() => setFilter(c)}>
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          {items === null && !error && (
            <div className="grid" aria-busy="true" aria-label="Cargando productos">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="skeleton" />
              ))}
            </div>
          )}

          {(error || (items && items.length === 0)) && (
            <div className="empty">
              <span className="eyebrow">Muy pronto</span>
              <p>Estoy cargando mis productos. Mientras tanto, escribime por WhatsApp o mirá mi Instagram.</p>
            </div>
          )}

          {list.length > 0 && (
            <div className="grid">
              {list.map((p) => (
                <button key={p.id} className="card" onClick={() => show(p)}>
                  <div className="ph">
                    {p.images[0] && (
                      <img src={p.images[0].thumb.url} alt={p.name} loading="lazy" decoding="async" width={p.images[0].thumb.w} height={p.images[0].thumb.h} />
                    )}
                    <div className="badges">
                      {p.featured && (
                        <span className="badge">
                          <Heart /> Favorita
                        </span>
                      )}
                      {p.images.length > 1 && (
                        <span className="badge">
                          <ImageIcon /> {p.images.length}
                        </span>
                      )}
                      {p.video && (
                        <span className="badge">
                          <Play /> Video
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="cat">{p.category}</span>
                  <h3>{p.name}</h3>
                  <div className="row">
                    <span className="price">{formatPrice(p.price)}</span>
                    {p.portions && <span className="portions">{p.portions}</span>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {open && <ProductModal key={open.id} product={open} onClose={close} />}
    </>
  );
}
