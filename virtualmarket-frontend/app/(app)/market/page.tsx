"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Sparkline } from "@/components/charts";
import { Card, Delta, Empty, ErrorBox, PageHeader, Skeleton, TableWrap } from "@/components/ui";
import { api } from "@/lib/api";
import type { AssetType, MarketAsset } from "@/lib/catalog";
import { useData } from "@/lib/data";
import { pct } from "@/lib/format";
import { makeSeries } from "@/lib/series";
import { useSession, type Alert } from "@/lib/session";

type Stock = { name: string; symbol: string; sid: string; close: number; date: string };
type Sort = "utveckling" | "namn" | "pris";
type MarketTab = "Börsen idag" | "Mina bevakningar" | "Nyheter" | "Anteckningar" | "Larm";
type MarketNote = { id: number; text: string; createdAt: string };

const TABS: MarketTab[] = ["Börsen idag", "Mina bevakningar", "Nyheter", "Anteckningar", "Larm"];
const NOTE_KEY = "vm_market_notes";

function QuoteList({ items, fmtPrice, favorites, toggleFavorite }: {
  items: MarketAsset[];
  fmtPrice: (price: number) => string;
  favorites: string[];
  toggleFavorite: (symbol: string) => void;
}) {
  if (!items.length) return <p className="py-2 text-sm text-muted">Inga värdepapper att visa.</p>;
  return <div className="divide-y divide-line/70">
    {items.map((asset) => <div key={asset.symbol} className="flex items-center gap-2 py-2.5">
      <Link href={`/market/${asset.symbol}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:text-link">{asset.symbol}<span className="ml-2 font-normal text-muted">{asset.name}</span></Link>
      <span className="whitespace-nowrap text-right text-xs text-muted">{fmtPrice(asset.price)}</span>
      <span className="w-[70px] text-right text-xs"><Delta v={asset.change} /></span>
      <button type="button" className={`w-7 text-lg leading-none ${favorites.includes(asset.symbol) ? "text-up" : "text-muted hover:text-ink"}`} aria-label={favorites.includes(asset.symbol) ? `Sluta följa ${asset.symbol}` : `Följ ${asset.symbol}`} onClick={() => toggleFavorite(asset.symbol)}>
        {favorites.includes(asset.symbol) ? "★" : "☆"}
      </button>
    </div>)}
  </div>;
}

function WorldMap() {
  return (
    <svg viewBox="0 0 1000 340" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full" role="img" aria-label="Illustrerad världskarta">
      <g fill="rgba(45,191,136,.1)" stroke="rgba(45,191,136,.55)" strokeWidth="1.3" strokeLinejoin="round">
        <path d="M70 95 105 63 154 54 186 70 217 66 242 82 276 79 296 101 282 117 253 120 239 138 214 142 201 163 174 169 161 191 144 202 127 194 122 173 101 158 93 136 74 126Z" />
        <path d="m226 184 25 8 18 26-4 28 16 24-8 39-16 18-12-24-10-28-16-29 1-32Z" />
        <path d="m410 90 23-22 38-9 24 11 14 19 36 2 17 20 24 4 15 22-18 17-28-4-16 16-22-5-14 17-20-5-9-24-23-8-10-22-18-6-12-20Z" />
        <path d="m457 167 30-7 32 12 16 28-5 34-18 34-11 38-21 25-16-20-5-35-15-26 5-28-11-26Z" />
        <path d="m549 91 33-27 53 5 35 18 44-1 35 23 38 6 36 20-6 22-39 4-25 16-35-7-27 17-20-10-27 10-18-13-34 2-17-20-31-5-8-19-24-13Z" />
        <path d="m707 186 23-8 27 13 14 22-10 26-22-8-16-20Z" />
        <path d="m847 243 20-8 16 11-7 15-24 2Z" />
        <path d="m512 56 24-12 20 9-6 18-22 4Z" />
        <path d="m954 184 15-6 10 13-9 14-16-3Z" />
      </g>
      <g fill="none" stroke="rgba(45,191,136,.2)" strokeWidth=".8">
        <path d="M95 120h177M132 91l48 91M464 83l38 88M545 104l64 99M661 88l30 106M515 193l8 115" />
      </g>
    </svg>
  );
}

export default function Market() {
  const { assets, marketLoading, marketError, reloadMarket } = useData();
  const { favorites, toggleFavorite, fmtPrice, addExtraAssets, alerts, addAlert, removeAlert } = useSession();
  const [activeTab, setActiveTab] = useState<MarketTab>("Börsen idag");
  const [type, setType] = useState<AssetType | null>(null);
  const [sort, setSort] = useState<Sort>("utveckling");
  const [filter, setFilter] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchMsg, setSearchMsg] = useState("");
  const [riskVisible, setRiskVisible] = useState(true);
  const [notes, setNotes] = useState<MarketNote[]>([]);
  const [noteText, setNoteText] = useState("");
  const [alertSymbol, setAlertSymbol] = useState("AAPL");
  const [alertDirection, setAlertDirection] = useState<Alert["dir"]>(">=");
  const [alertLevel, setAlertLevel] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NOTE_KEY);
      if (saved) setNotes(JSON.parse(saved) as MarketNote[]);
    } catch { /* Ignorera trasiga eller blockerade lokala anteckningar. */ }
  }, []);

  const rows = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return assets
      .filter((asset) => (!type || asset.type === type) && (!f || asset.name.toLowerCase().includes(f) || asset.symbol.toLowerCase().includes(f)))
      .sort((a, b) => sort === "namn" ? a.name.localeCompare(b.name, "sv") : sort === "pris" ? b.price - a.price : b.change - a.change);
  }, [assets, type, sort, filter]);

  const favoritesList = useMemo(() => favorites.map((symbol) => assets.find((asset) => asset.symbol === symbol)).filter((asset): asset is MarketAsset => !!asset), [favorites, assets]);
  const winners = [...assets].sort((a, b) => b.change - a.change).slice(0, 5);
  const losers = [...assets].sort((a, b) => a.change - b.change).slice(0, 5);
  const nordicStocks = assets.filter((asset) => asset.type === "Aktie" && asset.symbol !== "AAPL").slice(0, 6);
  const globalStocks = assets.filter((asset) => asset.type === "Aktie" && asset.symbol === "AAPL");
  const crypto = assets.filter((asset) => asset.type === "Krypto").slice(0, 6);
  const mapQuotes = [...assets].sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).slice(0, 4);

  async function searchStocks(event: React.FormEvent) {
    event.preventDefault();
    if (!q.trim()) return;
    setSearching(true); setSearchMsg("");
    try {
      const data = await api<Stock[]>(`/datacedar/stocks?query=${encodeURIComponent(q.trim())}`);
      const found: MarketAsset[] = data.map((stock) => ({
        symbol: stock.symbol, name: stock.name, type: "Aktie", price: stock.close, change: 0, sid: stock.sid, live: true,
        info: `Senaste stängningskurs ${stock.date} (DataCedar). Kursen är inte garanterad realtid.`,
      }));
      addExtraAssets(found);
      setSearchMsg(found.length ? `${found.length} aktier hittades och lades till i listan.` : "Inga aktier hittades.");
      setFilter(q.trim());
    } catch (error) {
      setSearchMsg(error instanceof Error ? error.message : "Sökningen misslyckades.");
    } finally {
      setSearching(false);
    }
  }

  function saveNote(event: React.FormEvent) {
    event.preventDefault();
    const text = noteText.trim();
    if (!text) return;
    const updated = [{ id: Date.now(), text, createdAt: new Date().toLocaleString("sv-SE") }, ...notes];
    setNotes(updated);
    setNoteText("");
    try { localStorage.setItem(NOTE_KEY, JSON.stringify(updated)); } catch { /* Anteckningen finns kvar i vyn. */ }
  }

  function deleteNote(id: number) {
    const updated = notes.filter((note) => note.id !== id);
    setNotes(updated);
    try { localStorage.setItem(NOTE_KEY, JSON.stringify(updated)); } catch { /* Ignorera lagringsfel. */ }
  }

  function createAlert(event: React.FormEvent) {
    event.preventDefault();
    const level = Number(alertLevel.replace(",", "."));
    if (!alertSymbol.trim() || !Number.isFinite(level) || level <= 0) return;
    addAlert({ symbol: alertSymbol.trim().toUpperCase(), dir: alertDirection, level });
    setAlertLevel("");
  }

  const quoteList = (items: MarketAsset[]) => <QuoteList items={items} fmtPrice={fmtPrice} favorites={favorites} toggleFavorite={toggleFavorite} />;
  const categoryButton = (assetType: AssetType | null, label: string) => (
    <button type="button" aria-pressed={type === assetType} className={`btn !px-3 !py-2 ${type === assetType ? "btn-on" : ""}`} onClick={() => setType(assetType)}>{label}</button>
  );

  return (
    <>
      <PageHeader title="Marknaden" subtitle="Följ marknaden, dina bevakningar och viktiga rörelser." actions={<button className="btn" onClick={reloadMarket}>Uppdatera kurser</button>} />

      <nav className="mb-4 flex gap-1 overflow-x-auto border-b border-line" role="tablist" aria-label="Marknadsflikar">
        {TABS.map((tab) => <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} onClick={() => setActiveTab(tab)}
          className={`shrink-0 border-b-2 px-3 py-3 text-sm transition ${activeTab === tab ? "border-up font-semibold text-ink" : "border-transparent text-muted hover:text-ink"}`}>
          {tab}
        </button>)}
      </nav>

      {activeTab === "Börsen idag" && <>
        {riskVisible && <div className="mb-4 flex items-start justify-between gap-4 rounded-xl border border-line bg-panel px-4 py-3 text-sm text-muted">
          <p><b className="text-ink">Investeringar innebär risk.</b> Kurser kan både stiga och falla. Virtual Market använder virtuella pengar och marknadsdata kan vara fördröjd eller illustrativ.</p>
          <button type="button" className="shrink-0 text-muted hover:text-ink" aria-label="Stäng information" onClick={() => setRiskVisible(false)}>×</button>
        </div>}

        <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Börsen idag</h2><span className="text-xs text-muted">Marknadsöversikt · uppdateras automatiskt</span></div>

        <section className="relative mb-4 h-[230px] overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-[#101c1b] via-panel to-[#111722] sm:h-[280px]" aria-label="Global marknadsöversikt">
          <div className="absolute inset-0 opacity-90"><WorldMap /></div>
          <div className="absolute left-4 top-4 rounded-lg border border-line bg-panel/90 px-3 py-2 backdrop-blur">
            <p className="text-xs font-semibold text-ink">Global marknadsöversikt</p><p className="mt-0.5 text-[10px] text-muted">Illustrerad vy · instrument i din marknad</p>
          </div>
          {mapQuotes.map((asset, index) => {
            const positions = ["left-[8%] top-[42%]", "left-[39%] top-[28%]", "right-[8%] top-[36%]", "right-[25%] bottom-[13%]"];
            return <Link key={asset.symbol} href={`/market/${asset.symbol}`} className={`absolute ${positions[index]} hidden rounded-lg border border-line bg-panel/95 px-3 py-2 shadow-lg backdrop-blur sm:block`}>
              <span className="block text-[10px] text-muted">{asset.name}</span><span className="text-xs font-semibold">{asset.symbol}</span><span className={`ml-2 text-[10px] ${asset.change >= 0 ? "text-up" : "text-down"}`}>{pct(asset.change)}</span>
            </Link>;
          })}
          <div className="absolute bottom-3 left-3 right-3 flex gap-2 overflow-x-auto sm:hidden">
            {mapQuotes.map((asset) => <span key={asset.symbol} className="shrink-0 rounded-lg border border-line bg-panel/95 px-2.5 py-1.5 text-xs">{asset.symbol} <Delta v={asset.change} /></span>)}
          </div>
        </section>

        {marketError && <div className="mb-4"><ErrorBox message={marketError} onRetry={reloadMarket} /></div>}

        <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card title="Nordiska aktier" action={<span className="text-xs text-muted">Exempel / senaste kurs</span>}>
            {marketLoading ? <Skeleton lines={4} /> : quoteList(nordicStocks)}
          </Card>
          <Card title="Världsaktier" action={<span className="text-xs text-muted">Aktier</span>}>
            {marketLoading ? <Skeleton lines={4} /> : quoteList(globalStocks)}
          </Card>
          <Card title="Kryptovalutor" action={<span className="text-xs text-muted">SEK</span>}>
            {marketLoading ? <Skeleton lines={4} /> : quoteList(crypto)}
          </Card>
          <Card title="Mina bevakningar" action={<button className="text-xs text-link" onClick={() => setActiveTab("Mina bevakningar")}>Visa alla →</button>}>
            {marketLoading ? <Skeleton lines={4} /> : favoritesList.length ? quoteList(favoritesList.slice(0, 5)) : <p className="text-sm text-muted">Du följer inga värdepapper ännu.</p>}
          </Card>
        </div>

        <div className="mb-4 grid gap-4 lg:grid-cols-2">
          <Card title="Vinnare" action={<span className="text-xs text-muted">Störst uppgång</span>}>{quoteList(winners)}</Card>
          <Card title="Förlorare" action={<span className="text-xs text-muted">Störst nedgång</span>}>{quoteList(losers)}</Card>
        </div>

        <Card title="Alla värdepapper" className="mb-4" action={<div className="flex gap-2">{categoryButton(null, "Alla")}{categoryButton("Aktie", "Aktier")}{categoryButton("Fond", "Fonder")}{categoryButton("Krypto", "Krypto")}</div>}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            {showFilter ? <input className="input max-w-sm" placeholder="Filtrera namn eller symbol…" value={filter} onChange={(event) => setFilter(event.target.value)} autoFocus /> : <span className="text-sm text-muted">{rows.length} instrument</span>}
            <div className="flex gap-2">
              <button className="btn !py-2" onClick={() => setShowFilter(!showFilter)}>{showFilter ? "Dölj filter" : "Filtrera"}</button>
              <button className="btn !py-2" onClick={() => setSort(sort === "utveckling" ? "namn" : sort === "namn" ? "pris" : "utveckling")}>Sortera: {sort}</button>
            </div>
          </div>
          {marketLoading ? <Skeleton lines={5} /> : <TableWrap><table className="tbl min-w-[720px]">
            <thead><tr><th>Namn</th><th>Symbol</th><th>Typ</th><th>Pris</th><th>Förändring</th><th>Trend</th><th>Bevaka</th></tr></thead>
            <tbody>{rows.map((asset) => <tr key={asset.symbol}>
              <td><Link href={`/market/${asset.symbol}`} className="font-medium text-ink hover:text-link">{asset.name}</Link></td><td>{asset.symbol}</td><td>{asset.type}</td><td>{fmtPrice(asset.price)}</td><td><Delta v={asset.change} /></td>
              <td><Sparkline values={makeSeries(asset.symbol, asset.price, asset.change || 0.5)} up={asset.change >= 0} /></td>
              <td><button className="btn !px-3 !py-1.5" onClick={() => toggleFavorite(asset.symbol)}>{favorites.includes(asset.symbol) ? "Följer ★" : "Följ ☆"}</button></td>
            </tr>)}{rows.length === 0 && <tr><td colSpan={7} className="text-muted">Inga instrument matchar filtret.</td></tr>}</tbody>
          </table></TableWrap>}
        </Card>

        <Card title="Sök svenska aktier" action={<span className="text-xs text-muted">DataCedar</span>}>
          <form onSubmit={searchStocks} className="flex flex-col gap-3 sm:flex-row">
            <input className="input" placeholder="Exempelvis Saab, Investor eller Volvo…" value={q} onChange={(event) => setQ(event.target.value)} />
            <button className="btn btn-green sm:w-40" disabled={searching || !q.trim()}>{searching ? "Söker…" : "Sök aktier"}</button>
          </form>
          {searchMsg && <p className="mt-3 text-sm text-muted">{searchMsg}</p>}
        </Card>
      </>}

      {activeTab === "Mina bevakningar" && <Card title="Mina bevakningar" action={<Link href="/market" className="text-sm text-link">Utforska marknaden</Link>}>
        {favoritesList.length ? quoteList(favoritesList) : <Empty title="Inga bevakningar ännu" text="Tryck på stjärnan vid ett värdepapper för att följa det här." href="/market" cta="Utforska marknaden" />}
      </Card>}

      {activeTab === "Nyheter" && <Card title="Nyheter"><Empty title="Nyhetsflödet är inte anslutet ännu" text="När en nyhetskälla kopplas in visas relevanta marknadsnyheter här." /></Card>}

      {activeTab === "Anteckningar" && <Card title="Mina anteckningar" action={<span className="text-xs text-muted">Sparas i den här webbläsaren</span>}>
        <form onSubmit={saveNote} className="flex flex-col gap-3 sm:flex-row">
          <input className="input" placeholder="Skriv en anteckning om marknaden…" value={noteText} onChange={(event) => setNoteText(event.target.value)} />
          <button className="btn btn-green sm:w-36" disabled={!noteText.trim()}>Spara anteckning</button>
        </form>
        {notes.length ? <div className="mt-4 divide-y divide-line">{notes.map((note) => <div key={note.id} className="flex items-start justify-between gap-4 py-3"><div><p>{note.text}</p><p className="mt-1 text-xs text-muted">{note.createdAt}</p></div><button className="btn !px-3 !py-1.5" onClick={() => deleteNote(note.id)}>Ta bort</button></div>)}</div> : <p className="mt-4 text-sm text-muted">Du har inga anteckningar ännu.</p>}
      </Card>}

      {activeTab === "Larm" && <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,.8fr)]">
        <Card title="Prisbevakningar">
          {alerts.length ? <div className="divide-y divide-line">{alerts.map((alert) => <div key={alert.id} className="flex items-center justify-between gap-3 py-3"><div><b>{alert.symbol}</b><p className="mt-1 text-sm text-muted">Larma när kursen {alert.dir === ">=" ? "är minst" : "är högst"} {fmtPrice(alert.level)}</p></div><button className="btn !px-3 !py-1.5" onClick={() => removeAlert(alert.id)}>Ta bort</button></div>)}</div> : <p className="text-sm text-muted">Du har inga prisbevakningar.</p>}
        </Card>
        <Card title="Skapa prisbevakning">
          <form onSubmit={createAlert} className="space-y-3">
            <label className="label" htmlFor="alert-symbol">Symbol</label><input id="alert-symbol" className="input" value={alertSymbol} onChange={(event) => setAlertSymbol(event.target.value)} placeholder="AAPL" />
            <label className="label" htmlFor="alert-direction">Villkor</label><select id="alert-direction" className="input" value={alertDirection} onChange={(event) => setAlertDirection(event.target.value as Alert["dir"])}><option value=">=">Kursen stiger till eller över</option><option value="<=">Kursen sjunker till eller under</option></select>
            <label className="label" htmlFor="alert-level">Kursnivå (SEK)</label><input id="alert-level" className="input" inputMode="decimal" value={alertLevel} onChange={(event) => setAlertLevel(event.target.value)} placeholder="Till exempel 2500" />
            <button className="btn btn-green w-full" disabled={!alertSymbol.trim() || !alertLevel.trim()}>Skapa larm</button>
          </form>
        </Card>
      </div>}
    </>
  );
}