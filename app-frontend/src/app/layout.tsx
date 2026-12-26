import type { Metadata } from "next";
import { AuthProvider } from "@/lib/auth-context";
import Analytics from "@/components/Analytics";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://cogletta.com"),
  title: "Cogletta — A simple daily reading habit",
  description:
    "A few articles each morning on the lenses you choose, selected daily within our editorial standards — an easy reading habit, delivered to your inbox.",
  openGraph: {
    siteName: "Cogletta",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
        <Analytics />
      </body>
    </html>
  );
}
