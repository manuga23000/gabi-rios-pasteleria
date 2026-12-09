"use client";

import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { useEffect, useState } from "react";
import { isFirebaseConfigured } from "@/lib/firebase";
import Dashboard from "./Dashboard";
import Login from "./Login";

export default function AdminApp() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let unsub = () => {};
    import("@/lib/admin-api").then(({ adminAuth, isAdminUser }) => {
      unsub = onAuthStateChanged(adminAuth(), async (u) => {
        setAllowed(null);
        setUser(u);
        if (u) setAllowed(await isAdminUser(u.uid));
      });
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

  if (user === undefined || (user && allowed === null)) {
    return (
      <div className="adm-center">
        <div className="spinner" aria-label="Cargando" />
      </div>
    );
  }

  if (!user) return <Login />;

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
