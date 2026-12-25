const STRENGTH = [
  { label: "Slaba", color: "var(--color-expense)" },
  { label: "Osrednja", color: "#E6AA4E" },
  { label: "Dobra", color: "#4CBF7A" },
  { label: "Odlična", color: "var(--color-income)" },
] as const;

/** Jačina lozinke 1–4 (0 za prazan unos). */
export function passwordStrength(pw: string): 0 | 1 | 2 | 3 | 4 {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s += 1;
  if (pw.length >= 12) s += 1;
  if (/[a-zčćžšđ]/.test(pw) && /[A-ZČĆŽŠĐ]/.test(pw)) s += 1;
  const digit = /\d/.test(pw);
  const special = /[^A-Za-z0-9čćžšđČĆŽŠĐ\s]/.test(pw);
  if (digit && special) s += 1;
  else if (digit) s += 0.5;
  return Math.min(4, Math.max(1, Math.round(s))) as 1 | 2 | 3 | 4;
}

/** Četiri crtice i oznaka jačine lozinke (registracija, nova lozinka). */
export function StrengthMeter({ password }: { password: string }) {
  const score = passwordStrength(password);
  const level = score > 0 ? STRENGTH[score - 1] : null;
  return (
    <div className="mt-2.5 flex h-[18px] items-center gap-3">
      <div aria-hidden="true" className="flex flex-1 gap-1.5">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="h-1.5 flex-1 rounded-full bg-divider transition-colors duration-200"
            style={level && i <= score ? { background: level.color } : undefined}
          />
        ))}
      </div>
      <span aria-live="polite" className="min-w-[66px] text-right text-[12.5px] leading-[18px] font-semibold text-ink-2">
        {level && (
          <>
            <span className="sr-only">Jačina lozinke: </span>
            {level.label}
          </>
        )}
      </span>
    </div>
  );
}
