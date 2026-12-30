import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminHomePage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Konsol Admin</CardTitle>
          <CardDescription>
            Konsol internal untuk mengelola pengguna dan data platform.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Tambahkan modul admin di sini mengikuti pola yang sama dengan
            apps/web: services, queries, features, lalu components.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
