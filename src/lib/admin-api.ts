import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore/lite";
import {
  deleteObject,
  getDownloadURL,
  connectStorageEmulator,
  getStorage,
  ref as storageRef,
  uploadBytesResumable,
  type FirebaseStorage,
} from "firebase/storage";
import { LIMITS } from "./config";
import { app, db, useEmulators } from "./firebase";
import { productFiles, sortProducts, type Product, type ProductData, type StoredFile } from "./types";

// Se crean recién cuando se usan (solo en el navegador, dentro del panel)
let _auth: Auth | null = null;
let _storage: FirebaseStorage | null = null;
export const adminAuth = () => {
  if (!_auth) {
    _auth = getAuth(app);
    if (useEmulators) connectAuthEmulator(_auth, "http://127.0.0.1:9099", { disableWarnings: true });
  }
  return _auth;
};
const storage = () => {
  if (!_storage) {
    _storage = getStorage(app);
    if (useEmulators) connectStorageEmulator(_storage, "127.0.0.1", 9199);
  }
  return _storage;
};
const ref = (path: string) => storageRef(storage(), path);

const col = () => collection(db(), "products");

/** ¿Esta cuenta figura en /admins? (lo controlan las reglas, no un email en el código) */
export async function isAdminUser(uid: string) {
  try {
    return (await getDoc(doc(db(), "admins", uid))).exists();
  } catch {
    return false;
  }
}

export function newProductId() {
  return doc(col()).id;
}

export async function listAllProducts(): Promise<Product[]> {
  const snap = await getDocs(col());
  return sortProducts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as ProductData) })));
}

export async function saveProduct(id: string, data: ProductData) {
  await setDoc(doc(db(), "products", id), data);
}

export async function patchProduct(id: string, data: Partial<ProductData>) {
  await updateDoc(doc(db(), "products", id), { ...data, updatedAt: Date.now() });
}

export async function moveToTrash(id: string) {
  await patchProduct(id, { deleted: true, deletedAt: Date.now() });
}

export async function restoreFromTrash(id: string) {
  await patchProduct(id, { deleted: false, deletedAt: null });
}

export async function swapOrder(a: Product, b: Product) {
  const batch = writeBatch(db());
  batch.update(doc(db(), "products", a.id), { order: b.order });
  batch.update(doc(db(), "products", b.id), { order: a.order });
  await batch.commit();
}

export async function deleteFiles(paths: string[]) {
  await Promise.all(
    paths.map((p) =>
      deleteObject(ref(p)).catch((e: { code?: string }) => {
        if (e?.code !== "storage/object-not-found") console.warn("No se pudo borrar", p, e);
      }),
    ),
  );
}

export async function destroyProduct(p: Product) {
  await deleteFiles(productFiles(p).map((f) => f.path));
  await deleteDoc(doc(db(), "products", p.id));
}

export function trashDaysLeft(p: Product) {
  if (!p.deletedAt) return LIMITS.trashDays;
  const ms = p.deletedAt + LIMITS.trashDays * 864e5 - Date.now();
  return Math.max(0, Math.ceil(ms / 864e5));
}

/** Borra para siempre lo que lleva más de 30 días en la papelera. Corre al abrir el panel. */
export async function purgeExpired(list: Product[]) {
  const expired = list.filter((p) => p.deleted && trashDaysLeft(p) === 0);
  for (const p of expired) await destroyProduct(p);
  return expired.length;
}

export function uploadFile(
  path: string,
  blob: Blob,
  onProgress?: (fraction: number) => void,
): Promise<StoredFile> {
  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(ref(path), blob, {
      contentType: blob.type,
      // Los archivos nunca cambian (cada subida tiene nombre nuevo): caché de 1 año
      cacheControl: "public, max-age=31536000, immutable",
    });
    task.on(
      "state_changed",
      (s) => onProgress?.(s.totalBytes ? s.bytesTransferred / s.totalBytes : 0),
      reject,
      async () => resolve({ url: await getDownloadURL(task.snapshot.ref), path, size: blob.size }),
    );
  });
}

export function randomName() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
