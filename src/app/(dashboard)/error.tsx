"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

/** Error boundary za ekrane aplikacije – greška jednog ekrana ne ruši navigaciju. */
export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="rounded-card border border-border bg-surface">
      <EmptyState
        icon="circle-alert"
        title="Ekran se nije mogao učitati"
        text="Provjeri internet vezu i pokušaj ponovo. Ako se greška ponavlja, provjeri da li su SQL migracije pokrenute u Supabaseu."
        action={<Button onClick={reset}>Pokušaj ponovo</Button>}
      />
    </div>
  );
}
