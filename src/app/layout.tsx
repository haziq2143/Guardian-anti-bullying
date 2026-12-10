import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { PreferencesProvider } from "@/components/PreferencesProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { DiscreetSafetyControls } from "@/components/DiscreetSafetyControls";
import { GlobalEmergencyAlertBanner } from "@/components/GlobalEmergencyAlertBanner";
import { PwaRegistrar } from "@/components/PwaRegistrar";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "GUARDIAN — Community Safety, By Design",
  description:
    "Verified nearby responder alerting, confidential incident reporting, trauma-informed support, prevention education, and audited case review — built around one unified membership.",
};

export const viewport: Viewport = {
  themeColor: "#b9dceb",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={jakarta.variable} data-scroll-behavior="smooth">
      <body className="flex min-h-screen flex-col bg-[#fff9f0] text-slate-900 antialiased">
        <a
          href="#main-content"
          className="sr-only rounded-lg bg-[#426477] px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100]"
        >
          Skip to content
        </a>
        <AuthProvider>
          <PreferencesProvider>
            <PwaRegistrar />
            <GlobalEmergencyAlertBanner />
            <Navbar />
            <main id="main-content" tabIndex={-1} className="flex-1">
              {children}
            </main>
            <Footer />
            <DiscreetSafetyControls />
          </PreferencesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
