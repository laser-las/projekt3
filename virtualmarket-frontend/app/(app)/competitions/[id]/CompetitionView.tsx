"use client";

import { useRouter } from "next/navigation";
import { Card, Delta, Empty, PageHeader, Stat, TableWrap } from "@/components/ui";
import { COMP_BOARD } from "@/lib/catalog";
import { useCompetitions } from "@/lib/competitions";
import { pct, tone } from "@/lib/format";
import { useSession } from "@/lib/session";

export function CompetitionView({ id }: { id: string }) {
  const { list, setJoined } = useCompetitions();
  const { fmt, user } = useSession();
  const router = useRouter();
  const c = list.find((x) => x.id === id);
  if (!c) return <Empty title="Tävlingen hittades inte" text="Den kan ha tagits bort." href="/competitions" cta="Till tävlingar" />;

  const board = c.participants > 0 ? COMP_BOARD.map((r) => (r.user === "anna" && user ? { ...r, user: user.username } : r)) : [];
  return (
    <>
      <PageHeader title={c.name} subtitle={`${c.participants} deltagare · ${c.start} – ${c.end} · ${c.isPrivate ? "Privat" : "Öppen"}`}
        actions={c.joined && <button className="btn btn-red !py-3" onClick={() => { setJoined(c.id, false); router.push("/competitions"); }}>Lämna tävling</button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Din placering" value={c.placement ?? "–"} />
        <Stat label="Din avkastning" value={pct(c.ret ?? 0)} color={tone(c.ret ?? 0)} />
        <Stat label="Dagar kvar" value={c.daysLeft ?? "–"} />
        <Stat label="Vinnare just nu" value={pct(c.leader ?? 0)} color="text-up" />
      </div>
      <Card title="Topplista" className="mt-4"><TableWrap><table className="tbl">
        <thead><tr><th>#</th><th>Användare</th><th>Portföljvärde</th><th>Avkastning</th></tr></thead>
        <tbody>{board.map((r) => <tr key={r.rank}><td>{r.rank}</td><td>{r.user}</td><td>{fmt(r.value)}</td><td><Delta v={r.ret} /></td></tr>)}</tbody>
      </table></TableWrap></Card>
    </>
  );
}
