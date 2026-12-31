# Sistema Interno Charatec

Sistema web de gestión comercial y control interno de **CHARATEC** y **CORPORACION CHARATEC**, desarrollado con Angular y Supabase. Centraliza las operaciones comerciales, los movimientos de equipos, los pedidos de marketplaces, la trazabilidad de números de serie y la generación de reportes administrativos.

**Aplicación:** [charatec-gestion.vercel.app](https://charatec-gestion.vercel.app)

> Proyecto de uso interno para personal autorizado. Es independiente del catálogo mayorista Charatec B2B y utiliza su propia configuración de autenticación y base de datos.

## Módulos del sistema

### Ventas y separaciones

- Registro de ventas y separaciones de TikTok, Página Web y otros canales comerciales habilitados.
- Gestión de clientes, responsables, canales de atención, artículos, cantidades, importes y monedas.
- Registro de abonos y pagos parciales, consulta de saldos y estado de pago.
- Programación de fechas de entrega, ampliación de plazos e historial de cambios.
- Registro de entrega efectiva, cierre de operaciones, cancelaciones y notas de crédito.
- Asociación de números de serie por unidad y generación de constancias en PDF.

### Movimientos de equipos

- Registro de pases, préstamos y ventas entre empresas.
- Control de emisores, receptores, responsables, artículos, cantidades, series e importes.
- Estados pendiente y recibido, con registro de la recepción.
- Seguimiento de documentos y constancias internas. El flujo original de CharaLoan contempla firmas vectoriales y enlaces individuales de confirmación; su disponibilidad depende de la configuración de la versión desplegada.

### Pedidos de marketplaces

- Gestión de pedidos de Saga Falabella, Mercado Libre y Ripley.
- Separación de operaciones por empresa cuando corresponda.
- Seguimiento de pedidos, SKU, artículos, cantidades, precios y números de serie.
- Control de fechas de compra, envío prometido, despacho, entrega y facturación, según la información disponible.
- Estados comerciales y logísticos: pendiente, enviado, entregado, facturado y cancelado.
- Integración de consulta con Seller Falabella para las cuentas configuradas.

### Consulta de números de serie

- Búsqueda de equipos mediante su número de serie.
- Trazabilidad de unidades registradas en ventas, movimientos y marketplaces, según su disponibilidad en cada módulo.
- Identificación del artículo, operación, canal y empresa relacionados.

### Calendario comercial

- Vista mensual, semanal, diaria y agenda de operaciones.
- Consulta por fecha de venta, fecha límite, periodo de atención o fecha real disponible.
- Filtros por empresa, canal, estado y búsqueda de artículos.
- Identificación de pendientes, vencimientos, operaciones programadas y completadas.
- Filtro unificado de completados: ventas entregadas y pedidos de marketplace entregados o facturados cuando la facturación corresponde a una entrega confirmada.
- Acceso al detalle y al registro original de cada operación.

### Reportería administrativa

- Reportes de ventas y separaciones, movimientos, abonos, pedidos de marketplace y consolidado.
- Modalidades de operaciones comerciales y unidades registradas, según el módulo.
- Filtros por canal, empresa, tipo de operación, estado y periodo.
- Criterios de fecha de acuerdo con el módulo.
- Vista previa paginada, indicadores e importes totales.
- Exportación a Excel y PDF.
- Orden cronológico ascendente o descendente. La implementación por unidades de ventas está definida; debe verificarse su aplicación uniforme en los demás módulos y formatos de exportación.
- Configuración de consulta inicial orientada a las unidades entregadas del día, ordenadas cronológicamente.

## Tecnologías

| Capa | Tecnología |
| --- | --- |
| Frontend | Angular, TypeScript, Angular Material |
| Base de datos | PostgreSQL (Supabase) |
| Autenticación y permisos | Supabase Auth y Row Level Security (RLS) |
| Calendario | FullCalendar |
| Documentos PDF | jsPDF y AutoTable |
| Exportaciones | Excel y PDF desde la aplicación |
| Despliegue | Vercel |

La aplicación Angular no requiere un servidor Node.js propio para servir el frontend. Node.js se utiliza para instalar dependencias, desarrollar y compilar el proyecto. Las integraciones externas pueden requerir funciones o servicios configurados por separado.

## Instalación y desarrollo local

Requisitos: Git, npm y una versión de Node.js compatible con la versión de Angular del proyecto. Consulta `package.json` para confirmar las versiones.

```bash
npm install
npm start
```

Abrir [http://localhost:4200](http://localhost:4200).

Para generar la compilación de producción:

```bash
npm run build
```

## Configuración de Supabase

1. Utilizar el proyecto Supabase destinado al Sistema Interno Charatec, separado del B2B.
2. Aplicar el esquema y las migraciones correspondientes a la versión actual del repositorio. No ejecutar el esquema inicial de CharaLoan sobre una base de producción existente.
3. Configurar la URL del proyecto y la llave pública publishable/anon en la configuración de Angular correspondiente al entorno.
4. Crear usuarios mediante Supabase Auth y asignar los permisos de acceso según el modelo de roles de la aplicación.
5. Verificar RLS en las tablas, funciones y vistas expuestas, así como los permisos de lectura y escritura de cada perfil.
6. Configurar las integraciones de marketplaces únicamente con las credenciales autorizadas y mantener las claves privadas del lado servidor.

No incluir contraseñas, claves secretas, tokens privados ni la llave `service_role` en el repositorio o en el código del navegador.

## Despliegue en Vercel

- Importar el repositorio correspondiente al Sistema Interno Charatec.
- Instalar dependencias y ejecutar `npm run build`.
- Seleccionar el directorio de salida definido en `angular.json` y la configuración de Vercel del proyecto.
- Configurar las variables de entorno y las integraciones necesarias para producción.
- Mantener el fallback de rutas SPA para permitir recargar las páginas internas.
- Utilizar HTTPS y comprobar el inicio de sesión, los permisos y las rutas directas antes de publicar.

## Seguridad e integridad de la información

- Acceso restringido a personal autorizado, sin registro público para el sistema administrativo.
- Validación de permisos en Supabase, no únicamente en los componentes de Angular.
- Registro de cambios relevantes en las operaciones e identificación de responsables cuando el módulo lo permita.
- Conservación de series, fechas originales y estados comerciales para mantener la trazabilidad.
- Separación de estados de entrega, facturación y pago.
- Respaldos periódicos antes de aplicar migraciones o modificaciones masivas.
- Los enlaces de recepción, cuando se utilicen, son credenciales sensibles; deben compartirse únicamente con el receptor autorizado. Una firma vectorial no equivale a una firma digital certificada.
- Los PDF generados son documentos de control interno y no sustituyen comprobantes fiscales.

## Verificación antes de publicar

- [ ] Iniciar sesión con un usuario autorizado y verificar que un usuario sin permisos no pueda acceder a datos privados.
- [ ] Registrar una venta, una separación, un abono y una entrega.
- [ ] Verificar series por unidad, fechas de entrega, cancelaciones y notas de crédito.
- [ ] Registrar un movimiento y comprobar su recepción.
- [ ] Consultar pedidos de marketplace y revisar la separación por empresa.
- [ ] Validar el calendario y el filtro de operaciones completadas.
- [ ] Comparar la vista previa con Excel y PDF, incluyendo filtros, orden cronológico y totales.
- [ ] Verificar la visualización móvil y la recarga de rutas en Vercel.

## Alcance

Este sistema se orienta al control comercial y administrativo interno. La integración directa con FacilERP y la sincronización con otros catálogos no se dan por implementadas en esta documentación.

**Uso privado — CHARATEC / CORPORACION CHARATEC.**
