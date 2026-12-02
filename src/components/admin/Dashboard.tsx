"use client";

import { signOut, type User } from "firebase/auth";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LIMITS, formatPrice } from "@/lib/config";
import {
  adminAuth,
  destroyProduct,
  listAllProducts,
  moveToTrash,
  patchProduct,
  purgeExpired,
  restoreFromTrash,
  swapOrder,
  trashDaysLeft,
} from "@/lib/admin-api";
import { formatMB } from "@/lib/media";
import { productFiles, type Product } from "@/lib/types";
import { Down, Edit, External, Eye, EyeOff, Heart, Logout, Plus, Restore, Trash, Up } from "../icons";
import ProductForm from "./ProductForm";

type Tab = "publicadas" | "ocultas" | "papelera";

export default function Dashboard({ user }: { user: User }) {
  const [items, setItems] = useState<Product[] | null>(null);
  const [tab, setTab] = useState<Tab>("publicadas");
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [toast, setToast] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const notify = useCallback((t: string) => {
    setToast(t);
    window.setTimeout(() => setToast(""), 2600);
  }, []);

  const load = useCallback(async () => {
    try {
      let list = await listAllProducts();
      const purged = await purgeExpired(list);
      if (purged) {
        list = await listAllProducts();
        notify(`Se borraron ${purged} producto(s) que llevaban más de ${LIMITS.trashDays} días en la papelera`);
      }
      setItems(list);
      setError("");
    } catch (e) {
      console.error(e);
      setError("No se pudieron cargar los productos. Revisá tu conexión o los permisos de Firebase.");
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const groups = useMemo(() => {
    const all = items ?? [];
    return {
      publicadas: all.filter((p) => !p.deleted && p.visible),
      ocultas: all.filter((p) => !p.deleted && !p.visible),
      papelera: all.filter((p) => p.deleted).sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0)),
    };
  }, [items]);

  const usedBytes = useMemo(
    () => (items ?? []).reduce((t, p) => t + productFiles(p).reduce((s, f) => s + (f.size || 0), 0), 0),
    [items],
  );
  const usedPct = Math.min(100, (usedBytes / (LIMITS.freeStorageGB * 1024 ** 3)) * 100);

  async function run(id: string, fn: () => Promise<unknown>, done?: string) {
    setBusyId(id);
    try {
      await fn();
      await load();
      if (done) notify(done);
    } catch (e) {
      console.error(e);
      notify("No se pudo guardar el cambio. Probá de nuevo.");
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  }

  async function emptyTrash() {
    setBusyId("trash");
    try {
      for (const p of groups.papelera) await destroyProduct(p);
      await load();
      notify("Papelera vaciada");
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  }

  if (editing) {
    return (
      <ProductForm
        product={editing === "new" ? undefined : editing}
        onDone={(msg) => {
          setEditing(null);
          if (msg) {
            notify(msg);
            load();
          }
        }}
      />
    );
  }

  const current = groups[tab];

  return (
    <div className="adm">
      <header className="adm-top">
        <div className="adm-wrap adm-top-row">
          <div className="adm-brand">
            <img src="/logo.webp" alt="" width={40} height={40} />
            <div>
              <strong>Mis productos</strong>
              <small>{user.email}</small>
            </div>
          </div>
          <div className="adm-top-actions">
            <a className="adm-icon-btn" href="/" target="_blank" rel="noopener" title="Ver la página">
              <External />
              <span>Ver página</span>
            </a>
            <button className="adm-icon-btn" onClick={() => signOut(adminAuth())} title="Salir">
              <Logout />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="adm-wrap adm-main">
        <button className="adm-btn primary adm-new" onClick={() => setEditing("new")}>
          <Plus /> Nuevo producto
        </button>

        <div className="adm-tabs" role="tablist">
          {(
            [
              ["publicadas", "Publicados"],
              ["ocultas", "Ocultos"],
              ["papelera", "Papelera"],
            ] as const
          ).map(([key, label]) => (
            <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>
              {label} <span className="adm-count">{groups[key].length}</span>
            </button>
          ))}
        </div>

        {tab === "papelera" && (
          <div className="adm-hint">
            <Trash />
            <p>
              Lo que está acá no se ve en la página. Se borra solo a los {LIMITS.trashDays} días. Podés restaurarlo antes.
            </p>
            {groups.papelera.length > 0 &&
              (confirmId === "trash" ? (
                <span className="adm-confirm">
                  ¿Borrar todo para siempre?
                  <button className="adm-btn danger sm" disabled={busyId === "trash"} onClick={emptyTrash}>
                    Sí, borrar
                  </button>
                  <button className="adm-btn sm" onClick={() => setConfirmId(null)}>
                    No
                  </button>
                </span>
              ) : (
                <button className="adm-btn sm" onClick={() => setConfirmId("trash")}>
                  Vaciar papelera
                </button>
              ))}
          </div>
        )}
        {tab === "ocultas" && (
          <div className="adm-hint">
            <EyeOff />
            <p>Estos productos están guardados pero no se ven en la página. Tocá el ojito para publicarlos.</p>
          </div>
        )}

        {error && <p className="adm-error">{error}</p>}
        {items === null && !error && <div className="spinner" aria-label="Cargando" />}

        {items && current.length === 0 && (
          <div className="adm-empty">
            {tab === "publicadas" && "Todavía no hay productos publicados. Tocá “Nuevo producto” para cargar el primero."}
            {tab === "ocultas" && "No tenés productos ocultos."}
            {tab === "papelera" && "La papelera está vacía."}
          </div>
        )}

        <ul className="adm-list">
          {current.map((p, i) => {
            const busy = busyId === p.id;
            return (
              <li key={p.id} className={busy ? "is-busy" : ""}>
                <div className="adm-thumb">
                  {p.images[0] ? <img src={p.images[0].thumb.url} alt="" loading="lazy" /> : <span>Sin foto</span>}
                </div>
                <div className="adm-item-info">
                  <strong>
                    {p.featured && <Heart className="adm-fav" aria-label="Destacado" />}
                    {p.name}
                  </strong>
                  <small>
                    {p.category} · {formatPrice(p.price)} · {p.images.length} foto{p.images.length === 1 ? "" : "s"}
                    {p.video ? " · video" : ""}
                  </small>
                  {tab === "papelera" && (
                    <small className="adm-warn">
                      Se borra en {trashDaysLeft(p)} día{trashDaysLeft(p) === 1 ? "" : "s"}
                    </small>
                  )}
                </div>

                <div className="adm-actions">
                  {tab !== "papelera" ? (
                    <>
                      <button
                        className="adm-icon-btn"
                        disabled={busy || i === 0}
                        onClick={() => run(p.id, () => swapOrder(p, current[i - 1]))}
                        title="Subir"
                        aria-label="Subir"
                      >
                        <Up />
                      </button>
                      <button
                        className="adm-icon-btn"
                        disabled={busy || i === current.length - 1}
                        onClick={() => run(p.id, () => swapOrder(p, current[i + 1]))}
                        title="Bajar"
                        aria-label="Bajar"
                      >
                        <Down />
                      </button>
                      <button
                        className={`adm-icon-btn ${p.featured ? "on" : ""}`}
                        disabled={busy}
                        onClick={() =>
                          run(p.id, () => patchProduct(p.id, { featured: !p.featured }), p.featured ? "Ya no es destacado" : "Marcado como destacado")
                        }
                        title={p.featured ? "Quitar de destacados" : "Destacar"}
                        aria-label={p.featured ? "Quitar de destacados" : "Destacar"}
                      >
                        <Heart className="heart-toggle" />
                      </button>
                      <button
                        className="adm-icon-btn"
                        disabled={busy}
                        onClick={() =>
                          run(p.id, () => patchProduct(p.id, { visible: !p.visible }), p.visible ? "Producto oculto" : "Producto publicado")
                        }
                        title={p.visible ? "Ocultar" : "Publicar"}
                        aria-label={p.visible ? "Ocultar" : "Publicar"}
                      >
                        {p.visible ? <Eye /> : <EyeOff />}
                      </button>
                      <button className="adm-icon-btn" disabled={busy} onClick={() => setEditing(p)} title="Editar" aria-label="Editar">
                        <Edit />
                      </button>
                      <button
                        className="adm-icon-btn danger"
                        disabled={busy}
                        onClick={() => run(p.id, () => moveToTrash(p.id), "Enviado a la papelera")}
                        title="Mandar a la papelera"
                        aria-label="Mandar a la papelera"
                      >
                        <Trash />
                      </button>
                    </>
                  ) : confirmId === p.id ? (
                    <span className="adm-confirm">
                      ¿Borrar para siempre?
                      <button className="adm-btn danger sm" disabled={busy} onClick={() => run(p.id, () => destroyProduct(p), "Borrado para siempre")}>
                        Sí
                      </button>
                      <button className="adm-btn sm" onClick={() => setConfirmId(null)}>
                        No
                      </button>
                    </span>
                  ) : (
                    <>
                      <button className="adm-btn sm" disabled={busy} onClick={() => run(p.id, () => restoreFromTrash(p.id), "Producto restaurado")}>
                        <Restore /> Restaurar
                      </button>
                      <button className="adm-icon-btn danger" disabled={busy} onClick={() => setConfirmId(p.id)} title="Borrar ya" aria-label="Borrar ya">
                        <Trash />
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <div className="adm-usage">
          <div>
            Espacio usado: <strong>{formatMB(usedBytes)}</strong> de {LIMITS.freeStorageGB} GB gratis
          </div>
          <div className="adm-bar">
            <span style={{ width: `${Math.max(usedPct, 0.5)}%` }} />
          </div>
        </div>
      </main>

      {toast && (
        <div className="adm-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
