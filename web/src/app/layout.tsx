import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProviders } from "@/components/app-providers";
import { AppFrame } from "@/components/app-frame";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "SafetyLoop — Inspecții și audituri",
  description:
    "Inspecții, audituri și raportare HSEQ, optimizate pentru mobil. Creezi liste de verificare, colectezi dovezi fără conexiune și închizi acțiunile corective.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "SafetyLoop",
    statusBarStyle: "black-translucent",
  },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0f766e" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1120" },
  ],
  width: "device-width",
  initialScale: 1,
  // Zoom stays enabled: disabling it is a WCAG 2.2 failure (PRD §7.3).
  maximumScale: 5,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Null while signed out; the login route renders without the app chrome.
  const session = await getSessionUser();
  const initialUser = session
    ? {
        id: session.id,
        name: session.name,
        email: session.email,
        username: session.username,
        role: session.role,
        avatarColor: session.avatarColor,
        mustChangePassword: session.mustChangePassword,
        orgName: session.org.name,
        orgLogo: session.org.logoText,
      }
    : null;

  return (
    <html lang="ro">
      <body className="min-h-dvh antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-white"
        >
          Sari la conținut
        </a>
        <AppProviders initialUser={initialUser}>
          <AppFrame>{children}</AppFrame>
        </AppProviders>
      </body>
    </html>
  );
}
