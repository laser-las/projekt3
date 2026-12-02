// Deterministiska exempelserier (inga historiska kurser finns i backend ännu).
function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** Serie som slutar på `end` och rör sig i riktning mot `changePct` över perioden. */
export function makeSeries(seed: string, end: number, changePct: number, n = 7) {
  const r = rng(seed);
  const safe = Math.max(changePct, -90); // undvik division med ~0
  const start = end / (1 + safe / 100);
  const vol = Math.max(Math.abs(changePct), 1) / 100;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const noise = (r() - 0.5) * vol * 0.9 * Math.sin(Math.PI * t + 0.2);
    out.push((start + (end - start) * t) * (1 + noise));
  }
  out[n - 1] = end;
  return out;
}
