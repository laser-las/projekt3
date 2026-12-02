"use client";

import { useState } from "react";
import { Card, Empty, ErrorBox, PageHeader, Skeleton, TableWrap } from "@/components/ui";
import { useData } from "@/lib/data";
import { dateTime, qty } from "@/lib/format";
import { useSession } from "@/lib/session";

const FILTERS = ["Alla", "Köp", "Sälj", "Aktier", "Fonder", "Krypto"] as const;
const TYPE_OF: Record<string, string> = { Aktier: "Aktie", Fonder: "Fond", Krypto: "Krypto" };

export default function Transactions() {
  const { fmt, fmtPrice } = useSession();
  const { transactions, portfolioLoading, portfolioError, reloadPortfolio, assetBySymbol } = useData();
  const [f, setF] = useState<(typeof FILTERS)[number]>("Alla");

  const rows = transactions.filter((t) => {
    if (f === "Alla") return true;
    if (f === "Köp" || f === "Sälj") return t.type === f;
    return (assetBySymbol(t.assetSymbol)?.type ?? "Aktie") === TYPE_OF[f];
  });

  return (
    <>
      <PageHeader title="Mina transaktioner" />
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((x) => <button key={x} className={`btn ${f === x ? "btn-on" : ""}`} onClick={() => setF(x)}>{x}</button>)}
      </div>
      <Card title="Historik">
        {portfolioError ? <ErrorBox message={portfolioError} onRetry={reloadPortfolio} />
          : portfolioLoading ? <Skeleton lines={4} />
          : rows.length === 0 ? <Empty title="Inga transaktioner" text="Dina affärer visas här efter första köpet." href="/market" cta="Utforska marknaden" />
          : (
            <TableWrap><table className="tbl">
              <thead><tr><th>Tillgång</th><th>Typ</th><th>Antal</th><th>Pris</th><th>Totalt</th><th>Datum och tid</th></tr></thead>
              <tbody>{rows.map((t) => (
                <tr key={t.id}><td>{t.assetSymbol}</td><td>{t.type}</td><td>{qty(t.quantity)}</td>
                  <td>{fmtPrice(t.price)}</td><td>{fmt(t.totalAmount)}</td><td>{dateTime(t.createdAt)}</td></tr>
              ))}</tbody>
            </table></TableWrap>
          )}
      </Card>
    </>
  );
}
