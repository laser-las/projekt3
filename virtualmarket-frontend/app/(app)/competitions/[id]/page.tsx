import { Suspense } from "react";
import { CompetitionView } from "./CompetitionView";

export default function CompetitionPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Laddar…</p>}>
      {params.then(({ id }) => <CompetitionView id={id} />)}
    </Suspense>
  );
}
