import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="max-w-xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground lg:text-4xl">
          Starter
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          Boilerplate monorepo: API Hono di Cloudflare Workers, web Next.js, dan
          aplikasi mobile Expo, dengan skema zod yang dibagi bersama.
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild>
          <Link href="/auth/register">Daftar</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/auth/login">Masuk</Link>
        </Button>
      </div>
    </main>
  );
}
