"use client";

import { Card, Delta, PageHeader, TableWrap } from "@/components/ui";
import { GLOBAL_BOARD } from "@/lib/catalog";
import { useSession } from "@/lib/session";

export default function Leaderboard() {
  const { fmt } = useSession();
  return (
    <>
      <PageHeader title="Topplista" subtitle="Rangordnad efter procentuell avkastning för rättvis jämförelse. (Exempeldata)" />
      <Card title="Global topplista"><TableWrap><table className="tbl">
        <thead><tr><th>#</th><th /><th>Användare</th><th>Portföljvärde</th><th>Avkastning</th></tr></thead>
        <tbody>{GLOBAL_BOARD.map((r) => (
          <tr key={r.rank}><td>{r.rank}</td>
            <td><span className="flex h-9 w-9 items-center justify-center rounded-full bg-chip text-xs">{r.user.slice(0, 2).toUpperCase()}</span></td>
            <td>{r.user}</td><td>{fmt(r.value)}</td><td><Delta v={r.ret} /></td></tr>
        ))}</tbody>
      </table></TableWrap></Card>
    </>
  );
}
