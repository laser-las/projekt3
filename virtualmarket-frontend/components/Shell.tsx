"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "@/lib/session";
import { useData } from "@/lib/data";

const NAV = [
  { href: "/dashboard", label: "Just nu" },
  { href: "/portfolio", label: "Min ekonomi" },
  { href: "/market", label: "Marknaden" },
  { href: "/settings", label: "Profil" },
];

const initials = (name: string) => name.slice(0, 2).toUpperCase();

function Search() {
  const { assets } = useData();
  const { fmtPrice } = useSession();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return assets.filter((a) => a.name.toLowerCase().includes(s) || a.symbol.toLowerCase().includes(s)).slice(0, 6);
  }, [q, assets]);

  return (
    <div className="relative min-w-0 flex-1">
      <input className="input" placeholder="Sök aktier, fonder, krypto" value={q} aria-label="Sök tillgång"
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => { if (e.key === "Enter" && hits[0]) { router.push(`/market/${hits[0].symbol}`); setQ(""); } }} />
      {open && q.trim() && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-line bg-panel shadow-xl">
          {hits.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted">Inga träffar. Sök svenska aktier under Marknad.</p>
          ) : hits.map((a) => (
            <Link key={a.symbol} href={`/market/${a.symbol}`} onClick={() => setQ("")}
              className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-chip">
              <span>{a.name} <span className="text-muted">{a.symbol}</span></span>
              <span className="text-muted">{fmtPrice(a.price)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { ready, user, logout, fmt } = useSession();
  const { portfolio } = useData();
  const path = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);

  useEffect(() => { if (ready && !user) router.replace("/login"); }, [ready, user, router]);
  useEffect(() => { setMenu(false); }, [path]);

  if (!ready || !user) return <div className="p-8 text-sm text-muted">Laddar…</div>;

  const sidebar = (
    <>
      <div className="px-6 pb-5 pt-6 text-xl font-bold">Virtual Market</div>
      <nav className="flex-1 space-y-1 px-3">
        {NAV.map((n) => {
          const active = path === n.href || path.startsWith(n.href + "/");
          return (
            <Link key={n.href} href={n.href}
              className={`block rounded-xl px-3.5 py-2.5 text-[15px] transition ${active ? "bg-chip/70 text-ink" : "text-muted hover:bg-chip/40 hover:text-ink"}`}>
              {n.label}
            </Link>
          );
        })}
      </nav>
      <div className="flex items-center gap-3 border-t border-line px-5 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-chip text-sm">{initials(user.username)}</div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{user.username}</p>
          <button className="text-xs text-muted hover:text-ink" onClick={() => { logout(); router.replace("/login"); }}>Demo-konto · Logga ut</button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen md:pl-[236px]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[236px] flex-col border-r border-line bg-side md:flex">{sidebar}</aside>
      {menu && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setMenu(false)}>
          <aside className="flex h-full w-[260px] flex-col border-r border-line bg-side" onClick={(e) => e.stopPropagation()}>{sidebar}</aside>
        </div>
      )}
      <div className="mx-auto max-w-[1180px] px-4 py-5 md:px-6">
        <header className="mb-6 flex items-center gap-3">
          <button className="btn md:hidden" aria-label="Meny" onClick={() => setMenu(true)}>☰</button>
          <Search />
          <Link href="/notifications" className="btn h-11 w-11 shrink-0 !px-0" aria-label="Notifikationer">!</Link>
          <div className="hidden shrink-0 rounded-xl border border-line bg-side px-4 py-2 sm:block">
            <p className="text-xs text-muted">Virtuellt saldo</p>
            <p className="text-sm font-bold">{portfolio ? fmt(portfolio.balance) : "–"}</p>
          </div>
          <Link href="/settings" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-chip text-sm">{initials(user.username)}</Link>
        </header>
        {children}
      </div>
    </div>
  );
}

