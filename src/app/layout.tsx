import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { PreferencesProvider } from "@/components/PreferencesProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "GUARDIAN — Community Safety, By Design",
  description:
    "Verified nearby responder alerting, confidential incident reporting, trauma-informed support, prevention education, and audited case review — built around one unified membership.",
};

export const viewport: Viewport = {
  themeColor: "#0b2b22",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-[#f4f0e6] text-slate-900 antialiased">
        <AuthProvider>
          <PreferencesProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </PreferencesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
