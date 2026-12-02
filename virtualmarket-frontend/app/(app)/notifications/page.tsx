"use client";

import { useState } from "react";
import { Card, PageHeader, TableWrap } from "@/components/ui";
import { EVENTS } from "@/lib/catalog";
import { useData } from "@/lib/data";
import { dateTime, qty } from "@/lib/format";
import { useSession } from "@/lib/session";

export default function Notifications() {
  const { alerts, addAlert, removeAlert, fmtPrice } = useSession();
  const { transactions, assets, assetBySymbol } = useData();
  const [open, setOpen] = useState(false);
  const [symbol, setSymbol] = useState("AAPL");
  const [dir, setDir] = useState<">=" | "<=">(">=");
  const [level, setLevel] = useState("");

  const recent = [
    ...transactions.slice(0, 3).map((t) => ({ text: `${t.type} genomfört: ${qty(t.quantity)} × ${t.assetSymbol}`, time: dateTime(t.createdAt) })),
    ...EVENTS,
  ];
  const status = (s: string, d: string, l: number) => {
    const p = assetBySymbol(s)?.price;
    if (p === undefined) return "Aktiv";
    return (d === ">=" ? p >= l : p <= l) ? "Utlöst" : "Aktiv";
  };

  return (
    <>
      <PageHeader title="Notifikationer" />
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card title="Senaste"><TableWrap><table className="tbl">
          <thead><tr><th>Händelse</th><th>Tid</th></tr></thead>
          <tbody>{recent.map((e, i) => <tr key={i}><td>{e.text}</td><td>{e.time}</td></tr>)}</tbody>
        </table></TableWrap></Card>

        <Card title="Prisvarningar" className="self-start">
          <table className="w-full text-sm">
            <thead><tr className="text-xs text-muted"><th className="pb-2 text-left">Tillgång</th><th className="pb-2 text-left">Nivå</th><th className="pb-2 text-left">Status</th><th /></tr></thead>
            <tbody>{alerts.map((a) => (
              <tr key={a.id} className="border-t border-line/60">
                <td className="py-2.5">{a.symbol}</td><td>{a.dir === ">=" ? "≥" : "≤"} {fmtPrice(a.level)}</td>
                <td>{status(a.symbol, a.dir, a.level)}</td>
                <td className="text-right"><button className="text-xs text-muted hover:text-down" onClick={() => removeAlert(a.id)} aria-label={`Ta bort varning ${a.symbol}`}>✕</button></td>
              </tr>
            ))}</tbody>
          </table>
          {open ? (
            <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); const n = Number(level.replace(",", ".")); if (n > 0) { addAlert({ symbol, dir, level: n }); setLevel(""); setOpen(false); } }}>
              <select className="input" value={symbol} onChange={(e) => setSymbol(e.target.value)} aria-label="Tillgång">{assets.map((a) => <option key={a.symbol} value={a.symbol}>{a.name} ({a.symbol})</option>)}</select>
              <div className="flex gap-2">
                <select className="input !w-24" value={dir} onChange={(e) => setDir(e.target.value as ">=" | "<=")} aria-label="Riktning"><option value=">=">≥</option><option value="<=">≤</option></select>
                <input className="input" inputMode="decimal" placeholder="Nivå i SEK" value={level} onChange={(e) => setLevel(e.target.value)} required />
              </div>
              <div className="flex gap-2"><button className="btn btn-green">Spara</button><button type="button" className="btn" onClick={() => setOpen(false)}>Avbryt</button></div>
            </form>
          ) : <button className="btn btn-green mt-4 !py-3" onClick={() => setOpen(true)}>Ny prisvarning</button>}
          <p className="mt-3 text-xs text-muted">Varningar sparas lokalt i webbläsaren. Nivåer anges i SEK.</p>
        </Card>
      </div>
    </>
  );
}
