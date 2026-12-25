import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-6 text-center">
      <div>
        <Link href="/" className="inline-block">
          <Logo size={40} textSize={26} />
        </Link>
        <p className="mt-10 font-display text-[64px] leading-none font-extrabold tracking-[-0.04em] text-heading">404</p>
        <h1 className="mt-3 text-[20px] font-semibold text-ink">Stranica ne postoji</h1>
        <p className="mt-2 text-[15px] text-ink-2">Link je možda pogrešan ili je stranica premještena.</p>
        <Link
          href="/dashboard"
          className="mt-7 inline-flex h-11 items-center rounded-control bg-primary px-5 text-[15px] font-semibold text-white hover:bg-primary-hover"
        >
          Nazad u aplikaciju
        </Link>
      </div>
    </main>
  );
}
