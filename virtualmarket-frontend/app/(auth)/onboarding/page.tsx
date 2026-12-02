"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthCard } from "@/components/ui";
import { post, type ApiUser } from "@/lib/api";
import { CURRENCIES, type Cur, qty } from "@/lib/format";
import { useSession } from "@/lib/session";

const CAPITALS = [10000, 50000, 100000, 1000000];

export default function OnboardingPage() {
  const { login } = useSession();
  const router = useRouter();
  const [capital, setCapital] = useState(100000);
  const [currency, setCurrency] = useState<Cur>("SEK");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function start() {
    const raw = sessionStorage.getItem("vm_pending");
    if (!raw) return router.replace("/register");
    const pending = JSON.parse(raw) as { username: string; email: string; password: string };
    setBusy(true); setError("");
    try {
      await post("/users/register", { ...pending, startingCapital: capital });
      const user = await post<ApiUser>("/users/login", { email: pending.email, password: pending.password });
      sessionStorage.removeItem("vm_pending");
      login(user, { startCapital: capital, currency });
      router.replace("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kunde inte skapa kontot.");
    } finally {
      setBusy(false);
    }
  }

  const chip = (on: boolean) => `btn ${on ? "btn-on" : ""}`;
  return (
    <AuthCard title="Välj ditt upplägg">
      <p className="label">Startkapital</p>
      <div className="mb-5 flex flex-wrap gap-2.5">
        {CAPITALS.map((c) => <button key={c} className={chip(capital === c)} onClick={() => setCapital(c)}>{qty(c)}</button>)}
      </div>
      <p className="label">Valuta</p>
      <div className="mb-4 flex flex-wrap gap-2.5">
        {CURRENCIES.map((c) => <button key={c} className={chip(currency === c)} onClick={() => setCurrency(c)}>{c}</button>)}
      </div>
      <p className="mb-4 text-sm text-muted">Går att ändra senare under Inställningar. Startkapitalet är alltid i SEK; valutan styr bara visningen.</p>
      {error && <p role="alert" className="mb-3 text-sm text-down">{error}</p>}
      <button className="btn btn-green w-full !py-3" onClick={start} disabled={busy}>{busy ? "Skapar konto…" : "Starta"}</button>
    </AuthCard>
  );
}
