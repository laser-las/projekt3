"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthCard } from "@/components/ui";

export default function RegisterPage() {
  const router = useRouter();
  const [f, setF] = useState({ username: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (f.password.length < 8) return setError("Lösenordet måste vara minst 8 tecken.");
    if (f.password !== f.confirm) return setError("Lösenorden matchar inte.");
    setError("");
    // Kontot skapas efter att startkapital valts (nästa steg).
    sessionStorage.setItem("vm_pending", JSON.stringify({ username: f.username.trim(), email: f.email.trim(), password: f.password }));
    router.push("/onboarding");
  }

  return (
    <AuthCard title="Skapa konto" subtitle="Börja handla med virtuella pengar.">
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label" htmlFor="u">Användarnamn</label><input id="u" required maxLength={50} className="input" value={f.username} onChange={set("username")} autoComplete="username" /></div>
        <div><label className="label" htmlFor="e">E-post</label><input id="e" type="email" required className="input" value={f.email} onChange={set("email")} autoComplete="email" /></div>
        <div><label className="label" htmlFor="p">Lösenord</label><input id="p" type="password" required className="input" value={f.password} onChange={set("password")} autoComplete="new-password" /></div>
        <div><label className="label" htmlFor="c">Bekräfta lösenord</label><input id="c" type="password" required className="input" value={f.confirm} onChange={set("confirm")} autoComplete="new-password" /></div>
        <button className="btn btn-green w-full !py-3">Skapa konto</button>
        <p className="text-sm text-muted">Har du konto? <Link href="/login" className="link">Logga in</Link></p>
        {error && <p role="alert" className="text-sm text-down">{error}</p>}
      </form>
    </AuthCard>
  );
}
