# Comandos clave de KickSpin

Todos se ejecutan desde la carpeta del proyecto (`~/Escritorio/KickSpin-Claude`), salvo que se indique otra cosa.
No pegues claves, contraseñas ni tokens en chats ni en commits. Las claves viven en `.env`.

## Servidor de desarrollo

Cierra el navegador antes de arrancar y ábrelo solo cuando aparezca `Ready`. Usa una sola pestaña.

```
NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS="--max-old-space-size=1024" pnpm dev --webpack
```

- Detener: `Ctrl+C`
- Reiniciar siempre que cambies `.env`.
- La primera visita a cada ruta compila despacio (compilador WASM). Es normal.

## Base de datos (PostgreSQL local)

```
pg_lsclusters
sudo -u postgres psql -d kickspin
```

Dentro de `psql`: `\dt` lista las tablas, `\d nombre_tabla` muestra una tabla y `\q` sale.

Consultas rápidas sin entrar:

```
sudo -u postgres psql -d kickspin -c 'select id, email, role from "user";'
sudo -u postgres psql -d kickspin -c "select status, bet_amount, win_amount from casino_round order by created_at desc limit 10;"
sudo -u postgres psql -d kickspin -c "select type, stake, total_odds_milli, potential_payout, status from bet_ticket order by created_at desc limit 10;"
sudo -u postgres psql -d kickspin -c "select home_team, away_team, commence_time from sports_event order by commence_time limit 10;"
```

Convertir a un usuario en administrador (cierra sesión y vuelve a entrar después):

```
sudo -u postgres psql -d kickspin -c "update \"user\" set role='admin' where email='EL_CORREO';"
```

## Migraciones (Drizzle)

Tras cambiar un archivo `*.schema.ts`:

```
pnpm drizzle-kit generate --name=nombre_del_cambio
pnpm drizzle-kit migrate
```

Se añade siempre una migración nueva; nunca se edita una ya aplicada.

## Comprobación de integridad de la billetera

Las dos columnas deben ser siempre iguales:

```
sudo -u postgres psql -d kickspin -c "select w.balance, coalesce(sum(l.amount),0) as suma_libro from wallet w left join ledger_entry l on l.wallet_id = w.id group by w.id;"
```

El libro no se puede editar ni borrar. Estos comandos deben fallar con «ledger_entry es solo de lectura»:

```
sudo -u postgres psql -d kickspin -c "update ledger_entry set amount = 1;"
sudo -u postgres psql -d kickspin -c "delete from ledger_entry;"
```

## Pruebas con curl

Con el servidor encendido, en otra terminal. Todas las peticiones POST necesitan el encabezado `Origin`.

Iniciar sesión (guarda la cookie en `cookies.txt`; cambia correo y clave por los tuyos):

```
curl -c cookies.txt -X POST http://localhost:3000/api/auth/sign-in/email \
  -H "Content-Type: application/json" -H "Origin: http://localhost:3000" \
  -d '{"email":"TU_CORREO","password":"TU_CLAVE"}'
```

Estado del servidor y la base:

```
curl http://localhost:3000/api/health
```

Billetera:

```
curl -b cookies.txt http://localhost:3000/api/wallet

curl -b cookies.txt -X POST http://localhost:3000/api/wallet/test-movement \
  -H "Content-Type: application/json" -H "Origin: http://localhost:3000" \
  -d '{"direction":"credit","amount":5000000}'
```

Los montos van en centavos: 5.000.000 equivalen a $50.000.

Casino simulado (escenarios: `normal`, `duplicate_bet`, `duplicate_win`, `rollback`):

```
curl -b cookies.txt -X POST http://localhost:3000/api/casino/mock/play \
  -H "Content-Type: application/json" -H "Origin: http://localhost:3000" \
  -d '{"amount":100000,"scenario":"normal"}'
```

Cuotas (solo administrador). Cada actualización gasta créditos de The Odds API:

```
curl -b cookies.txt http://localhost:3000/api/admin/odds/sports

curl -b cookies.txt -X POST http://localhost:3000/api/admin/odds/refresh \
  -H "Content-Type: application/json" -H "Origin: http://localhost:3000" \
  -d '{"sportKey":"soccer_epl"}'
```

Apostar (cambia `requestId` en cada apuesta nueva; repetirlo no cobra dos veces):

```
curl -b cookies.txt -X POST http://localhost:3000/api/bets \
  -H "Content-Type: application/json" -H "Origin: http://localhost:3000" \
  -d '{"requestId":"prueba-0001","stake":200000,"selections":[{"eventId":"ID_PARTIDO","outcome":"RESULTADO"}]}'

curl -b cookies.txt http://localhost:3000/api/bets
```

## Git

```
git status
git add -A
git commit -m "Descripción corta del cambio"
git log --oneline -10
```

Antes de cada commit, comprueba que `.env` no se sube:

```
git check-ignore .env
```

Debe imprimir `.env`. Si no imprime nada, no hagas commit.

## Dependencias y limpieza

```
pnpm install
pnpm add nombre-del-paquete
pnpm add -D nombre-del-paquete
pnpm lint
```

Si algo se comporta raro tras instalar o actualizar, borra la caché de compilación y reinicia:

```
rm -rf .next
```

## Cuidar la memoria (3 GB de RAM)

```
free -h
swapon --show
sudo dmesg | tail -n 20
```

- `free -h`: debe quedar al menos 1,5 GB disponible antes de arrancar el servidor.
- `dmesg`: si aparece `Out of memory`, cierra programas; si aparece `invalid opcode`, el problema es el procesador (no tiene SSE4/AVX).
- No ejecutes a la vez el servidor de desarrollo y una compilación (`pnpm build`).

## Variables de entorno (`.env`)

Nombres usados hasta ahora (los valores nunca van en este archivo ni en Git):

- `DATABASE_URL`
- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`
- `ALLOW_TEST_MOVEMENTS`, `ALLOW_MOCK_CASINO` (solo desarrollo; en producción deben quedar en `false`)
- `ODDS_API_KEY`, `ODDS_REGIONS`, `ODDS_REFRESH_MINUTES`, `ODDS_MARGIN_PERCENT`, `ODDS_MAX_AGE_HOURS`

## Si Claude Code no corre en este equipo

El procesador no admite el binario de Claude Code. El trabajo se hace por chat: se pega aquí `PLANO.md` al abrir una conversación nueva, y se copian los bloques de código a los archivos indicados.
