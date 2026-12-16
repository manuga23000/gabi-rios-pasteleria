"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, formatPrice } from "@/lib/config";
import {
  cartTotals,
  loadCart,
  saveCart,
  syncCart,
  type CartItem,
} from "@/lib/cart";
import {
  cacheIsFresh,
  fetchPublicProducts,
  readCache,
} from "@/lib/public-products";
import type { Product } from "@/lib/types";
import CartDrawer from "./CartDrawer";
import { Bag, Grid1, Grid2, Heart, ImageIcon, Play, Plus } from "./icons";
import ProductModal from "./ProductModal";

const HASH = "#torta-";
const VIEW_KEY = "gr-view-v1";

export default function Catalog() {
  const [items, setItems] = useState<Product[] | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState("Todo");
  const [open, setOpen] = useState<Product | null>(null);
  const pushed = useRef(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | undefined>(undefined);
  // Vista del catálogo en celulares: 2 por fila (por defecto) o 1 grande
  const [cols, setCols] = useState<1 | 2>(2);
  useEffect(() => {
    try {
      if (localStorage.getItem(VIEW_KEY) === "1") setCols(1);
    } catch {}
  }, []);
  const changeCols = (c: 1 | 2) => {
    setCols(c);
    try {
      localStorage.setItem(VIEW_KEY, String(c));
    } catch {}
  };

  // Carrito: se guarda en este navegador y se actualiza con los precios publicados
  useEffect(() => setCart(loadCart()), []);
  useEffect(() => {
    if (items) setCart((c) => syncCart(c, items));
  }, [items]);
  useEffect(() => saveCart(cart), [cart]);

  const addToCart = useCallback((p: Product, qty = 1) => {
    setCart((c) => {
      const found = c.find((i) => i.id === p.id);
      if (found)
        return c.map((i) =>
          i.id === p.id ? { ...i, qty: Math.min(99, i.qty + qty) } : i,
        );
      return [...c, { id: p.id, name: p.name, price: p.price, qty }];
    });
    setToast(`${p.name} agregado al pedido`);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2200);
  }, []);
  const setQty = useCallback((id: string, qty: number) => {
    setCart((c) =>
      qty <= 0
        ? c.filter((i) => i.id !== id)
        : c.map((i) => (i.id === id ? { ...i, qty: Math.min(99, qty) } : i)),
    );
  }, []);
  const removeItem = useCallback(
    (id: string) => setCart((c) => c.filter((i) => i.id !== id)),
    [],
  );
  const clearCart = useCallback(() => setCart([]), []);
  const closeCart = useCallback(() => setCartOpen(false), []);
  const { count, total } = cartTotals(cart);
  const qtyOf = (id: string) => cart.find((i) => i.id === id)?.qty ?? 0;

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
    return [
      "Todo",
      ...CATEGORIES.filter((c) => used.has(c)),
      ...[...used].filter(
        (c) => !(CATEGORIES as readonly string[]).includes(c),
      ),
    ];
  }, [items]);

  const featured = items?.filter((p) => p.featured && p.images.length) ?? [];
  const list =
    items?.filter((p) => filter === "Todo" || p.category === filter) ?? [];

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
                <button
                  key={p.id}
                  className="featured-card"
                  onClick={() => show(p)}
                >
                  <img
                    src={p.images[0].thumb.url}
                    alt={p.name}
                    loading="lazy"
                    decoding="async"
                    width={p.images[0].thumb.w}
                    height={p.images[0].thumb.h}
                  />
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
              <p>
                Tocá cualquier producto para ver más fotos, videos y consultarme
                por WhatsApp.
              </p>
            </div>
            {categories.length > 2 && (
              <div
                className="chips"
                role="group"
                aria-label="Filtrar por categoría"
              >
                {categories.map((c) => (
                  <button
                    key={c}
                    className="chip"
                    aria-pressed={filter === c}
                    onClick={() => setFilter(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          {items === null && !error && (
            <div
              className="grid"
              aria-busy="true"
              aria-label="Cargando productos"
            >
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="skeleton" />
              ))}
            </div>
          )}

          {(error || (items && items.length === 0)) && (
            <div className="empty">
              <span className="eyebrow">Muy pronto</span>
              <p>
                Estoy cargando mis productos. Mientras tanto, escribime por
                WhatsApp o mirá mi Instagram.
              </p>
            </div>
          )}

          {list.length > 0 && (
            <div
              className="view-toggle"
              role="group"
              aria-label="Vista de productos"
            >
              <button
                aria-pressed={cols === 2}
                onClick={() => changeCols(2)}
                aria-label="Ver de a dos"
              >
                <Grid2 />
              </button>
              <button
                aria-pressed={cols === 1}
                onClick={() => changeCols(1)}
                aria-label="Ver de a uno"
              >
                <Grid1 />
              </button>
            </div>
          )}

          {list.length > 0 && (
            <div className={cols === 1 ? "grid one" : "grid"}>
              {list.map((p) => (
                <article key={p.id} className="card">
                  <button
                    className="card-open"
                    onClick={() => show(p)}
                    aria-label={`Ver ${p.name}`}
                  >
                    <div className="ph">
                      {p.images[0] && (
                        <img
                          src={p.images[0].thumb.url}
                          alt={p.name}
                          loading="lazy"
                          decoding="async"
                          width={p.images[0].thumb.w}
                          height={p.images[0].thumb.h}
                        />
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
                  </button>
                  <div className="row">
                    <span>
                      <span className="price">{formatPrice(p.price)}</span>
                      {p.portions && (
                        <span className="portions">
                          <span className="sep"> · </span>
                          {p.portions}
                        </span>
                      )}
                    </span>
                    <button
                      className={`add-btn ${qtyOf(p.id) ? "in" : ""}`}
                      onClick={() => addToCart(p)}
                      aria-label={`Agregar ${p.name} al pedido`}
                    >
                      <Plus />
                      {qtyOf(p.id) ? <span>{qtyOf(p.id)}</span> : null}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {open && (
        <ProductModal
          key={open.id}
          product={open}
          inCart={qtyOf(open.id)}
          onAdd={(qty) => addToCart(open, qty)}
          onOpenCart={() => {
            close();
            setCartOpen(true);
          }}
          onClose={close}
        />
      )}

      {count > 0 && !cartOpen && !open && (
        <button className="cart-bar" onClick={() => setCartOpen(true)}>
          <Bag />
          <span>Mi pedido</span>
          <span className="cart-count">{count}</span>
          {total > 0 && <span className="price">{formatPrice(total)}</span>}
        </button>
      )}
      {cartOpen && (
        <CartDrawer
          items={cart}
          onQty={setQty}
          onRemove={removeItem}
          onClear={clearCart}
          onClose={closeCart}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
