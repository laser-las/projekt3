"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card, PageHeader } from "@/components/ui";
import { post } from "@/lib/api";
import { useData } from "@/lib/data";
import { CURRENCIES, qty } from "@/lib/format";
import { useSession } from "@/lib/session";

const CAPITALS = [10000, 50000, 100000, 1000000];

export default function Settings() {
  const { user, updateUser, settings, updateSettings, logout } = useSession();
  const { reloadPortfolio, stats } = useData();
  const router = useRouter();
  const [name, setName] = useState(user?.username ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [saved, setSaved] = useState("");
  const [resetting, setResetting] = useState(false);
  const [newCapital, setNewCapital] = useState(stats.startCapital);
  const [resetMsg, setResetMsg] = useState("");
  const [pwMsg, setPwMsg] = useState("");

  async function reset() {
    if (!user) return;
    try {
      await post("/portfolio/reset", { userId: user.id, startingCapital: newCapital });
      updateSettings({ startCapital: newCapital });
      await reloadPortfolio();
      setResetting(false);
      setResetMsg("Ekonomin är återställd. Transaktionshistoriken finns kvar.");
    } catch (e) {
      setResetMsg(e instanceof Error ? e.message : "Kunde inte återställa.");
    }
  }

  const check = (k: "notifications" | "priceAlerts" | "competitions", label: string) => (
    <label className="flex items-center gap-2.5 py-0.5 text-[15px]">
      <input type="checkbox" checked={settings[k]} onChange={(e) => updateSettings({ [k]: e.target.checked })} /> {label}
    </label>
  );

  return (
    <>
      <PageHeader title="Inställningar" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Profil" className="self-start">
          <label className="label" htmlFor="n">Användarnamn</label><input id="n" className="input mb-3" value={name} onChange={(e) => setName(e.target.value)} />
          <label className="label" htmlFor="m">E-post</label><input id="m" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          <div className="mt-3 flex gap-2">
            <button className="btn" disabled title="Kommer snart">Byt profilbild</button>
            <button className="btn btn-green" onClick={() => { updateUser({ username: name.trim() || user?.username, email: email.trim() || user?.email }); setSaved("Sparat (lokalt i webbläsaren)."); }}>Spara</button>
          </div>
          {saved && <p className="mt-2 text-sm text-muted">{saved}</p>}
        </Card>

        <Card title="Ekonomi" className="self-start">
          <p className="text-sm text-muted">Startkapital</p><p className="mb-3 font-bold">{qty(stats.startCapital)} kr</p>
          <p className="label">Visningsvaluta</p>
          <div className="mb-3 flex flex-wrap gap-2">
            {CURRENCIES.map((c) => <button key={c} className={`btn ${settings.currency === c ? "btn-on" : ""}`} onClick={() => updateSettings({ currency: c })}>{c}</button>)}
          </div>
          {!resetting && <button className="btn btn-red" onClick={() => setResetting(true)}>Återställ ekonomin</button>}
          {resetting && (
            <div className="mt-2 rounded-xl border border-line bg-inset p-4">
              <p className="font-semibold text-down">Varning</p>
              <p className="mt-2 text-sm text-muted">Innehav och saldo nollställs. Tävlingshistorik och tidigare resultat bevaras.</p>
              <p className="label mt-3">Nytt startkapital</p>
              <div className="mb-3 flex flex-wrap gap-2">{CAPITALS.map((c) => <button key={c} className={`btn !px-3 ${newCapital === c ? "btn-on" : ""}`} onClick={() => setNewCapital(c)}>{qty(c)}</button>)}</div>
              <div className="flex gap-2"><button className="btn btn-red" onClick={reset}>Återställ</button><button className="btn" onClick={() => setResetting(false)}>Avbryt</button></div>
            </div>
          )}
          {resetMsg && <p className="mt-3 text-sm text-muted">{resetMsg}</p>}
        </Card>

        <Card title="Notifikationer" className="self-start">
          {check("notifications", "Notifikationer på")}{check("priceAlerts", "Prisvarningar")}{check("competitions", "Tävlingar")}
          <Link href="/notifications" className="btn mt-3">Hantera prisvarningar</Link>
        </Card>

        <Card title="Säkerhet" className="self-start">
          <label className="label" htmlFor="o">Nuvarande lösenord</label><input id="o" type="password" className="input mb-3" />
          <label className="label" htmlFor="x">Nytt lösenord</label><input id="x" type="password" className="input" />
          <div className="mt-3 flex gap-2">
            <button className="btn btn-green" onClick={() => setPwMsg("Lösenordsbyte är inte kopplat till backend än.")}>Ändra lösenord</button>
            <button className="btn" onClick={() => { logout(); router.replace("/login"); }}>Logga ut</button>
          </div>
          {pwMsg && <p className="mt-2 text-sm text-muted">{pwMsg}</p>}
        </Card>
      </div>
    </>
  );
}
