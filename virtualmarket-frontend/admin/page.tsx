"use client";

import { useState } from "react";
import { Card, TableWrap } from "@/components/ui";
import { ADMIN_LOG, ADMIN_USERS } from "@/lib/catalog";
import { useCompetitions } from "@/lib/competitions";

// OBS: Adminpanelen är bara ett gränssnitt med exempeldata. Behörighetskontroll
// (roller) måste byggas i backend innan den kan användas på riktigt.
export default function Admin() {
  const [users, setUsers] = useState(ADMIN_USERS);
  const [q, setQ] = useState("");
  const { list } = useCompetitions();
  const stat = (label: string, value: React.ReactNode, color = "") => (
    <div className="card"><p className="text-sm text-muted">{label}</p><p className={`mt-1 text-[28px] font-semibold ${color}`}>{value}</p></div>
  );

  return (
    <main className="mx-auto max-w-[1280px] space-y-4 p-6">
      <div className="flex items-center justify-between"><h1 className="text-[32px] font-bold">Administratör</h1><span className="text-sm text-muted">Endast för administratörer</span></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stat("Användare", "4 812")}{stat("Aktiva idag", "1 093")}{stat("Transaktioner", "96 440")}{stat("Aktiva tävlingar", list.filter((c) => c.status === "Aktiv").length)}{stat("Systemstatus", "OK", "text-up")}
      </div>
      <Card title="Användare">
        <input className="input mb-4" placeholder="Sök användare" value={q} onChange={(e) => setQ(e.target.value)} />
        <TableWrap><table className="tbl">
          <thead><tr><th>Användare</th><th>E-post</th><th>Status</th><th>Åtgärd</th></tr></thead>
          <tbody>{users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase())).map((u) => (
            <tr key={u.name}><td>{u.name}</td><td>{u.email}</td><td className={u.active ? "text-up" : "text-down"}>{u.active ? "Aktiv" : "Avstängd"}</td>
              <td><button className={`btn ${u.active ? "btn-red" : "btn-green"}`} onClick={() => setUsers(users.map((x) => x.name === u.name ? { ...x, active: !x.active } : x))}>{u.active ? "Stäng av" : "Aktivera"}</button></td></tr>
          ))}</tbody>
        </table></TableWrap>
      </Card>
      <Card title="Tävlingar"><TableWrap><table className="tbl">
        <thead><tr><th>Namn</th><th>Deltagare</th><th>Status</th><th>Åtgärd</th></tr></thead>
        <tbody>{list.filter((c) => c.status !== "Avslutad").map((c) => <tr key={c.id}><td>{c.name}</td><td>{c.participants}</td><td>{c.status}</td><td><button className="btn">Hantera</button></td></tr>)}</tbody>
      </table></TableWrap></Card>
      <div className="grid gap-4 md:grid-cols-3">{stat("API-status", "Online", "text-up")}{stat("Databas", "Online", "text-up")}{stat("Fel senaste 24 h", "3", "text-down")}</div>
      <Card title="Administratörsloggar"><TableWrap><table className="tbl">
        <thead><tr><th>Tid</th><th>Admin</th><th>Händelse</th></tr></thead>
        <tbody>{ADMIN_LOG.map((l) => <tr key={l.time}><td>{l.time}</td><td>{l.admin}</td><td>{l.text}</td></tr>)}</tbody>
      </table></TableWrap></Card>
    </main>
  );
}
