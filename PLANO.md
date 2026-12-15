# El plano de tu app

Este archivo describe la arquitectura del proyecto: qué piezas tiene, cómo se hablan, dónde corre y dónde va cada cosa nueva. Léelo antes de agregar código o servicios. Si una decisión cambia, actualiza este archivo en el mismo cambio.

## Qué estamos construyendo

- ¿Qué tipo de producto vas a construir? App web de apuestas deportivas y casino con cuentas de usuario (SaaS) similar a 365bet.
- ¿Cuántas personas esperas que usen tu app el primer año? Entre 1.000 y 10.000
- ¿Qué vas a guardar? Datos conectados entre sí: usuarios, pedidos, pagos
- ¿Necesitas tiempo real (que todo se actualice al instante)? Sí
- ¿Cuántas personas van a desarrollarlo? Solo yo
- ¿Cuánto puedes gastar al mes en servidores y servicios? Bajo: lo mínimo posible
- ¿Con qué servicios se va a conectar tu app? Pagos (cobrar con tarjeta u otros medios), Correos automáticos (bienvenida, recibos, avisos) y Modelos de IA (chat, textos, análisis)
- ¿Quieres administrar tu propio servidor? No, prefiero que lo gestionen por mí

## Las piezas

| Pieza | Qué hace en la app | Costo de referencia al mes |
| --- | --- | --- |
| Next.js | Interfaz | 0 (sin cuota mensual) |
| PostgreSQL | Datos | 0 (sin cuota mensual) |
| Railway | Servidor y datos | 20 a 60 USD |
| Hostinger Dominios | Dominio | 1 a 2 USD |
| Stripe | Pagos | 0 (sin cuota mensual) |
| Resend | Correos | 0 a 20 USD |
| Claude API | IA | 10 a 100 USD |
| Better Auth | Cuentas | 0 (sin cuota mensual) |
| PostHog | Analítica | 0 (sin cuota mensual) |
| Sentry | Errores | 0 a 26 USD |
| Inngest | Tareas | 0 a 99 USD |

## Cómo se hablan

- Next.js → Railway: se publica en.
- Next.js → PostgreSQL: pide datos.
- PostgreSQL → Railway: vive en.
- Hostinger Dominios → Railway: apunta a.
- Next.js → Stripe: cobra.
- Next.js → Resend: envía correos.
- Next.js → Claude API: pide respuestas.
- Next.js → Better Auth: valida sesión.
- Next.js → PostHog: mide uso.
- Next.js → Sentry: avisa errores.
- Next.js → Inngest: programa tareas.

## Dónde corre

- La app: Railway. Servidor siempre encendido para mantener conexiones en tiempo real (WebSockets).
- Los datos: Railway. Aloja la base de datos y los workers (procesos en segundo plano) en el mismo proyecto que la app.
- El dominio: Hostinger Dominios. Registra tu dominio (por ejemplo tuapp.com) y apúntalo al lugar donde vive tu app.

Qué guarda cada una:
- PostgreSQL: Datos conectados entre sí y operaciones seguras (si algo falla, nada queda a medias).

Arquitectura del código: Monolito modular por capas. Una sola aplicación que se publica de una vez, con módulos por tema del negocio y capas separadas para la entrada de datos, las reglas y la base de datos.

## Presupuesto aproximado

Presupuesto de referencia para un proyecto así: entre 31 y 307 USD al mes, según tus respuestas (estimación, precios verificados el 2026-10-22). Para empezar: cerca de 31 USD al mes. Con más uso: hasta 307 USD.

No es un cobro: lo pagas directo a cada servicio cuando tu app esté publicada, nadie te lo cobra aquí y la herramienta que generó este plano es gratis.

3 de estas 12 piezas tienen plan gratis para empezar: Resend, Sentry y Inngest.

Sin precio confirmado en su página oficial: Hostinger Dominios.

- Aviso: Tu presupuesto es bajo, pero el costo estimado llega a 307 USD al mes: revisa qué piezas puedes recortar o acotar antes de lanzar.

## Dónde va lo nuevo

- Una pantalla o un componente nuevo va en Next.js, junto a las pantallas de su mismo tema.
- La lógica de negocio nueva va en el módulo de su tema (Monolito modular por capas), nunca dentro de una pantalla ni de una ruta.
- Un dato nuevo es una tabla o una columna nueva en PostgreSQL, con su migración.
- Todo lo de cuentas, sesiones y permisos pasa por Better Auth: no armes un inicio de sesión paralelo.
- Los cobros salen solo por Stripe; tu app nunca guarda datos de tarjeta.
- Todo correo sale desde un solo módulo, con Resend: no envíes correos desde varios lugares.
- Las llamadas a la IA viven en un solo módulo, con tiempo máximo de espera; las que tardan pasan a tareas en segundo plano.
- Una tarea que tarda, se repite o debe reintentarse va a Inngest, no dentro de la petición de una persona.
- Un evento de uso nuevo se mide con PostHog, con un nombre del tipo objeto_accion.
- Un error inesperado se reporta a Sentry: no lo silencies con un catch vacío.
- Las claves y contraseñas van en variables de entorno, nunca en el código ni en este archivo.
- Antes de sumar una herramienta o un servicio, revisa si una pieza de este plano ya lo hace. Si no, agrégalo aquí en el mismo cambio, con su costo.

## Cuando crezca

Hoy:
- Construye un monolito modular: módulos por tema del negocio y una sola aplicación que se publica de una vez.
- Mantén tus servidores siempre encendidos en Railway y vigila cuántas conexiones abiertas aguantan: el tiempo real las necesita todo el rato.
- Mide desde el primer día: errores, tiempos de respuesta y uso de la base de datos.
- Pasa las llamadas a IA a una cola con workers (procesos en segundo plano).

Al llegar a 10.000 usuarios:
- Cuando midas que la base de datos es el cuello de botella, añade Redis como caché (memoria rápida) de lo que más se consulta.
- Revisa los índices (atajos de búsqueda) de las consultas más lentas antes de pagar por más servidor.

Al llegar a 100.000 usuarios:
- Añade réplicas de lectura (copias de la base de datos) para repartir las consultas.
- Separa en servicios solo los módulos con otra carga u otro ritmo de publicación.
- Prueba un balanceador y varias copias del servidor antes de dar el salto a orquestadores.

## Estructura de carpetas

- `src/app`: pantallas y rutas. Solo reciben datos y llaman a un módulo.
- `src/modules/<tema>`: reglas del negocio de cada tema (cuentas, billetera, apuestas, casino, sistema). Cada módulo tiene su servicio (reglas) y su repositorio (consultas a PostgreSQL).
- `src/server/db`: conexión a PostgreSQL (Drizzle con `pg`) y reunión de las tablas de todos los módulos.
- `drizzle/`: migraciones generadas.

## Roles

- `user`: apostador (rol por defecto al registrarse).
- `admin`: administrador. Se asigna solo desde la base de datos o desde el panel de administración, nunca desde el registro público.
- Las cuentas viven en `src/modules/accounts` (Better Auth con el adaptador de Drizzle).

## Pantallas actuales

- `/registro` y `/login`: cuentas (Better Auth). El registro pide confirmar que se es mayor de 18 años; la verificación real de edad e identidad (KYC) está pendiente.
- `/panel`: panel del apostador. Exige sesión.
- `/admin`: administración. Exige rol `admin`, comprobado en el servidor con `requireAdmin`.

## Billetera

- Todo movimiento de dinero pasa por `src/modules/wallet/wallet.service.ts` (`credit` y `debit`). Ninguna otra parte del código toca los saldos.
- Los montos se guardan en centavos, como enteros.
- `ledger_entry` es un libro que solo se añade: un disparador de PostgreSQL impide editar o borrar. Una corrección es un movimiento nuevo de ajuste.
- Cada movimiento lleva una referencia única (idempotencia): el mismo pago o apuesta no se aplica dos veces.
- Saldo y movimiento se guardan en una misma transacción, con la billetera bloqueada, y el saldo nunca queda negativo.
- `/api/wallet/test-movement` y la variable `ALLOW_TEST_MOVEMENTS` existen solo para desarrollo local. Deben quedar apagadas y sin usar en producción.
- Pendiente: los depósitos reales dependerán de un procesador de pagos. Stripe restringe el juego de azar y habrá que confirmar cuál aceptará esta actividad antes de lanzar.

## Casino

- Código en `src/modules/casino`: `casino.service.ts` (reglas de apostar, pagar y revertir), `casino.repository.ts` (consultas) y `casino.schema.ts` (tabla `casino_round`).
- Sigue el contrato de «billetera transparente» de los agregadores: el proveedor llama a `placeBet`, `settleRound` y `rollbackRound`, y las tres son idempotentes. El registro de la ronda y el cambio de saldo se guardan en una misma transacción, vía `credit` y `debit` de la billetera (con `tx`).
- `mock-provider.ts` es un proveedor simulado solo para desarrollo (variable `ALLOW_MOCK_CASINO`). No existe en producción.
- Un proveedor real entra escribiendo un adaptador nuevo que llame a esas tres funciones. Requiere licencia de operador y contrato con el agregador; está pendiente.
- Estados de una ronda: `open`, `settled`, `rolled_back`.

## Apuestas deportivas

- Código en `src/modules/sportsbook`. Solo `odds-provider.ts` llama a The Odds API, siempre desde el servidor; la clave (`ODDS_API_KEY`) vive en variables de entorno y nunca se registra.
- Costo de referencia del proveedor de cuotas: 0 USD en desarrollo (plan gratuito, 500 créditos al mes, solo para pruebas); 30 a 59 USD al mes para uso real ligero. Hay que revisar sus términos antes de lanzar.
- Las cuotas se guardan en PostgreSQL (`sports_event`, `sports_odds`, en milésimas, como enteros). Los usuarios leen de nuestra base, no del proveedor. Se refresca como máximo cada `ODDS_REFRESH_MINUTES` minutos, o por orden del administrador.
- La cuota de la casa se calcula quitando el margen del proveedor y aplicando `ODDS_MARGIN_PERCENT`, redondeada hacia abajo.
- Cuando llegue Inngest, la actualización periódica pasa a una tarea programada.

## Apuestas (boletos)

- Código en `src/modules/bets`. Un boleto (`bet_ticket`) tiene una o varias selecciones (`bet_leg`): simple si es una, combinada si son varias. Las cuotas se multiplican.
- La cuota la calcula siempre el servidor desde `sportsbook.service` y se fija en el boleto; el navegador nunca la envía.
- No se aceptan dos selecciones del mismo partido en un boleto, ni partidos ya empezados, ni cuotas con más de `ODDS_MAX_AGE_HOURS` horas.
- Boleto, selecciones y descuento de saldo (`bet_stake`) se guardan en una sola transacción. Cada envío lleva un `requestId` único para no cobrar dos veces.
- Límites iniciales: apuesta de $1.000 a $100.000, hasta 10 selecciones y cuota total máxima de 1000. Pendiente: límites por usuario y autoexclusión.
- Mercados: hoy solo `h2h` (ganador del partido). Los mercados adicionales (córners, penaltis, tiempos) irán por el mismo esquema (`market` + `outcome`), pero su liquidación puede ser manual si el proveedor no da estadísticas.
- Pendiente: liquidación de boletos (marcador final, pago en la billetera, anulaciones).
- Portada de deportes en `/`: menú lateral por deporte y liga (`?deporte=` y `?liga=`), destacados, búsqueda, lista por día y boleto fijo (columna en escritorio ancho, barra inferior en móvil). El nombre de cada deporte sale de `src/lib/sports.ts` (solo presentación); los iconos son propios (`SportIcon`). Cada equipo se identifica con una camiseta propia dibujada con sus colores (`TeamKit` + `src/lib/team-kits.ts`; tirantes en baloncesto, iniciales en tenis y combate; colores estables por nombre si el equipo no está en la tabla). Nunca escudos, logos ni marcas de los clubes: exigirían licencia. Solo se muestra lo que existe de verdad: sin directo, aumentos ni mercados que el sistema no tenga.
- Datos de prueba en local: `node --env-file=.env scripts/dev-seed-partidos.mjs` (y `--borrar`). Se niega a ejecutarse fuera de una base de datos local.
- Comandos del día a día: ver COMANDOS.md

## Estilos

- Tailwind CSS v3, fijado a propósito. La v4 depende de binarios compilados (lightningcss, oxide) que no corren en el equipo de desarrollo actual (CPU sin SSE4). No actualizar a la v4 sin comprobarlo antes.

## Marca

- Identidad definida en `Manual_Branding_KickSpin.md`. Colores en `tailwind.config.ts` (`noche`, `pizarra`, `esmeralda`, `ambar`); modo oscuro por defecto.
- Tipografías: Montserrat (titulares), Inter (interfaz), JetBrains Mono (cifras y cuotas).
- Logotipos, favicon, iconos y `manifest.json` en `public/`. El favicon vive en `src/app/favicon.ico`.
- Todas las páginas llevan el aviso «+18 | Juega con responsabilidad» en el pie (`src/components/Footer.tsx`).

## Liquidación

- Código en `src/modules/bets/settlement.*`. Liquidar un partido (`settleEvent`) actualiza el partido, sus selecciones, los boletos afectados y paga en la billetera, todo en una transacción. Es idempotente: un partido ya liquidado no se vuelve a pagar.
- Una combinada pierde en cuanto falla una selección. Una selección anulada cuenta como cuota 1,00. Si todas se anulan, se devuelve la apuesta.
- Automática: marcadores de The Odds API (consume créditos). Manual: `/admin/liquidacion`. Ambas dejan registro en `admin_audit`.
- Una liquidación no se deshace; los errores se corrigen con un movimiento de ajuste en la billetera.
- Límite conocido: en copas con prórroga el marcador del proveedor puede no coincidir con el mercado de 90 minutos; revisar a mano.
- Pendiente: hacer `admin_audit` inmutable (como `ledger_entry`) y liquidar mercados adicionales.

## Apuestas (boletos)

- Código en `src/modules/bets`. Un boleto (`bet_ticket`) tiene una o varias selecciones (`bet_leg`): simple si es una, combinada si son varias. Las cuotas se multiplican.
- La cuota la calcula siempre el servidor desde `sportsbook.service` y se fija en el boleto; el navegador nunca la envía.
- No se aceptan dos selecciones del mismo partido en un boleto, ni partidos ya empezados, ni cuotas con más de `ODDS_MAX_AGE_HOURS` horas.
- Boleto, selecciones y descuento de saldo (`bet_stake`) se guardan en una sola transacción. Cada envío lleva un `requestId` único para no cobrar dos veces.
- Límites iniciales: apuesta de $1.000 a $100.000, hasta 10 selecciones y cuota total máxima de 1000. Pendiente: límites por usuario y autoexclusión.
- Mercados: hoy solo `h2h` (ganador del partido). Los mercados adicionales (córners, penaltis, tiempos) irán por el mismo esquema (`market` + `outcome`), pero su liquidación puede ser manual si el proveedor no da estadísticas.
- Pendiente: liquidación de boletos (marcador final, pago en la billetera, anulaciones).

## Juego responsable

- Código en `src/modules/responsible`. `assertCanWager` se ejecuta dentro de la transacción de cada apuesta (deportes y casino), con la billetera bloqueada, justo antes de descontar el saldo. Todo juego nuevo que descuente saldo debe llamarla.
- Límite diario de apuestas en euros sobre las últimas 24 h. Bajarlo se aplica al instante; subirlo espera `LIMIT_COOLING_HOURS` (24 por defecto). Sin límite propio rige `DAILY_STAKE_LIMIT_MAX` (centavos de euro; 500000 = €5.000). Las devoluciones no reducen lo ya contado como apostado.
- Autoexclusión de 24 h, 7, 30 o 180 días, o permanente. No se puede acortar ni cancelar desde la aplicación.
- Cada cambio queda en `admin_audit`.
- Pendiente: límites de depósito y de pérdida, avisos de tiempo de sesión, cerrar sesiones al autoexcluirse, enlaces a ayuda profesional local, y que la autoexclusión sea irreversible también en la base de datos. Verificación de identidad (KYC) antes de cualquier dinero real.

## Correo

- Todo correo sale desde `src/modules/mail` (`sendMail` y `queueMail`); ningún otro módulo envía correos. Las plantillas llevan la marca y el aviso «+18 | Juega con responsabilidad» (`templates.ts`).
- Proveedor según `MAIL_PROVIDER`: `log` (escribe en la terminal), `smtp` (Gmail con contraseña de aplicación, solo desarrollo) y `resend` (producción, pendiente de conectar y de dominio verificado). En producción el módulo se niega a enviar por cualquier otro.
- Better Auth usa el módulo para la verificación de correo (`sendOnSignUp`) y para restablecer la contraseña. `REQUIRE_EMAIL_VERIFICATION=true` bloquea el inicio de sesión sin correo verificado (apagado hasta probar el envío).
- Pantallas: `/olvide-clave` y `/restablecer-clave`.
- Las credenciales SMTP viven solo en `.env`. Usar una cuenta de Gmail dedicada, no personal.
- Pendiente: conectar Resend. Los fallos de envío de `queueMail` ya se reportan a Sentry (sin destinatario ni contenido). El error de Resend se reduce a su `name` y `message`, y ni el registro ni el error llevan direcciones de correo (`redactEmails`, `src/lib/redact.ts`).

## Panel del jugador y caja

- Panel en `/panel` con menú propio (`PanelNav`): Resumen, Perfil, Mis apuestas, Billetera, Seguridad, Límites (los de `/juego-responsable`) y Verificación (informativa, pendiente). `/apuestas` redirige a `/panel/apuestas`.
- Caja en `src/modules/cashier`: solicitudes de depósito y de retiro (`cash_request`), resueltas por un administrador en `/admin/solicitudes`. No hay pasarela de pago real.
- Depósito aprobado: se acredita (`deposit`). Retiro: el importe se retiene al solicitarlo (`withdrawal`, mismo movimiento que lo descuenta); si se rechaza o se cancela, se devuelve (`withdrawal_refund`); si se aprueba, queda marcado como pagado y el pago real se hace fuera del sistema.
- Cada solicitud lleva un `requestId` único (no se duplica) y un código de referencia. Máximo 5 solicitudes pendientes de cada tipo por jugador. Toda resolución queda en `admin_audit`.
- Límites en `.env` (euros): `DEPOSIT_MIN_EUR`, `DEPOSIT_MAX_EUR`, `WITHDRAWAL_MIN_EUR` y `WITHDRAWAL_MAX_EUR` (600000).
- Cambio de nombre y de contraseña pasan por Better Auth. El correo no se cambia desde el panel.
- Pendiente: exigir el primer depósito de `ACTIVATION_MIN_EUR` para apostar y jugar, cambio de moneda, verificación de identidad (KYC) antes de cualquier retiro real, notificaciones por correo y límites de depósito.

## Sesiones y formularios de acceso

- Los formularios de login, registro y cambio de contraseña envían los datos por POST con JavaScript. El botón queda desactivado hasta que el JavaScript esté listo, los formularios declaran `method="post"` y las páginas `/login` y `/registro` limpian de la dirección cualquier dato sensible. Los errores siempre se muestran (`src/lib/auth-errors.ts`).
- Las contraseñas nunca se guardan en la sesión: la base guarda solo su hash, y la sesión es una cookie con un identificador aleatorio.
- Caducidad por inactividad (`SESSION_IDLE_MINUTES`, 30 por defecto): la sesión se renueva al usarse y vence si no hay actividad. La casilla «Mantener la sesión iniciada» está desactivada por defecto: sin marcarla, la sesión se cierra al cerrar el navegador (`rememberMe: false`).
- El campo de contraseña tiene botón de ojo (`PasswordInput`) y se vuelve a ocultar a los 10 segundos.
- Pendiente: límite de intentos de inicio de sesión, verificación en dos pasos y registro de sesiones activas.

## Casino: juegos propios (demo)

- Motores en `src/modules/casino/games/` (tragamonedas, ruleta, dados, crash). Aleatoriedad solo en el servidor con `crypto.randomInt`; el navegador nunca decide un resultado.
- Un solo punto de entrada: `runGame` (`games/index.ts`) → `placeBet` → `settleRound`; si el pago falla, `rollbackRound`. Ruta: `POST /api/casino/play`. Proveedor `kickspin`.
- Apuesta mínima 1 y máxima 1000 (EUR, en centavos). Los límites de juego responsable se aplican dentro de `placeBet`.
- Retorno al jugador (RTP) medido por simulación: tragamonedas 95,7 %, ruleta europea 97,3 %, dados y crash 97 %.
- Un juego nuevo = un archivo en `games/` + una entrada en `resolve()` + su ficha en `games/catalog.ts` (nombre, categoría, RTP, premio máximo), nunca lógica en la ruta ni en la pantalla. `catalog.ts` no usa nada de servidor: lo importa también el vestíbulo.
- Vestíbulo en `/casino` (`CasinoLobby`): público, con portada, filtros por categoría y búsqueda; jugar exige sesión. Cada juego se abre en una mesa a pantalla completa (`GamePanel`, `?juego=<id>`). Las portadas son SVG propios (`components/casino/GameArt.tsx`): nunca arte ni nombres de proveedores de terceros.
- Tragamonedas animada (`components/casino/SlotMachine.tsx`): 5 rodillos × 3 filas y 20 líneas fijas; paga 3, 4 o 5 iguales desde la izquierda y se suman las líneas. El servidor elige la parada de cada tira y evalúa con `evaluateSlotGrid` (en `games/catalog.ts`, junto a tiras, pagos y líneas): la rejilla que se ve es la que se paga. RTP teórico exacto 96,31 % (cada línea ve una fila por rodillo, así que la probabilidad es la frecuencia del símbolo en la tira). Apuesta total en múltiplos de 0,20 € (20 líneas). Botón de giro, saldo y apuesta dentro de la máquina. Expectativa (rodillo que brilla, gira más y redoble) solo con siete o diamante ya alineados y solo cuando el premio aún es posible; no cambia el resultado. Celebración por niveles según premio / apuesta: x5 gran, x15 mega, x40 épico.
- Diseño de juego responsable (criterio UKGC): cada ronda de tragamonedas dura al menos `SLOT_MIN_ROUND_MS` (2,5 s), comprobado también en el servidor; sin turbo, sin juego automático, sin frenar los rodillos; lo que no supera la apuesta (dos cerezas) no se celebra; la mesa muestra siempre el tiempo de sesión y el neto.
- Con dinero real haría falta certificación independiente del generador y licencia de juego. Blackjack y video póker quedan pendientes (necesitan estado de mano).

## Correo en producción (Railway)

- Railway bloquea el SMTP saliente en los planes Free, Trial y Hobby. En producción el proveedor es `resend` (API HTTPS), con `MAIL_PROVIDER=resend`, `RESEND_API_KEY` y `MAIL_FROM`.
- `smtp` queda para desarrollo o para un plan Pro. `log` está prohibido en producción (los correos llevan enlaces de restablecimiento y no deben acabar en los registros).
- Todo correo sigue saliendo solo desde `src/modules/mail`.

## Acceso al demo

- Si existe `DEMO_ACCESS_CODE`, `src/proxy.ts` exige una cookie firmada a todas las rutas salvo `/acceso`, `/api/acceso`, `/api/health` y los archivos estáticos. Sin la variable, no hace nada.

## Despliegue del demo (Railway)

- Se despliega desde la rama `main`. El servidor siempre encendido, con `railway.json`: comprobación de salud en `/api/health` y reinicio ante fallos.
- Configuración como código, en transición: `railway.json` (formato antiguo, Railway deja de leerlo el 2027-01-01) convive con `.railway/railway.ts` (Infrastructure as Code, generado con `railway config migrate --service agile-bravery --variables unmanaged`). Los dos describen lo mismo: comprobación de salud, `preDeploy` con las migraciones (600 s), y reinicio `ON_FAILURE` con 5 reintentos (añadido a mano: la migración automática no lo trasladó).
- Mientras no se haga el corte (`railway config migrate cutover`), Railway sigue leyendo `railway.json`: un cambio de despliegue va en los dos archivos. Tras el corte se borra `railway.json` y los cambios se aplican con `railway config plan` y `railway config apply`, entorno por entorno (production y staging).
- `.railway/railway.ts` necesita el paquete `railway` (SDK oficial, en `devDependencies`). Las variables quedan fuera (`variables: { managed: false }`): siguen gestionándose en Railway y nunca entran en el repositorio.
- Las migraciones de base de datos corren una sola vez antes de arrancar (`preDeployCommand` → `scripts/migrate.mjs`, que usa `drizzle-orm`, no `drizzle-kit`). Si falla, el despliegue se detiene y la versión anterior sigue sirviendo. El script `start` es solo `next start`.
- `NEXT_NATIVE_SWC=true` en Railway usa el compilador nativo. Sin esa variable, `next.config.ts` activa el binario WASM, necesario solo en equipos antiguos sin SSE4.2.
- Variables de producción obligatorias: `DATABASE_URL` (referencia a Postgres), `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `TRUSTED_ORIGINS`, `DEMO_MODE`, `MAIL_PROVIDER=resend`, `RESEND_API_KEY`, `MAIL_FROM`, `DEMO_ACCESS_CODE`, `NEXT_NATIVE_SWC`. Los valores van solo en Railway, nunca en el repositorio ni en el chat.
- El proxy de acceso (`src/proxy.ts`) redirige con una URL absoluta construida con `x-forwarded-host` y `x-forwarded-proto`: Next.js 16 rechaza una cabecera `Location` relativa dentro del proxy.
- Al administrador del demo se le promociona con un `UPDATE "user" SET role='admin'` contra la base, usando la URL pública de Postgres leída con `read -rs` (nunca pegada en el chat).
- Las contraseñas de usuario no se pueden ver: Better Auth guarda solo el hash en `account.password`. Para recuperar un acceso, se cambia con `scripts/cambiar-password.mjs`.
- El historial del repositorio se limpió con `git filter-repo` para borrar una contraseña antigua; esa contraseña se considera comprometida.

## Reglas de caja y monedas

- **Activación de la cuenta:** para apostar (deportes y casino) hace falta tener depósitos aprobados por la caja que sumen al menos `ACTIVATION_MIN_EUR` (500 por defecto; 0 la desactiva). La regla vive en `src/modules/cashier/activation.ts` y se comprueba en `assertCanWager`, antes del límite diario. Los créditos de ajuste o de prueba no cuentan: solo los depósitos aprobados.
- **Excepción en demo:** con `DEMO_MODE=true` la regla no se aplica, salvo que `ACTIVATION_ENFORCE_IN_DEMO=true`. Esa variable solo se usa para probar en local; en Railway no se define mientras el producto sea demo.
- **Retiro máximo:** `WITHDRAWAL_MAX_EUR` se aplica por solicitud en `requestWithdrawal`.
- **Cambio de moneda (EUR, CHF, USD):** cada jugador tiene una billetera por moneda. EUR es el pivote: las tasas se guardan en la tabla `fx_rate` como millonésimas de unidad por 1 EUR, y las edita el administrador en `/admin/divisas`, con auditoría (`fx_rate_set`). No hay tasas iniciales: hasta que el administrador las fije, el cambio está "no disponible".
- **Margen del cambio:** se configura en puntos básicos y se aplica en la conversión. La aritmética usa BigInt con redondeo hacia abajo, las billeteras se bloquean en orden fijo y el cambio genera un par `fx_out` / `fx_in` en el libro mayor.
- **Dónde va lo nuevo:** la lógica de divisas va en `src/modules/wallet/fx.service.ts`, las pantallas del jugador en `FxExchange` (Billetera) y las del administrador en `/admin/divisas`. Una moneda nueva requiere ampliar el `CHECK` de `fx_rate` y su migración.
- **Entorno de desarrollo:** el desarrollo se hace desde Windows 11. `NEXT_NATIVE_SWC=true` usa el compilador nativo; solo hacía falta el modo WASM en el portátil antiguo.

## Errores (Sentry)

- Plan gratuito de Sentry para empezar (0 USD; 26 USD al mes si se supera la cuota).
- Archivos: `src/instrumentation.ts` (servidor y edge, con `onRequestError`), `src/instrumentation-client.ts` (navegador), `src/sentry.server.config.ts`, `src/sentry.edge.config.ts`, opciones comunes en `src/lib/sentry-options.ts` y `src/app/global-error.tsx` (pantalla de error del layout raíz). `next.config.ts` va envuelto con `withSentryConfig`.
- Sin `NEXT_PUBLIC_SENTRY_DSN` Sentry queda apagado. El DSN se lee al compilar el navegador: en Railway debe existir antes del build.
- Variables opcionales: `NEXT_PUBLIC_SENTRY_ENVIRONMENT` (por defecto `NODE_ENV`), `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` (0.1 por defecto). Para subir los source maps: `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` y `SENTRY_PROJECT`; sin el token compila igual. Los source maps del navegador se borran siempre del build (`sourcemaps.delete: true`), se hayan subido o no.
- `SENTRY_ORG` y `SENTRY_PROJECT` son slugs, no nombres ni URLs: se copian literalmente de la URL de Sentry (`https://<org>.sentry.io/projects/<proyecto>/`). El slug de la organización es `kickspin-entretainment`, con esa grafía, tal como se creó. Un slug equivocado da `404` (o `403`) al subir los source maps; un token mal pegado da `401`.
- `SENTRY_AUTH_TOKEN` es un token de organización (`sntrys_…`, en Settings → Developer Settings → Organization Tokens): ya incluye la región (UE, `de.sentry.io`) y la organización. `SENTRY_URL` es opcional.
- Si un despliegue de Railway reutiliza la caché, no compila ni sube nada: para forzar un build completo, `NO_CACHE=1` temporalmente.
- Privacidad: `sendDefaultPii: false` y `scrubEvent` quita cookies, cabeceras de autenticación y el cuerpo de las peticiones; del usuario solo se envía el identificador interno. Sin grabación de sesiones (Session Replay).
- Direcciones de correo: `scrubEvent` y `scrubBreadcrumb` las ocultan (`[correo]@dominio`) en mensajes, excepciones y migas, que incluyen los mensajes de consola. Un texto nuevo que pueda llevar un correo y salga a registros o a Sentry pasa por `redactEmails`.
- Un error inesperado se reporta con `Sentry.captureException`, nunca con un catch vacío. Correos: sin destinatario ni contenido.
- El proxy de acceso del demo bloquea cualquier ruta propia, por eso no se usa el túnel de Sentry (`tunnelRoute`).
