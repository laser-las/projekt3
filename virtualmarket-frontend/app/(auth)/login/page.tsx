"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthCard } from "@/components/ui";
import { post, type ApiUser } from "@/lib/api";
import { useSession } from "@/lib/session";

export default function LoginPage() {
  const { login } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const user = await post<ApiUser>("/users/login", { email: email.trim(), password });
      login(user);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Inloggningen misslyckades.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Virtual Market" subtitle="Logga in. Handla med virtuella pengar.">
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label" htmlFor="email">E-post</label>
          <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        <div><label className="label" htmlFor="pw">Lösenord</label>
          <input id="pw" type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></div>
        <div className="flex items-center justify-between text-sm text-muted">
          <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Kom ihåg mig</label>
          <span className="link cursor-not-allowed opacity-60" title="Kommer snart">Glömt lösenord?</span>
        </div>
        {error && <p role="alert" className="text-sm text-down">{error}</p>}
        <button className="btn btn-green w-full !py-3" disabled={busy}>{busy ? "Loggar in…" : "Logga in"}</button>
        <p className="text-sm text-muted">Inget konto? <Link href="/register" className="link">Skapa konto</Link></p>
      </form>
    </AuthCard>
  );
}
