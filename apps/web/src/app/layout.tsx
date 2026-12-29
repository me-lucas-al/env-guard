import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Env Guard — Encrypted .env & Secrets Vault",
  description:
    "Modern encrypted .env vault organized by project, environment, and folder path with Argon2id unlock and automatic MCP sync."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
