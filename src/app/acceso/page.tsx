export const metadata = { title: "Acceso al demo", robots: { index: false, follow: false } };

export default async function AccesoPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  return (
    <main className="mx-auto flex min-h-[70vh] min-w-0 max-w-sm flex-col justify-center p-4">
      <h1 className="mb-2 text-2xl font-bold">Acceso al demo</h1>
      <p className="mb-4 text-sm text-slate-400">
        Esta versión de demostración es privada. Introduce la clave que te enviaron.
      </p>
      <form method="post" action="/api/acceso" className="space-y-3">
        <input type="hidden" name="next" value={next ?? "/"} />
        <input
          name="code"
          type="password"
          required
          autoComplete="off"
          autoFocus
          placeholder="Clave de acceso"
          className="w-full min-w-0 rounded border border-slate-600 bg-slate-900 px-3 py-2"
        />
        {error && <p className="text-red-400" role="alert">Clave incorrecta.</p>}
        <button className="w-full rounded bg-emerald-600 px-4 py-3 font-semibold text-white">Entrar</button>
      </form>
    </main>
  );
}
