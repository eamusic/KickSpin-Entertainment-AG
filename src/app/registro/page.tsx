import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/RegisterForm";

const SENSIBLES = ["nombre", "correo", "email", "clave", "password", "contrasena"];

export default async function RegistroPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  if (SENSIBLES.some((k) => k in params)) redirect("/registro");

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-bold">Crear cuenta</h1>
      <RegisterForm />
      <p className="mt-4 text-sm">
        ¿Ya tienes cuenta? <Link href="/login" className="underline">Inicia sesión</Link>
      </p>
    </main>
  );
}
