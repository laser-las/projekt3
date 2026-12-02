"use client";

import { useEffect, useState } from "react";
import { COMPETITIONS, type Competition } from "./catalog";

/** Tävlingar är exempeldata + lokala val (backend saknar tävlingar ännu). */
export function useCompetitions() {
  const [list, setList] = useState<Competition[]>(COMPETITIONS);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("vm_comps");
      const saved = raw ? JSON.parse(raw) as Competition[] : COMPETITIONS;
      // Tidigare versioner visade påhittade deltagarsiffror. Nollställ dem en gång.
      const hasResetDemo = localStorage.getItem("vm_comps_participants_v2") === "1";
      const next = hasResetDemo ? saved : saved.map((competition) => ({
        ...competition, participants: 0, joined: false, placement: undefined, ret: undefined, leader: undefined,
      }));
      setList(next);
      if (!hasResetDemo) {
        localStorage.setItem("vm_comps", JSON.stringify(next));
        localStorage.setItem("vm_comps_participants_v2", "1");
      }
    } catch { /* ignoreras */ }
  }, []);
  const save = (n: Competition[]) => { setList(n); try { localStorage.setItem("vm_comps", JSON.stringify(n)); } catch { /* ignoreras */ } };
  return {
    list,
    setJoined: (id: string, joined: boolean) => save(list.map((c) => (c.id === id ? { ...c, joined, participants: Math.max(0, c.participants + (joined ? 1 : -1)) } : c))),
    add: (c: Competition) => save([c, ...list]),
  };
}
