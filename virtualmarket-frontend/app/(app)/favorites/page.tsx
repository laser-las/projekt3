"use client";

import Link from "next/link";
import { Sparkline } from "@/components/charts";
import { Delta, Empty, PageHeader } from "@/components/ui";
import { useData } from "@/lib/data";
import { makeSeries } from "@/lib/series";
import { useSession } from "@/lib/session";

export default function Favorites() {
  const { favorites, toggleFavorite, fmtPrice } = useSession();
  const { assetBySymbol } = useData();
  const list = favorites.map(assetBySymbol).filter((a) => !!a);

  return (
    <>
      <PageHeader title="Favoriter" actions={<Link href="/market" className="btn !px-6 !py-3">Lägg till tillgång</Link>} />
      {list.length === 0 ? (
        <div className="card"><Empty title="Inga favoriter" text="Tryck på Följ i Marknad." href="/market" cta="Utforska marknaden" /></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((a) => a && (
            <div key={a.symbol} className="card">
              <Link href={`/market/${a.symbol}`} className="font-semibold hover:underline">{a.name} <span className="text-xs text-muted">{a.symbol}</span></Link>
              <p className="mt-4 text-[28px] font-semibold">{fmtPrice(a.price)}</p>
              <p className="text-sm"><Delta v={a.change} /></p>
              <div className="my-3"><Sparkline values={makeSeries(a.symbol, a.price, a.change || 0.5)} up={a.change >= 0} width={300} height={40} /></div>
              <button className="btn" onClick={() => toggleFavorite(a.symbol)}>Ta bort</button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
