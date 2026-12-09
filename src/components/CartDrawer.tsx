"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatPrice } from "@/lib/config";
import { cartTotals, orderLink, type CartItem, type OrderInfo } from "@/lib/cart";
import { Chat, Close, Trash } from "./icons";

const INFO_KEY = "gr-order-info-v1";

function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export default function CartDrawer({
  items,
  onQty,
  onRemove,
  onClear,
  onClose,
}: {
  items: CartItem[];
  onQty: (id: string, qty: number) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const [info, setInfo] = useState<OrderInfo>({ name: "", date: "", delivery: "retiro", notes: "" });
  const [sent, setSent] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const { total, count, toQuote } = cartTotals(items);
  const link = useMemo(() => orderLink(items, info), [items, info]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(INFO_KEY);
      if (raw) setInfo((i) => ({ ...i, ...JSON.parse(raw), date: "" }));
    } catch {
      /* nada */
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  function update<K extends keyof OrderInfo>(key: K, value: OrderInfo[K]) {
    setInfo((i) => {
      const next = { ...i, [key]: value };
      try {
        localStorage.setItem(INFO_KEY, JSON.stringify({ name: next.name, delivery: next.delivery }));
      } catch {
        /* nada */
      }
      return next;
    });
  }

  return (
    <div className="drawer" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer-panel on-ivory" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div className="drawer-head">
          <h2 id="cart-title">Mi pedido</h2>
          <button ref={closeRef} className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <Close />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="drawer-empty">
            <span className="eyebrow">Todavía vacío</span>
            <p>Tocá “Agregar al pedido” en los productos que quieras y armá tu pedido acá.</p>
            <button className="btn" onClick={onClose}>
              Ver productos
            </button>
          </div>
        ) : (
          <>
            <ul className="cart-list">
              {items.map((i) => (
                <li key={i.id}>
                  <div className="cart-name">
                    <strong>{i.name}</strong>
                    <span className="muted">{i.price == null ? "Precio a consultar" : `${formatPrice(i.price)} c/u`}</span>
                  </div>
                  <div className="qty" aria-label={`Cantidad de ${i.name}`}>
                    <button onClick={() => onQty(i.id, i.qty - 1)} aria-label="Quitar uno">
                      −
                    </button>
                    <span>{i.qty}</span>
                    <button onClick={() => onQty(i.id, i.qty + 1)} aria-label="Sumar uno">
                      +
                    </button>
                  </div>
                  <span className="cart-sub price">{i.price == null ? "—" : formatPrice(i.price * i.qty)}</span>
                  <button className="icon-btn sm" onClick={() => onRemove(i.id)} aria-label={`Quitar ${i.name}`}>
                    <Trash />
                  </button>
                </li>
              ))}
            </ul>

            <div className="cart-total">
              <span>Total</span>
              <strong className="price">{total > 0 ? formatPrice(total) : "A consultar"}</strong>
            </div>
            {toQuote && total > 0 && <p className="cart-note muted">+ los productos a consultar, que Gabi te cotiza por WhatsApp.</p>}

            <div className="cart-form">
              <label htmlFor="o-name">
                Tu nombre
                <input id="o-name" value={info.name} onChange={(e) => update("name", e.target.value)} placeholder="Ej: Sofía" autoComplete="given-name" />
              </label>
              <label htmlFor="o-date">
                ¿Para qué día?
                <input id="o-date" type="date" min={todayISO()} value={info.date} onChange={(e) => update("date", e.target.value)} />
              </label>
              <fieldset className="seg">
                <legend>Entrega</legend>
                <label>
                  <input type="radio" name="delivery" checked={info.delivery === "retiro"} onChange={() => update("delivery", "retiro")} />
                  <span>Retiro</span>
                </label>
                <label>
                  <input type="radio" name="delivery" checked={info.delivery === "envio"} onChange={() => update("delivery", "envio")} />
                  <span>Envío a domicilio</span>
                </label>
              </fieldset>
              <label htmlFor="o-notes">
                Comentarios
                <textarea
                  id="o-notes"
                  rows={3}
                  value={info.notes}
                  onChange={(e) => update("notes", e.target.value)}
                  placeholder="Sabor, temática, nombre en la torta, dirección de envío…"
                />
              </label>
            </div>

            <div className="drawer-foot">
              {sent ? (
                <div className="sent">
                  <p>
                    <strong>¿Se abrió WhatsApp?</strong> Enviá el mensaje y Gabi te confirma el pedido y la seña.
                  </p>
                  <div className="sent-actions">
                    <a className="btn outline" href={link} target="_blank" rel="noopener noreferrer">
                      Abrir de nuevo
                    </a>
                    <button
                      className="btn"
                      onClick={() => {
                        onClear();
                        onClose();
                      }}
                    >
                      Listo, vaciar pedido
                    </button>
                  </div>
                </div>
              ) : (
                <a className="btn block" href={link} target="_blank" rel="noopener noreferrer" onClick={() => setSent(true)}>
                  <Chat /> Enviar pedido por WhatsApp
                </a>
              )}
              <p className="muted small">
                {count} {count === 1 ? "producto" : "productos"} · El pedido se confirma con Gabi por WhatsApp. No se cobra nada en la página.
              </p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
