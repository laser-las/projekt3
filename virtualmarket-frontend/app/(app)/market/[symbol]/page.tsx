import { Suspense } from "react";
import { AssetView } from "./AssetView";

export default function AssetPage({ params }: { params: Promise<{ symbol: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Laddar…</p>}>
      {params.then(({ symbol }) => <AssetView symbol={decodeURIComponent(symbol)} />)}
    </Suspense>
  );
}
