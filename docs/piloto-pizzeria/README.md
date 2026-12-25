# Piloto pizzería — alcance del MVP

**Versión:** 0.2 (alcance podado)  
**Fecha:** 2026-12-22  
**Base de código:** `ecommerce-poc`  
**Producto de referencia:** Piquitos Pizza  
**Instancia:** una sola pizzería, una sola instalación  
**Plazo:** 12 semanas desde la confirmación y entrega del contenido  
**Dedicación de Juan:** ~2 h/semana de producto, pruebas y coordinación  
**Desarrollo:** implementación asistida por IA, revisada por Juan  
**Plan de ejecución:** [GATES.md](GATES.md) — gates, TDD y validación

---

## Resultado esperado

Una aplicación propia, en producción, que la pizzería use para recibir y gestionar pedidos reales. No es un SaaS multi-tenant todavía: es un MVP de un solo restaurante que sirve como piloto y caso de estudio.

## Decisiones cerradas

- Se implementa sobre `ecommerce-poc`; no se construye la versión Next.js/Turso de Piquitos.
- Piquitos se usa como identidad y referencia visual/de producto.
- Sin wizard “Hagamos tu pizza”.
- Cada variación (tamaño, sabor) es un producto separado.
- Sin control de inventario: el admin puede marcar un producto como **agotado**, y sigue visible en el catálogo sin poder pedirse.
- Precio base en USD; el admin carga manualmente la tasa BCV y el cliente puede alternar la vista a Bs.
- Sin consulta automática de tasa en el MVP.
- Retiro y delivery; delivery por zonas con fee fijo, creadas/administradas por el admin.
- Medios de pago: Pago Móvil y Transferencia. **Efectivo queda fuera del MVP.**
- El cliente sube comprobante y/o escribe el número de operación.
- El admin valida y marca el pedido como pagado directamente.
- Sin estado `payment_review` en el MVP.
- Recibo por pedido; se usa el número de pedido (`Recibo #00001`) y no se emite PDF en esta etapa.
- Cliente: nombre, teléfono y email; sin login.
- Admin: productos, precios, fotos, disponibilidad, pedidos, zonas, tasa y datos de pago.
- No hay editor de marca/tema en el MVP; el branding se deja estático.

## Incluido en el MVP

- Catálogo de la pizzería: categorías, productos, precios USD, fotos y disponibilidad.
- Panel de administración del menú: crear/editar productos, precios, fotos y marcar agotado.
- Tienda: catálogo, detalle de producto, carrito y checkout real.
- Checkout con datos del cliente, retiro o delivery, zona de delivery y fee.
- Pago manual con comprobante y/o número de operación.
- Panel de operador `/admin/orders`: cola de pedidos, cambio de estado e historial.
- Zonas de delivery administrables.
- Configuración de tasa BCV manual y datos de pago del negocio.
- Recibo con número de pedido.
- Búsqueda de pedidos del cliente por email.
- Deploy en Cloudflare con D1, R2, migraciones 001–004, secretos y health check.
- Carga inicial del menú real y capacitación del encargado.
- Garantía de 30 días por bugs.

## Fuera de alcance (durante las 12 semanas)

- Multi-tenant, autoservicio, planes y facturación SaaS.
- Wizard de armado de pizza, masa, ingredientes y cocción variables.
- Control de inventario por ingredientes o por unidades.
- Efectivo.
- Consulta automática de tasa por API.
- Pasarelas de pago automáticas, conciliación bancaria automática, Cashea.
- Facturación fiscal SENIAT.
- Funcionamiento offline y sincronización.
- Ruteo, asignación automática o seguimiento de motorizados.
- KDS complejo o pantalla de cocina dedicada.
- PDF/impresión de recibos.
- Cuentas de cliente, puntos, lealtad, cupones, CRM.
- Notificaciones automáticas por WhatsApp/SMS.
- Multi-idioma, aplicación móvil nativa, integraciones con ERP.
- Editor de marca/tema.

## Flujo de estados

```text
pending → paid → in_kitchen → ready
                                ├── pickup:   delivered
                                └── delivery: out_for_delivery → delivered
```

- `pending → paid`: lo hace el admin cuando verifica el comprobante/referencia.
- `paid → in_kitchen → ready`: lo hace el admin.
- `ready → delivered`: retiro en local.
- `ready → out_for_delivery → delivered`: delivery.
- `payment_review` queda en el modelo por compatibilidad, pero el MVP no lo usa.
- Cancelaciones: se mantienen las reglas actuales; el cliente puede cancelar solo en `pending`.

## Flujo mínimo a validar

1. El cliente entra, ve el catálogo y agrega productos al carrito.
2. Completa nombre, teléfono, email, retiro/delivery y datos de pago.
3. Se crea la orden en estado `pending`.
4. El cliente sube comprobante o escribe el número de operación.
5. El admin la ve en `/admin/orders`, verifica el pago y la marca `paid`.
6. Cocina prepara, el admin mueve `in_kitchen → ready` y cierra como `delivered` según retiro/delivery.
7. El cliente puede consultar su pedido por email.

## Estado técnico actual

- Base: `npm test` 115/115, `npm run lint` sin errores, `npm run typecheck` sin
  errores, `npm run build` OK, `npm run test:e2e` 7/7 y
  `npm run validate:migrations` OK.
- G0: harness E2E en verde; cierre formal pendiente.
- G1-T1: hecho.
- G1-T2/G1-T3: hechos; checkout con orden `pending`, Pago
  Móvil/Transferencia, datos reales del cliente, errores y confirmación.
- G1-T4: el panel `/admin/orders` lista pedidos `pending`, tiene detalle con
  historial y permite marcar `paid` y avanzar estados de retiro.
- G2–G5: pendientes.
- El menú todavía no tiene pantalla de administración.

## Relación con el plan anterior

- La cola T1–T13 y el S9 de `odd/tasks/restaurant-vertical.md` quedan como
  historial; para el piloto rige [GATES.md](GATES.md).
- El checkout S9/T9 se reparte entre G1 (checkout mínimo: `pending`, Pago
  Móvil/Transferencia, datos del cliente) y G3 (delivery, zonas, fee, tasa
  BCV, recibo y comprobante).
- El checkout actual cumple G1; el intento anterior (`227f2d4`) quedó
  reemplazado y su alcance de delivery/efectivo/`payment_review` se movió a
  G3.

## Pendientes de G1

- E2E carrito → checkout → admin → retiro `delivered`.

## Pendientes de G2/G3 (fuera de G1)

- G2: disponibilidad/agotado, CRUD de catálogo/fotos y quitar stock del
  checkout.
- G3: zonas de delivery, fee, total con fee, tasa BCV, recibo y comprobante R2.
- El checkout actual contiene adelantos de G3 que hay que mover o rehacer al
  cerrar G3.

## Cronograma por gates

| Semanas | Gate | Entregable |
| --- | --- | --- |
| 1–2 | G0 — Base reproducible | Baseline verde y harness E2E |
| 3–4 | G1 — Pedido real y operación | Checkout real, panel de pedidos y estados |
| 5–6 | G2 — Catálogo y disponibilidad | Productos, categorías, fotos y agotado |
| 7–8 | G3 — Delivery, tasa, recibo y comprobante | Zonas, tasa BCV manual, recibo y comprobante |
| 9–10 | G4 — Deploy y piloto | Cloudflare, datos reales y primer pedido |
| 11–12 | G5 — Estabilización y cierre | Bugs, métricas y decisión |

El detalle de tareas, tests y criterios de salida está en [GATES.md](GATES.md).
La confirmación y el contenido real de la pizzería corren en paralelo; son
requisito para G4, no para avanzar con datos de prueba en G1–G3.

El plazo se cuenta desde la confirmación del alcance. El contenido real (menú,
fotos, accesos) es requisito para G4; si falta, G4 se pausa pero G1–G3 pueden
avanzar con datos de prueba.

## Compromisos de la pizzería

- Entregar menú, fotos y precios en la primera semana.
- Dar 20–30 minutos semanales de feedback.
- Usar el sistema con pedidos reales durante al menos 2–3 semanas.
- No pedir funcionalidades fuera del alcance sin cotizarlas aparte.
- Aceptar que el piloto es de una sola instancia y un solo restaurante.

## Criterios de éxito al día 90

- Al menos 10–20 pedidos reales pasaron por el sistema, o el encargado lo usó de forma continua durante dos semanas.
- El operador puede gestionar un pedido sin ayuda de Juan.
- No hay bugs críticos que impidan vender, preparar o entregar.
- La pizzería acepta seguir usándolo y dar un testimonio/caso de estudio.

Si no se cumple, el resultado es una demo; no un producto.

## Pendientes de validación comercial

- Salvador todavía no confirmó que quiera usar el sistema. Se construye como piloto/demo; la validación real empieza cuando lo use una pizzería.
- Definir nombre, RIF, teléfono y datos de pago de la pizzería.
- Definir menú, fotos, precios, categorías y zonas de delivery.
- Confirmar quién administra el menú y quién opera el panel.
