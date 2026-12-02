import { collection, getDocs, query, where } from "firebase/firestore/lite";
import { db, isFirebaseConfigured } from "./firebase";
import { sortProducts, type Product, type ProductData } from "./types";

const CACHE_KEY = "gr-products-v1";
const CACHE_MS = 5 * 60 * 1000; // 5 minutos: ahorra lecturas si la persona recarga

type Cache = { at: number; items: Product[] };

export function readCache(): Cache | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Cache) : null;
  } catch {
    return null;
  }
}

export function cacheIsFresh(c: Cache | null) {
  return !!c && Date.now() - c.at < CACHE_MS;
}

export async function fetchPublicProducts(): Promise<Product[]> {
  if (!isFirebaseConfigured) return [];
  const snap = await getDocs(
    query(collection(db(), "products"), where("visible", "==", true), where("deleted", "==", false)),
  );
  const items = sortProducts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as ProductData) })));
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), items } satisfies Cache));
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
  return items;
}
