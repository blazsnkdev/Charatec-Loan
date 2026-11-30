# CharaLoan 3.0 — Angular + Supabase

Proyecto independiente del catálogo B2B. No necesita Node como servidor, SQLite ni Storage. Firmas vectoriales JSON; PDF descargado en el navegador con jsPDF + AutoTable. Logo reservado en blanco (sin imagen). USD sin IGV. Los nombres de empresas se mantienen tal como los indicó el usuario.

## Configurar Supabase
1. Crea un proyecto NUEVO en Supabase, no uses la BD B2B.
2. SQL Editor > New query: ejecuta `supabase/schema.sql` una sola vez.
3. Authentication > Users > Add user: crea un usuario de Charatec con correo y contraseña y correo confirmado. Desactiva el registro público en la configuración de Auth.
4. Copia su UUID y ejecuta `insert into public.operadores(id) values ('UUID-DEL-USUARIO');` sustituyendo el UUID. Repite solo para personal autorizado.
5. Settings/API keys: copia URL y llave publishable (o anon pública) a `src/app/core/config/supabase.config.ts`. Nunca uses service_role o secret key en Angular.

## Local
Node 22.12+; `npm install`; `npm start`; http://localhost:4200. No requiere npm run api. El receptor abre un enlace local solo si tiene acceso a esa dirección; para compartir por Internet usa Vercel.

## Vercel
Sube esta carpeta a un repositorio nuevo. Importa en Vercel (uso comercial: plan que lo permita). Build `npm run build`, output `dist/charaloan/browser`. `vercel.json` incluye fallback SPA y no-referrer. Usa URL pública HTTPS para generar enlaces. No pongas analítica de terceros en la recepción.

## Flujo y seguridad
Charatec inicia sesión, crea documento, firma y comparte enlace. El enlace contiene 64 caracteres aleatorios; dura 7 días, permite solo consultar ese documento y confirmar una vez. El receptor no necesita usuario. La confirmación y la fecha vienen del servidor. El panel actualiza cada 15 segundos. El enlace es una credencial de acceso: cualquiera que lo tenga puede consultar y firmar; no acredita identidad, no enviar a grupos. No hay OTP ni firma digital certificada. No publicar hasta verificar permisos RLS y flujos con datos ficticios. El PDF es una constancia interna, no boleta fiscal. No se guarda en la BD. El listado tiene paginación visual, requiere paginación backend para volúmenes grandes. No migra registros SQLite anteriores; respaldarlos aparte.

## Prueba manual
- Iniciar con operador autorizado y crear un PASE, PRÉSTAMO y VENTA.
- Dos unidades deben tener dos series distintas; verificar que el servidor rechaza duplicados.
- Abrir enlace en ventana incógnita, confirmar y verificar fecha en panel.
- Intentar confirmar dos veces, abrir token inválido y consultar tabla desde usuario anon (debe denegarse).
- Descargar PDF antes/después de recepción y revisar tablas y firmas.
- Verificar móvil y recarga de ruta directa en Vercel.
