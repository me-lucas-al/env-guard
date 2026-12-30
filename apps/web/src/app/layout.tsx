import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/plus-jakarta-sans";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { parseThemeMode, THEME_COOKIE_NAME } from "@/shared/theme/theme-cookie";
import "./globals.css";

export const metadata: Metadata = {
  title: "Env Guard — Cofre criptografado de .env e segredos",
  description:
    "Cofre moderno e criptografado de arquivos .env organizado por projeto, ambiente e pasta, com desbloqueio Argon2id e sincronização automática via MCP."
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const initialTheme = parseThemeMode(cookieStore.get(THEME_COOKIE_NAME)?.value);

  return (
    <html lang="pt-BR" className={initialTheme} suppressHydrationWarning>
      <body className="min-h-screen antialiased selection:bg-amber-500/25">
        <ThemeProvider initialTheme={initialTheme}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
