"use client";

import { sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import { useState } from "react";
import { adminAuth } from "@/lib/admin-api";

function friendly(code: string) {
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found"))
    return "Email o contraseña incorrectos.";
  if (code.includes("too-many-requests")) return "Demasiados intentos. Esperá unos minutos y probá de nuevo.";
  if (code.includes("network")) return "Sin conexión. Revisá tu internet.";
  return "No se pudo ingresar. Probá de nuevo.";
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "error" | "ok"; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await signInWithEmailAndPassword(adminAuth(), email.trim(), password);
    } catch (err) {
      setMsg({ type: "error", text: friendly(String((err as { code?: string }).code)) });
      setBusy(false);
    }
  }

  async function reset() {
    if (!email.trim()) {
      setMsg({ type: "error", text: "Escribí tu email arriba y volvé a tocar “Olvidé mi contraseña”." });
      return;
    }
    try {
      await sendPasswordResetEmail(adminAuth(), email.trim());
      setMsg({ type: "ok", text: "Te mandé un email para crear una contraseña nueva." });
    } catch {
      setMsg({ type: "error", text: "No se pudo enviar el email. Revisá que esté bien escrito." });
    }
  }

  return (
    <div className="adm-center adm-login">
      <form className="adm-box" onSubmit={submit}>
        <img src="/logo.webp" alt="Gabi Rios Pastelería" width={120} height={120} className="adm-login-logo" />
        <h1>Panel de productos</h1>
        <label htmlFor="email">
          Email
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label htmlFor="password">
          Contraseña
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {msg && <p className={msg.type === "error" ? "adm-error" : "adm-ok"}>{msg.text}</p>}
        <button className="adm-btn primary" disabled={busy}>
          {busy ? "Ingresando…" : "Ingresar"}
        </button>
        <button type="button" className="adm-link" onClick={reset}>
          Olvidé mi contraseña
        </button>
      </form>
    </div>
  );
}
