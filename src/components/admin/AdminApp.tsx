"use client";

import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { useEffect, useState } from "react";
import { ADMIN_EMAILS } from "@/lib/config";
import { isFirebaseConfigured } from "@/lib/firebase";
import Dashboard from "./Dashboard";
import Login from "./Login";

export default function AdminApp() {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let unsub = () => {};
    import("@/lib/admin-api").then(({ adminAuth }) => {
      unsub = onAuthStateChanged(adminAuth(), setUser);
    });
    return () => unsub();
  }, []);

  if (!isFirebaseConfigured) {
    return (
      <div className="adm-center">
        <div className="adm-box">
          <h1>Falta configurar Firebase</h1>
          <p>Completá el archivo <code>.env.local</code> con los datos del proyecto (ver README).</p>
        </div>
      </div>
    );
  }

  if (user === undefined) {
    return (
      <div className="adm-center">
        <div className="spinner" aria-label="Cargando" />
      </div>
    );
  }

  if (!user) return <Login />;

  const allowed = ADMIN_EMAILS.length === 0 || ADMIN_EMAILS.includes((user.email || "").toLowerCase());
  if (!allowed) {
    return (
      <div className="adm-center">
        <div className="adm-box">
          <h1>Sin permiso</h1>
          <p>La cuenta {user.email} no puede administrar esta página.</p>
          <button
            className="adm-btn"
            onClick={async () => {
              const { adminAuth } = await import("@/lib/admin-api");
              signOut(adminAuth());
            }}
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    );
  }

  return <Dashboard user={user} />;
}
