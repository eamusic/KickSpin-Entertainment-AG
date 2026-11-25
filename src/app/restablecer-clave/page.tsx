import Link from "next/link";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";

export default async function RestablecerClavePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-bold">Nueva contraseña</h1>
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <p className="text-sm text-red-400">El enlace no es válido o ya caducó. Solicita uno nuevo.</p>
      )}
      <p className="mt-4 text-sm"><Link href="/olvide-clave" className="underline">Solicitar otro enlace</Link></p>
    </main>
  );
}
