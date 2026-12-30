import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import QueryProvider from "@/components/providers/query-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Starter",
  description: "Monorepo starter: Hono API, Next.js web, Expo mobile.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="antialiased">
        <QueryProvider>
          {children}
          <Toaster position="top-right" richColors />
        </QueryProvider>
      </body>
    </html>
  );
}
