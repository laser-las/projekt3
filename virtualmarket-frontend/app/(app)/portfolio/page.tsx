"use client";

import Link from "next/link";
import { useState } from "react";
import { AreaChart, Donut, Sparkline } from "@/components/charts";
import { Card, Delta, Empty, ErrorBox, PageHeader, Skeleton, TableWrap } from "@/components/ui";
import { useData } from "@/lib/data";
import { dateTime, pct, qty, signedMoney, tone } from "@/lib/format";
import { useSession } from "@/lib/session";

type PortfolioTab = "Översikt" | "Innehav" | "Ordrar" | "Transaktioner" | "Analys" | "Kalender" | "Mer";
type HoldingCategory = "Alla" | "Aktier" | "Fonder" | "Krypto";
type ChartRange = "Idag" | "1 vecka" | "1 månad" | "Sedan start" | "1 år";

const TABS: PortfolioTab[] = ["Översikt", "Innehav", "Ordrar", "Transaktioner", "Analys", "Kalender", "Mer"];
const CATEGORIES: HoldingCategory[] = ["Alla", "Aktier", "Fonder", "Krypto"];
const CHART_RANGES: ChartRange[] = ["Idag", "1 vecka", "1 månad", "Sedan start", "1 år"];
const RANGE_DURATION: Record<Exclude<ChartRange, "Sedan start">, number> = {
  Idag: 24 * 60 * 60 * 1000,
  "1 vecka": 7 * 24 * 60 * 60 * 1000,
  "1 månad": 30 * 24 * 60 * 60 * 1000,
  "1 år": 365 * 24 * 60 * 60 * 1000,
};
const TYPE_BY_CATEGORY: Record<Exclude<HoldingCategory, "Alla">, string> = {
  Aktier: "Aktie",
  Fonder: "Fond",
  Krypto: "Krypto",
};

export default function Portfolio() {
  const { fmt, fmtPrice, settings } = useSession();
  const { stats, transactions, portfolioLoading, portfolioError, reloadPortfolio, portfolioHistory } = useData();
  const [activeTab, setActiveTab] = useState<PortfolioTab>("Översikt");
  const [category, setCategory] = useState<HoldingCategory>("Alla");
  const [chartRange, setChartRange] = useState<ChartRange>("Idag");
  const total = stats.holdingsValue || 1;
  const parts = [
    { label: "Aktier", value: stats.byType.Aktie, color: "#2dbf88" },
    { label: "Fonder", value: stats.byType.Fond, color: "#4a90ff" },
    { label: "Krypto", value: stats.byType.Krypto, color: "#b36ee8" },
  ];
  const filteredRows = stats.rows.filter((row) => {
    if (category === "Alla") return true;
    return (row.asset?.type ?? "Aktie") === TYPE_BY_CATEGORY[category];
  });
  const rangeStart = chartRange === "Sedan start" ? 0 : Date.now() - RANGE_DURATION[chartRange];
  const periodHistory = portfolioHistory.filter((point) => point.at >= rangeStart);
  const chartValues = chartRange === "Idag"
    ? [Math.max(0, stats.total - stats.dailyProfit), stats.total]
    : chartRange === "Sedan start"
      ? [stats.startCapital, ...portfolioHistory.map((point) => point.total), stats.total]
      : periodHistory.length >= 2 ? periodHistory.map((point) => point.total) : [];
  const rangeReturn = chartValues.length >= 2 && chartValues[0] !== 0
    ? ((chartValues.at(-1)! / chartValues[0]) - 1) * 100
    : chartRange === "Idag" ? stats.dailyReturnPct : chartRange === "Sedan start" ? stats.returnPct : null;
  const miniHistory = portfolioHistory.slice(-24).map((point) => point.total);

  function holdingsTable(rows = filteredRows) {
    if (portfolioLoading) return <div className="p-5"><Skeleton lines={4} /></div>;
    if (portfolioError) return <div className="p-5"><ErrorBox message={portfolioError} onRetry={reloadPortfolio} /></div>;
    if (rows.length === 0) return <div className="px-5 py-2"><Empty title="Inga innehav här" text="Köp värdepapper för att följa dem i din portfölj." href="/market" cta="Utforska marknaden" /></div>;

    return (
      <TableWrap><table className="tbl">
        <thead><tr><th>Värdepapper</th><th>Antal</th><th>Snittpris</th><th className="text-right">Värde</th><th className="text-right">Utveckling</th></tr></thead>
        <tbody>{rows.map((row) => (
          <tr key={row.holding.assetId}>
            <td><Link href={`/market/${row.holding.symbol}`} className="flex items-center gap-3 hover:text-link">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-chip text-xs font-bold text-up">{row.holding.symbol.slice(0, 2)}</span>
              <span><b className="block text-ink">{row.holding.name}</b><small className="text-muted">{row.holding.symbol}</small></span>
            </Link></td>
            <td>{qty(row.holding.quantity)}</td>
            <td>{fmtPrice(row.holding.averagePurchasePrice)}</td>
            <td className="text-right font-semibold text-ink">{fmt(row.value)}</td>
            <td className="text-right"><Delta v={row.dev} /></td>
          </tr>
        ))}</tbody>
      </table></TableWrap>
    );
  }

  function categoryTabs() {
    return <div className="flex gap-2 overflow-x-auto pb-4">{CATEGORIES.map((item) => (
      <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={`btn shrink-0 !px-3 !py-2 ${category === item ? "btn-on" : ""}`}>{item}</button>
    ))}</div>;
  }

  function allocationCard() {
    return (
      <Card title="Fördelning" action={<span className="text-xs text-muted">Efter tillgångsslag</span>}>
        {stats.holdingsValue > 0 ? <>
          <div className="py-1"><Donut parts={parts} trackColor="#232a33" /></div>
          <div className="space-y-3">{parts.map((part) => (
            <div key={part.label} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 text-muted"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: part.color }} />{part.label}</span>
              <span className="text-right font-semibold">{Math.round((part.value / total) * 100)} % <span className="font-normal text-muted">· {fmt(part.value)}</span></span>
            </div>
          ))}</div>
        </> : <p className="text-sm text-muted">Fördelningen visas när du har innehav.</p>}
      </Card>
    );
  }

  function transactionsTable() {
    if (portfolioLoading) return <Skeleton lines={4} />;
    if (portfolioError) return <ErrorBox message={portfolioError} onRetry={reloadPortfolio} />;
    if (transactions.length === 0) return <Empty title="Inga transaktioner ännu" text="Dina köp och försäljningar visas här." href="/market" cta="Utforska marknaden" />;
    return <TableWrap><table className="tbl"><thead><tr><th>Värdepapper</th><th>Typ</th><th>Antal</th><th>Pris</th><th>Totalt</th><th>Datum</th></tr></thead><tbody>
      {transactions.map((transaction) => <tr key={transaction.id}><td className="font-semibold text-ink">{transaction.assetSymbol}</td><td>{transaction.type}</td><td>{qty(transaction.quantity)}</td><td>{fmtPrice(transaction.price)}</td><td>{fmt(transaction.totalAmount)}</td><td>{dateTime(transaction.createdAt)}</td></tr>)}
    </tbody></table></TableWrap>;
  }

  return (
    <>
      <PageHeader title="Min ekonomi" subtitle="Överblick över värde, innehav och aktivitet." actions={<Link href="/market" className="btn btn-green">Köp värdepapper</Link>} />

      <nav className="mb-4 flex gap-1 overflow-x-auto border-b border-line" role="tablist" aria-label="Min ekonomi">
        {TABS.map((tab) => <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} onClick={() => setActiveTab(tab)}
          className={`shrink-0 border-b-2 px-3 py-3 text-sm transition ${activeTab === tab ? "border-up font-semibold text-ink" : "border-transparent text-muted hover:text-ink"}`}>
          {tab}
        </button>)}
      </nav>

      {portfolioError && <div className="card mb-4"><ErrorBox message={portfolioError} onRetry={reloadPortfolio} /></div>}

      <section className="card mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5 lg:grid-cols-[1.25fr_1fr_1.15fr_1fr_190px] lg:items-center">
        <div><p className="text-sm text-muted">Totalt värde</p><p className="mt-1 text-[26px] font-semibold leading-tight">{portfolioLoading ? "…" : fmt(stats.total)}</p></div>
        <div><p className="text-sm text-muted">Tillgängligt för köp</p><p className="mt-1 text-xl font-semibold">{portfolioLoading ? "…" : fmt(stats.balance)}</p></div>
        <div><p className="text-sm text-muted">Innehav idag</p><p className={`mt-1 text-xl font-semibold ${tone(stats.dailyReturnPct)}`}>{portfolioLoading ? "…" : pct(stats.dailyReturnPct)}</p><p className="text-xs text-muted">{signedMoney(stats.dailyProfit, settings.currency)}</p></div>
        <div><p className="text-sm text-muted">Sedan start</p><p className={`mt-1 text-xl font-semibold ${tone(stats.returnPct)}`}>{portfolioLoading ? "…" : pct(stats.returnPct)}</p><p className="text-xs text-muted">{signedMoney(stats.profit, settings.currency)}</p></div>
        <div className="col-span-2 flex items-center justify-between gap-3 sm:col-span-4 lg:col-span-1 lg:block">
          <p className="text-sm text-muted">Värdeutveckling</p>
          {!portfolioLoading && <Sparkline values={miniHistory.length >= 2 ? miniHistory : [stats.total, stats.total]} up={(miniHistory.at(-1) ?? stats.total) >= (miniHistory[0] ?? stats.total)} width={180} height={48} />}
        </div>
      </section>

      {activeTab === "Översikt" && <>
        <Card title="Portföljens utveckling" action={<span className={`text-sm font-semibold ${tone(rangeReturn ?? 0)}`}>{rangeReturn === null ? "Samlar historik" : pct(rangeReturn)}</span>}>
          <div className="mb-4 flex gap-2 overflow-x-auto">{CHART_RANGES.map((range) => <button key={range} type="button" aria-pressed={chartRange === range} onClick={() => setChartRange(range)} className={`btn shrink-0 !px-3 !py-2 ${chartRange === range ? "btn-on" : ""}`}>{range}</button>)}</div>
          {chartValues.length >= 2 ? <AreaChart values={chartValues} height={200} up={(chartValues.at(-1) ?? 0) >= (chartValues[0] ?? 0)} />
            : <div className="flex h-[200px] items-center justify-center rounded-xl border border-dashed border-line text-center text-sm text-muted">Historik för den här perioden samlas medan appen är öppen.<br />Kurvan fylls på automatiskt.</div>}
          <div className="mt-3 flex justify-between text-xs text-muted"><span>{chartRange === "Sedan start" ? "Startkapital" : chartRange}</span><span>Nu {fmt(stats.total)}</span></div>
          <p className="mt-3 text-xs text-muted">Dagens förändring bygger på innehavens dagliga marknadsrörelse. ”Sedan start” är den totala utvecklingen från startkapitalet, inte dagens rörelse. Historik för vecka, månad och år sparas från och med nu.</p>
        </Card>
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(280px,.9fr)]">
        <Card title="Sparande" action={<button className="text-sm text-link" onClick={() => setActiveTab("Innehav")}>Visa alla innehav →</button>}>
          {portfolioLoading ? <Skeleton lines={4} /> : stats.rows.length === 0 ? <Empty title="Portföljen är tom" text="Börja med att köpa ditt första värdepapper." href="/market" cta="Utforska marknaden" /> : <>
            <div className="mb-4 flex items-center justify-between text-sm text-muted"><span>{stats.rows.length} innehav</span><span>Värde {fmt(stats.holdingsValue)}</span></div>
            {holdingsTable(stats.rows.slice(0, 6))}
          </>}
        </Card>
        <div className="grid gap-4">
          {allocationCard()}
          <Card title="Snabbval">
            <div className="grid grid-cols-2 gap-2"><Link href="/market" className="btn btn-green">Köp värdepapper</Link><button className="btn" onClick={() => setActiveTab("Transaktioner")}>Transaktioner</button></div>
          </Card>
        </div>
        </div>
      </>}

      {activeTab === "Innehav" && <Card title="Innehav" action={<span className="text-sm text-muted">Totalt {fmt(stats.holdingsValue)}</span>}>
        {categoryTabs()}
        {holdingsTable()}
      </Card>}

      {activeTab === "Ordrar" && <Card title="Ordrar"><Empty title="Inga öppna ordrar" text="Köp och försäljningar i Virtual Market genomförs direkt. Öppna ordrar visas här om orderhantering läggs till." href="/market" cta="Gå till marknaden" /></Card>}

      {activeTab === "Transaktioner" && <Card title="Transaktioner">{transactionsTable()}</Card>}

      {activeTab === "Analys" && <div className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,.9fr)]">
        <Card title={`Portföljens utveckling · ${chartRange}`} action={<span className={`text-sm font-semibold ${tone(rangeReturn ?? 0)}`}>{rangeReturn === null ? "Samlar historik" : pct(rangeReturn)}</span>}>
          {chartValues.length >= 2 ? <AreaChart values={chartValues} height={250} up={(chartValues.at(-1) ?? 0) >= (chartValues[0] ?? 0)} />
            : <div className="flex h-[250px] items-center justify-center rounded-xl border border-dashed border-line text-center text-sm text-muted">Historik för den här perioden samlas medan appen är öppen.</div>}
          <div className="mt-3 flex justify-between text-xs text-muted"><span>{chartRange === "Sedan start" ? "Startkapital" : chartRange}</span><span>Nu {fmt(stats.total)}</span></div>
          <p className="mt-3 text-xs text-muted">Historik sparas lokalt varje minut medan appen är öppen.</p>
        </Card>
        <div className="grid gap-4">{allocationCard()}<Card title="Nyckeltal"><div className="space-y-3 text-sm"><div className="flex justify-between"><span className="text-muted">Investerat</span><b>{fmt(stats.invested)}</b></div><div className="flex justify-between"><span className="text-muted">Portföljvärde</span><b>{fmt(stats.total)}</b></div><div className="flex justify-between"><span className="text-muted">Vinst / förlust</span><b className={tone(stats.profit)}>{signedMoney(stats.profit, settings.currency)}</b></div></div></Card></div>
      </div>}

      {activeTab === "Kalender" && <Card title="Kalender"><Empty title="Kalendern är tom" text="Kommande rapporter och marknadshändelser kan visas här när kalenderdata kopplas in." /></Card>}

      {activeTab === "Mer" && <Card title="Fler delar av Virtual Market">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { href: "/favorites", title: "Bevakningar", text: "Följ dina favoritvärdepapper." },
            { href: "/competitions", title: "Tävlingar", text: "Delta i portföljutmaningar." },
            { href: "/leaderboard", title: "Topplista", text: "Jämför resultat med andra." },
          ].map((item) => <Link key={item.href} href={item.href} className="rounded-xl border border-line bg-inset p-4 transition hover:border-up/50 hover:bg-chip">
            <span className="font-semibold text-ink">{item.title}</span><span className="mt-1 block text-sm text-muted">{item.text}</span>
          </Link>)}
        </div>
      </Card>}
    </>
  );
}