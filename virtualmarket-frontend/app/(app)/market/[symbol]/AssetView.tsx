"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AreaChart } from "@/components/charts";
import { Card, Empty } from "@/components/ui";
import { api, post, type ApiAsset } from "@/lib/api";
import { useData } from "@/lib/data";
import { pct, qty, tone } from "@/lib/format";
import { makeSeries } from "@/lib/series";
import { useSession } from "@/lib/session";

const RANGES = [["1D", 24, 1], ["1V", 7, 4], ["1M", 30, 9], ["1Å", 52, 22]] as const;

export function AssetView({ symbol }: { symbol: string }) {
  const { user, favorites, toggleFavorite, fmt, fmtPrice } = useSession();
  const { assetBySymbol, stats, reloadMarket, reloadPortfolio } = useData();
  const asset = assetBySymbol(symbol);
  const [range, setRange] = useState(1);
  const [side, setSide] = useState<"Köp" | "Sälj">("Köp");
  const [purchaseMode, setPurchaseMode] = useState<"quantity" | "budget">("quantity");
  const [amount, setAmount] = useState("1");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const owned = stats.rows.find((r) => r.holding.symbol === symbol)?.holding.quantity ?? 0;
  const enteredAmount = Number(amount.replace(/[\s\u00a0]/g, "").replace(",", "."));
  const q = side === "Köp" && purchaseMode === "budget" && asset
    ? Math.floor((enteredAmount / asset.price) * 1_000_000) / 1_000_000
    : enteredAmount;
  const validQty = Number.isFinite(q) && q > 0;
  const cost = asset ? (validQty ? q * asset.price : 0) : 0;

  const series = useMemo(() => {
    if (!asset) return [];
    const [, n, mult] = RANGES[range];
    return makeSeries(`${symbol}-${range}`, asset.price, (asset.change || 0.8) * mult / 2, n);
  }, [asset, symbol, range]);

  if (!asset) return <Empty title="Tillgången hittades inte" text={`Det finns ingen tillgång med symbolen ${symbol}.`} href="/market" cta="Till marknaden" />;

  const absChange = asset.price - asset.price / (1 + asset.change / 100);
  const insufficient = side === "Köp" && validQty && cost > stats.balance;
  const tooMany = side === "Sälj" && validQty && q > owned;

  function review() {
    setDone(""); setError("");
    if (!asset) return;
    if (side === "Köp" && symbol === "AAPL" && !asset.live) {
      return setError("Väntar på Apples aktuella kurs. Försök igen om en liten stund.");
    }
    if (!validQty) return setError("Ange ett antal större än 0.");
    if (insufficient) return setError("Du har inte tillräckligt saldo för köpet.");
    if (tooMany) return setError(`Du äger bara ${qty(owned)} ${symbol}.`);
    setConfirming(true);
  }

  async function execute() {
    if (!user || !asset) return;
    setBusy(true); setError("");
    try {
      // Hitta (eller skapa) tillgången i backend för att få dess id.
      const list = await api<ApiAsset[]>("/assets");
      let ref = list.find((a) => a.symbol === asset.symbol);
      if (!ref) ref = await post<ApiAsset>("/assets", { name: asset.name, symbol: asset.symbol, type: asset.type });
      await post(`/portfolio/${side === "Köp" ? "buy" : "sell"}`, {
        userId: user.id, assetId: ref.id, quantity: q, currentPrice: asset.price,
      });
      await Promise.all([reloadPortfolio(), reloadMarket()]);
      setDone(`${side === "Köp" ? "Köpet" : "Försäljningen"} genomfördes: ${qty(q)} × ${asset.symbol}.`);
      setConfirming(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Transaktionen misslyckades.");
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  }

  const fav = favorites.includes(asset.symbol);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-bold leading-tight">{asset.name} <span className="ml-1 text-sm font-semibold text-muted">{asset.symbol} · {asset.type}</span></h1>
          <p className="mt-1 text-[28px] font-semibold">{fmtPrice(asset.price)} <span className={`text-sm font-normal ${tone(asset.change)}`}>{asset.change >= 0 ? "+" : "−"}{fmt(Math.abs(absChange), 2)} ({pct(asset.change)})</span></p>
        </div>
        <button className="btn !px-6 !py-3" onClick={() => toggleFavorite(asset.symbol)}>{fav ? "Ta bort från favoriter" : "Lägg till i favoriter"}</button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card title="Prisutveckling">
          <div className="mb-3 flex gap-2">
            {RANGES.map(([l], i) => <button key={l} className={`btn !px-5 ${range === i ? "btn-on" : ""}`} onClick={() => setRange(i)}>{l}</button>)}
          </div>
          <AreaChart values={series} height={280} up={series[series.length - 1] >= series[0]} />
          <p className="mt-3 text-sm text-muted">Information: {asset.info} Historiken är exempeldata.</p>
        </Card>

        <Card title="Köp / Sälj" className="self-start">
          <div className="mb-4 grid grid-cols-2 gap-3">
            <button className={`btn !py-3 ${side === "Köp" ? "btn-green" : ""}`} onClick={() => { setSide("Köp"); setAmount("1"); setConfirming(false); setError(""); }}>Köp</button>
            <button className={`btn !py-3 ${side === "Sälj" ? "btn-red" : ""}`} onClick={() => { setSide("Sälj"); setAmount("1"); setConfirming(false); setError(""); }}>Sälj</button>
          </div>
          {side === "Köp" && (
            <div className="mb-3 grid grid-cols-2 gap-2">
              <button type="button" className={`btn ${purchaseMode === "quantity" ? "btn-on" : ""}`} onClick={() => { setPurchaseMode("quantity"); setAmount(""); setConfirming(false); }}>Välj antal</button>
              <button type="button" className={`btn ${purchaseMode === "budget" ? "btn-on" : ""}`} onClick={() => { setPurchaseMode("budget"); setAmount(""); setConfirming(false); }}>Välj belopp</button>
            </div>
          )}
          <label className="label" htmlFor="qty">
            {side === "Köp" && purchaseMode === "budget" ? "Belopp att köpa för (kr)" : "Antal"}
          </label>
          <input
            id="qty"
            className="input"
            inputMode="decimal"
            min="0"
            step="any"
            placeholder={side === "Köp" && purchaseMode === "budget" ? "Till exempel 1 000" : "Till exempel 1"}
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setConfirming(false); setDone(""); }}
          />
          {side === "Köp" && purchaseMode === "budget" && validQty && (
            <p className="mt-2 text-sm text-muted">Du får {qty(q)} {asset.symbol} till nuvarande kurs.</p>
          )}
          <p className="mt-3 text-sm text-muted">Tillgängligt saldo: <b className="text-ink">{fmt(stats.balance)}</b></p>
          {side === "Sälj" && <p className="text-sm text-muted">Du äger: <b className="text-ink">{qty(owned)} {asset.symbol}</b></p>}
          <p className="mt-4 text-sm">{side === "Köp" ? "Beräknad kostnad" : "Beräknad intäkt"}</p>
          <p className="text-[28px] font-semibold">{fmt(cost)}</p>
          <button className={`btn mt-3 w-full !py-3 ${side === "Köp" ? "btn-green" : "btn-red"}`} onClick={review} disabled={busy}>Granska {side.toLowerCase()}</button>
          {(insufficient || tooMany) && !error && <p className="mt-3 text-sm text-down">{insufficient ? "Du har inte tillräckligt saldo för köpet." : `Du äger bara ${qty(owned)} ${symbol}.`}</p>}
          {error && <p role="alert" className="mt-3 text-sm text-down">{error}</p>}
          {done && <p role="status" className="mt-3 text-sm text-up">{done} <Link href="/transactions" className="link">Visa historik</Link></p>}
          {confirming && (
            <div className="mt-4 rounded-xl border border-line bg-inset p-4">
              <p className="font-semibold">Bekräfta {side.toLowerCase()}</p>
              <p className="mt-2 text-sm text-muted">{side} {qty(q)} × {asset.symbol} för {fmt(cost)}?</p>
              <div className="mt-4 flex gap-2.5">
                <button className="btn btn-green" onClick={execute} disabled={busy}>{busy ? "Genomför…" : "Bekräfta"}</button>
                <button className="btn" onClick={() => setConfirming(false)} disabled={busy}>Avbryt</button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
