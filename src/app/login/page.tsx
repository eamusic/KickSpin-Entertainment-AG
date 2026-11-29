import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";

// Si por un fallo del navegador los datos llegaran en la dirección, se limpian y se vuelve a la página limpia
const SENSIBLES = ["correo", "email", "clave", "password", "contrasena"];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  if (SENSIBLES.some((k) => k in params)) redirect("/login");

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-bold">Iniciar sesión</h1>
      <LoginForm />
      <p className="mt-4 text-sm">
        <Link href="/olvide-clave" className="underline">¿Olvidaste tu contraseña?</Link>
      </p>
      <p className="mt-2 text-sm">
        ¿No tienes cuenta? <Link href="/registro" className="underline">Regístrate</Link>
      </p>
    </main>
  );
}
