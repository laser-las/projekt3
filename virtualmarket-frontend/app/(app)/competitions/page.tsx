"use client";

import Link from "next/link";
import { useState } from "react";
import { Card, Delta, Modal, PageHeader, TableWrap } from "@/components/ui";
import { useCompetitions } from "@/lib/competitions";

export default function Competitions() {
  const { list, setJoined, add } = useCompetitions();
  const [modal, setModal] = useState<"code" | "create" | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [days, setDays] = useState("30");
  const [priv, setPriv] = useState(false);
  const [msg, setMsg] = useState("");

  const active = list.filter((c) => c.status === "Aktiv");
  const upcoming = list.filter((c) => c.status === "Kommande");
  const done = list.filter((c) => c.status === "Avslutad");

  function create(e: React.FormEvent) {
    e.preventDefault();
    add({ id: `egen-${Date.now()}`, name: priv ? `${name} (privat)` : name, participants: 1, start: "Idag", end: days === "0" ? "Obegränsad" : `${days} dagar`,
      status: "Aktiv", joined: true, placement: 1, ret: 0, isPrivate: priv, daysLeft: Number(days) });
    setModal(null); setName("");
  }

  return (
    <>
      <PageHeader title="Tävlingar" actions={<>
        <button className="btn !py-3" onClick={() => { setModal("code"); setMsg(""); }}>Gå med med kod</button>
        <button className="btn btn-green !py-3" onClick={() => setModal("create")}>Skapa tävling</button>
      </>} />
      <p className="mb-4 text-xs text-muted">Tävlingarna är exempeldata. Backend för tävlingar är inte byggd än.</p>

      <div className="space-y-4">
        <Card title="Aktiva"><TableWrap><table className="tbl">
          <thead><tr><th>Namn</th><th>Deltagare</th><th>Slutar</th><th>Din placering</th><th>Avkastning</th><th /></tr></thead>
          <tbody>{active.map((c) => (
            <tr key={c.id}><td>{c.name}</td><td>{c.participants}</td><td>{c.end}</td><td>{c.placement}</td><td><Delta v={c.ret ?? 0} /></td>
              <td><Link href={`/competitions/${c.id}`} className="btn !px-5">Öppna</Link></td></tr>
          ))}</tbody>
        </table></TableWrap></Card>

        <Card title="Kommande"><TableWrap><table className="tbl">
          <thead><tr><th>Namn</th><th>Deltagare</th><th>Startar</th><th /></tr></thead>
          <tbody>{upcoming.map((c) => (
            <tr key={c.id}><td>{c.name}</td><td>{c.participants}</td><td>{c.start}</td>
              <td>{c.joined
                ? <button className="btn btn-red !px-5" onClick={() => setJoined(c.id, false)}>Lämna</button>
                : <button className="btn btn-green !px-5" onClick={() => setJoined(c.id, true)}>Gå med</button>}</td></tr>
          ))}</tbody>
        </table></TableWrap></Card>

        <Card title="Avslutade"><TableWrap><table className="tbl">
          <thead><tr><th>Namn</th><th>Placering</th><th>Avkastning</th></tr></thead>
          <tbody>{done.map((c) => (
            <tr key={c.id}><td>{c.name}</td><td>{c.placement} av {c.total}</td><td><Delta v={c.ret ?? 0} /></td></tr>
          ))}</tbody>
        </table></TableWrap></Card>
      </div>

      {modal === "code" && (
        <Modal title="Gå med med kod" onClose={() => setModal(null)}>
          <label className="label" htmlFor="code">Inbjudningskod</label>
          <input id="code" className="input" value={code} onChange={(e) => setCode(e.target.value)} />
          {msg && <p className="mt-3 text-sm text-down">{msg}</p>}
          <div className="mt-4 flex gap-2"><button className="btn btn-green" onClick={() => setMsg("Ogiltig kod. Privata tävlingar kopplas till backend senare.")}>Gå med</button>
            <button className="btn" onClick={() => setModal(null)}>Avbryt</button></div>
        </Modal>
      )}
      {modal === "create" && (
        <Modal title="Skapa tävling" onClose={() => setModal(null)}>
          <form onSubmit={create} className="space-y-4">
            <div><label className="label" htmlFor="cn">Namn</label><input id="cn" required className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div><label className="label" htmlFor="cd">Längd</label>
              <select id="cd" className="input" value={days} onChange={(e) => setDays(e.target.value)}>
                <option value="7">7 dagar</option><option value="30">30 dagar</option><option value="90">90 dagar</option><option value="0">Obegränsad</option>
              </select></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={priv} onChange={(e) => setPriv(e.target.checked)} /> Privat (inbjudningskod)</label>
            <p className="text-xs text-muted">Alla deltagare startar med samma startkapital och rankas efter procentuell avkastning.</p>
            <div className="flex gap-2"><button className="btn btn-green">Skapa</button><button type="button" className="btn" onClick={() => setModal(null)}>Avbryt</button></div>
          </form>
        </Modal>
      )}
    </>
  );
}
