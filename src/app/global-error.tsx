"use client";

/** Posljednja linija odbrane: greška u root layoutu. Mora imati vlastiti <html>. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="bs">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, background: "#f4f8f7", color: "#10201c" }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 22, margin: 0 }}>Nešto je pošlo po zlu</h1>
          <p style={{ color: "#4a5c57" }}>Osvježi stranicu ili pokušaj ponovo za trenutak.</p>
          <button
            onClick={reset}
            style={{ marginTop: 12, height: 44, padding: "0 20px", borderRadius: 10, border: 0, background: "#0f766e", color: "#fff", fontWeight: 600, cursor: "pointer" }}
          >
            Pokušaj ponovo
          </button>
        </div>
      </body>
    </html>
  );
}
