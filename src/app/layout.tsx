import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import { InputModality } from "@/components/ui/InputModality";
import { ToastProvider } from "@/components/ui/Toast";
import { siteUrl } from "@/lib/supabase/env";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin", "latin-ext"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Filuza – Čuvaj svaku paru.", template: "%s · Filuza" },
  description: "Filuza je jednostavna aplikacija za praćenje prihoda, rashoda, budžeta i ponavljajućih troškova.",
  applicationName: "Filuza",
};

export const viewport: Viewport = {
  themeColor: "#F4F8F7",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bs" className={`${inter.variable} ${manrope.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <InputModality />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
