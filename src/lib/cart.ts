import { formatPrice, waLink } from "./config";
import type { Product } from "./types";

export type CartItem = { id: string; name: string; price: number | null; qty: number };
export type OrderInfo = { name: string; date: string; delivery: "retiro" | "envio"; notes: string };

const KEY = "gr-cart-v1";

export function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    const items = raw ? (JSON.parse(raw) as CartItem[]) : [];
    return Array.isArray(items) ? items.filter((i) => i && i.id && i.qty > 0) : [];
  } catch {
    return [];
  }
}

export function saveCart(items: CartItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* sin almacenamiento: el carrito vive mientras la página esté abierta */
  }
}

/** Actualiza nombres y precios con el catálogo actual y saca lo que ya no está publicado */
export function syncCart(items: CartItem[], products: Product[]) {
  const byId = new Map(products.map((p) => [p.id, p]));
  return items.flatMap((i) => {
    const p = byId.get(i.id);
    return p ? [{ ...i, name: p.name, price: p.price }] : [];
  });
}

export function cartTotals(items: CartItem[]) {
  const total = items.reduce((t, i) => t + (i.price ?? 0) * i.qty, 0);
  const count = items.reduce((t, i) => t + i.qty, 0);
  const toQuote = items.some((i) => i.price == null);
  return { total, count, toQuote };
}

function formatDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso + "T12:00:00");
  const day = d.toLocaleDateString("es-AR", { weekday: "long" });
  return `${day.charAt(0).toUpperCase() + day.slice(1)} ${d.getDate()}/${d.getMonth() + 1}`;
}

export function orderMessage(items: CartItem[], info: OrderInfo) {
  const { total, toQuote } = cartTotals(items);
  const lines = items.map((i) => `• ${i.qty} × ${i.name} — ${i.price == null ? "a consultar" : formatPrice(i.price * i.qty)}`);
  const out = [`¡Hola Gabi! Quiero hacer este pedido desde la página:`, "", ...lines, ""];
  if (total > 0) out.push(`*Total: ${formatPrice(total)}*${toQuote ? " (+ productos a consultar)" : ""}`);
  else out.push("*Total: a consultar*");
  out.push("");
  if (info.name.trim()) out.push(`Nombre: ${info.name.trim()}`);
  if (info.date) out.push(`Para el: ${formatDate(info.date)}`);
  out.push(`Entrega: ${info.delivery === "envio" ? "Envío a domicilio" : "Retiro"}`);
  if (info.notes.trim()) out.push(`Comentarios: ${info.notes.trim()}`);
  return out.join("\n");
}

export function orderLink(items: CartItem[], info: OrderInfo) {
  return waLink(orderMessage(items, info));
}

