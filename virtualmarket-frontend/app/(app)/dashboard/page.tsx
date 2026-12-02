"use client";

import Link from "next/link";
import { AreaChart } from "@/components/charts";
import { Card, Delta, Empty, ErrorBox, Skeleton, TableWrap } from "@/components/ui";
import { useData } from "@/lib/data";
import { dateTime, pct, qty, signedMoney, tone } from "@/lib/format";
import { useSession } from "@/lib/session";

export default function Dashboard() {
  const { fmt, fmtPrice, favorites, settings } = useSession();
  const { stats, transactions, portfolioLoading, portfolioError, reloadPortfolio, assets, assetBySymbol, marketError } = useData();
  const favoritesList = favorites.map(assetBySymbol).filter((asset) => !!asset).slice(0, 4);
  const winners = [...assets].sort((a, b) => b.change - a.change).slice(0, 3);
  const losers = [...assets].sort((a, b) => a.change - b.change).slice(0, 3);
  const tape = [...winners.map((asset) => ({ asset, label: "Vinnare" })), ...losers.map((asset) => ({ asset, label: "Förlorare" }))];
  const value = (content: React.ReactNode) => portfolioLoading ? "…" : content;

  return (
    <>
      <section className="market-strip" aria-label="Marknadens största rörelser">
        <div className="market-strip-label"><span className="market-pulse" />Marknaden nu</div>
        <div className="market-tape">
          <div className="market-tape-track">
            {[...tape, ...tape].map(({ asset, label }, index) => (
              <Link key={`${asset.symbol}-${index}`} href={`/market/${asset.symbol}`} className="market-quote">
                <span className="text-muted">{label}</span><b>{asset.symbol}</b><strong className={tone(asset.change)}>{pct(asset.change)}</strong>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mb-6 mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-up">DIN MARKNADSÖVERSIKT</p>
          <h1 className="mt-1 text-4xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-2 text-sm text-muted">Följ din portfölj och marknadens viktigaste rörelser.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/market" className="btn btn-green !px-6 !py-3">Köp värdepapper</Link>
          <Link href="/portfolio" className="btn !px-6 !py-3">Min portfölj</Link>
        </div>
      </div>

      {portfolioError && <div className="card mb-4"><ErrorBox message={portfolioError} onRetry={reloadPortfolio} /></div>}

      <section className="dashboard-hero">
        <div className="dashboard-hero-main">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-sm text-muted">Totalt portföljvärde</p><p className="mt-2 text-4xl font-bold tracking-tight">{value(fmt(stats.total))}</p></div>
            <span className={`rounded-full px-3 py-1 text-sm font-bold ${stats.returnPct >= 0 ? "bg-up/15 text-up" : "bg-down/15 text-down"}`}>{value(pct(stats.returnPct))}</span>
          </div>
          <div className="mt-7 grid grid-cols-2 gap-5 border-t border-line pt-5 sm:grid-cols-3">
            <div><p className="text-xs uppercase tracking-wider text-muted">Vinst / förlust</p><p className={`mt-1 text-lg font-bold ${tone(stats.profit)}`}>{value(signedMoney(stats.profit, settings.currency))}</p></div>
            <div><p className="text-xs uppercase tracking-wider text-muted">Investerat</p><p className="mt-1 text-lg font-bold">{value(fmt(stats.invested))}</p></div>
            <div className="col-span-2 sm:col-span-1"><p className="text-xs uppercase tracking-wider text-muted">Tillgängligt saldo</p><p className="mt-1 text-lg font-bold">{value(fmt(stats.balance))}</p></div>
          </div>
        </div>
        <div className="dashboard-hero-side">
          <p className="text-sm font-semibold">Snabbåtgärder</p>
          <Link href="/market" className="quick-action"><span>K</span><div><b>Utforska marknaden</b><small>Aktier, fonder och krypto</small></div><i>›</i></Link>
          <Link href="/competitions" className="quick-action"><span>T</span><div><b>Tävlingar</b><small>0 deltagare just nu</small></div><i>›</i></Link>
          <Link href="/transactions" className="quick-action"><span>H</span><div><b>Historik</b><small>Se alla dina affärer</small></div><i>›</i></Link>
        </div>
      </section>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <Card title="Portföljens utveckling" action={<span className={`text-sm font-bold ${tone(stats.returnPct)}`}>{pct(stats.returnPct)}</span>}>
          <AreaChart values={stats.series} height={280} up={stats.returnPct >= 0} />
          <div className="mt-3 flex items-center justify-between text-xs text-muted"><span>Startvärde {fmt(stats.startCapital)}</span><span>Nu {fmt(stats.total)}</span></div>
        </Card>
        <Card title="Dina innehav" action={<Link href="/portfolio" className="text-sm text-link">Visa portfölj</Link>}>
          {portfolioLoading ? <Skeleton lines={4} /> : stats.rows.length === 0 ? <Empty title="Din portfölj är tom" text="Börja med att utforska marknaden." href="/market" cta="Köp värdepapper" /> : (
            <div className="space-y-1">{stats.rows.slice(0, 5).map((row) => (
              <Link key={row.holding.assetId} href={`/market/${row.holding.symbol}`} className="holding-row">
                <span className="holding-symbol">{row.holding.symbol.slice(0, 2)}</span><div className="min-w-0 flex-1"><b>{row.holding.symbol}</b><small>{qty(row.holding.quantity)} st</small></div><div className="text-right"><b>{fmt(row.value)}</b><small className={tone(row.dev)}>{pct(row.dev)}</small></div>
              </Link>
            ))}</div>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <Card title="Senaste transaktioner" action={<Link href="/transactions" className="text-sm text-link">Visa alla</Link>}>
          {portfolioLoading ? <Skeleton lines={3} /> : transactions.length === 0 ? <Empty title="Inga transaktioner ännu" text="Dina genomförda köp och försäljningar visas här." /> : (
            <TableWrap><table className="tbl"><thead><tr><th>Tillgång</th><th>Typ</th><th>Antal</th><th>Belopp</th><th>Tid</th></tr></thead><tbody>{transactions.slice(0, 5).map((transaction) => (
              <tr key={transaction.id}><td className="font-semibold">{transaction.assetSymbol}</td><td>{transaction.type}</td><td>{qty(transaction.quantity)}</td><td>{fmt(transaction.totalAmount)}</td><td>{dateTime(transaction.createdAt)}</td></tr>
            ))}</tbody></table></TableWrap>
          )}
        </Card>
        <Card title="Bevakningslista" action={<Link href="/favorites" className="text-sm text-link">Visa alla</Link>}>
          {favoritesList.length === 0 ? <Empty title="Inga bevakningar ännu" text="Följ värdepapper från marknadssidan." /> : <div className="space-y-1">{favoritesList.map((asset) => asset && (
            <Link key={asset.symbol} href={`/market/${asset.symbol}`} className="holding-row"><span className="holding-symbol">{asset.symbol.slice(0, 2)}</span><div className="min-w-0 flex-1"><b>{asset.symbol}</b><small>{asset.name}</small></div><div className="text-right"><b>{fmtPrice(asset.price)}</b><small className={tone(asset.change)}><Delta v={asset.change} /></small></div></Link>
          ))}</div>}
          {marketError && <p className="mt-3 text-xs text-muted">{marketError}</p>}
        </Card>
      </div>
    </>
  );
}
