# Piloto pizzería — plan por gates, TDD y validación

**Versión:** 0.2  
**Fecha:** 2026-12-24  
**Alcance de producto:** [README](README.md)  
**Fuente de verdad del orden de trabajo:** este documento  
**Estado:** G0 con E2E en verde (cierre formal pendiente); G1-T1–G1-T3 hechos; G1-T4 hecho (pendiente cierre formal); G1-T5 pendiente; G2–G5 pendientes

> Este plan reemplaza, para el piloto de la pizzería, el orden T1–T13 de
> `odd/tasks/restaurant-vertical.md` y la cola de `TODO.md` del producto
> anterior. Esos documentos pueden seguir existiendo como historial, pero no
> son la cola de este piloto.

## Decisión de alcance (2026-12-24)

- El S9/T9 histórico de `odd/tasks/restaurant-vertical.md` queda reemplazado por
  **G1-T2/G1-T3** (contrato y UI del checkout) y **G3** (delivery, zonas, fee,
  tasa BCV, recibo y comprobante).
- El commit `227f2d4` no cierra T9 ni ningún gate: mezcla alcance de G1 y G3,
  incluye efectivo y `payment_review` (excluidos del MVP) y tiene un bloqueo
  P0 porque inserta en `orders.payment_proof_url`, columna que no existe en las
  migraciones 001–004.
- El checkout se reimplementó según G1: orden siempre `pending`, solo Pago
  Móvil/Transferencia, datos reales del cliente y sin delivery, efectivo,
  `payment_review` ni comprobante.
- Se reubica así: checkout mínimo sin delivery/efectivo/`payment_review` → G1;
  delivery, zonas, tasa BCV, recibo y comprobante → G3.

## Resumen

| Gate | Resultado | Semanas objetivo | Estado |
| --- | --- | --- | --- |
| **G0** | Base reproducible y confiable | 1–2 | Parcial: unit/build/lint/typecheck/migraciones y E2E verdes; cierre formal pendiente |
| **G1** | Pedido real y operación | 3–4 | Parcial: G1-T1–G1-T4 hechos; G1-T5 pendiente |
| **G2** | Catálogo administrable y disponibilidad | 5–6 | Pendiente |
| **G3** | Delivery, tasa BCV, recibo y comprobante | 7–8 | Pendiente |
| **G4** | Deploy y piloto inicial | 9–10 | Pendiente |
| **G5** | Estabilización y cierre | 11–12 | Pendiente |

**Regla de avance:** no se abre el siguiente gate hasta que el actual cumpla
sus criterios de salida, las verificaciones estén registradas y el responsable
del producto lo acepte.

## Cómo se trabaja

### TDD obligatorio

Para cada tarea de comportamiento:

1. Escribir primero el test que falla (RED) y observar el fallo.
2. Implementar lo mínimo para pasarlo (GREEN).
3. Refactorizar sin romper.
4. Entregar el test y la implementación en el mismo commit.

Un bug se arregla igual: primero el test que lo reproduce.

Capas de test:

| Capa | Uso | Herramienta |
| --- | --- | --- |
| Unit | Reglas puras: estados, validaciones, cálculo de totales, conversión USD/Bs | Vitest |
| Integración/API | Endpoints, repositorios y contratos de datos | Vitest con mocks de D1 / SQLite |
| Migraciones | Aplican y preservan datos en SQLite real | `npm run validate:migrations` |
| E2E | Flujos visibles: customer y admin | Playwright |
| Smoke productivo | Rutas y salud después del deploy | Comandos manuales + E2E contra el entorno |

### Validación entre gates

Antes de cerrar un gate:

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run test:e2e
npm run validate:migrations   # si el gate tocó esquema
```

Y además:

- Ejecutar el escenario manual del gate y registrar el resultado.
- Confirmar que no quedan bugs P0/P1 abiertos.
- Verificar que el diff no incluye cambios fuera de scope.
- Registrar commit/fecha/evidencia en el registro de cierre.
- Obtener aceptación explícita de Juan (y de la pizzería cuando el gate lo requiera).

Si una verificación no se puede ejecutar, hay que decirlo explícitamente y no
marcar el gate como cerrado.

### Scopes

- Cada gate tiene un scope de entrada y otro de salida. Lo que no está listado
  no se implementa en ese gate.
- Un requerimiento nuevo se agrega al backlog; no entra al gate en curso sin
  acuerdo y sin actualizar este documento.
- Los gates con comportamiento nuevo requieren tests antes del código.
- No se avanza por “casi listo”: o el gate cierra o queda abierto.

### Commits

- Cada tarea es una unidad atómica de trabajo.
- Código, tests y documentación del mismo comportamiento van juntos.
- No se mezclan tareas de gates distintos en un mismo commit.
- El trabajo preexistente de formateo/tooling no se mezcla con commits de producto.

## Gate 0 — Base reproducible

**Resultado:** un baseline verificable para poder medir cada gate.

**Sub-scope**

- Revisar y reparar el arnés E2E para que la validación sea posible.
- Registrar el baseline actual.
- Aislar el trabajo preexistente de formateo/tooling.

**Fuera de scope**

- Cualquier comportamiento nuevo de producto.

**Tareas**

| ID | Tarea | Validación |
| --- | --- | --- |
| G0-T1 | Hacer que Playwright arranque el servidor en primer plano y corregir su `webServer`; los E2E existentes deben pasar. | `npm run test:e2e` verde. |
| G0-T2 | Registrar el baseline observado: tests, lint, typecheck, build y migraciones. | Evidencia escrita en este documento o handoff. |
| G0-T3 | Separar el cambio preexistente de Prettier/tooling en un commit aparte o revertirlo antes de los commits de producto. | Working tree con solo cambios conocidos por gate. |

**Nota TDD:** G0 no agrega comportamiento de producto; la suite existente es su
aceptación. Cualquier arreglo del harness debe dejar evidencia del fallo previo
y del resultado posterior.

**Dependencia comercial (en paralelo):** confirmación de la pizzería y datos
reales (nombre, menú, fotos, precios, zonas, datos de pago). No bloquea G1–G3,
pero es requisito para G4 y G5.

## Gate 1 — Pedido real y operación

**Resultado:** un cliente puede crear un pedido real desde la UI y el admin
puede gestionarlo hasta la entrega por retiro.

> **Estado G1 (2026-12-24):** G1-T1–G1-T4 hechos. El panel `/admin/orders`
> lista pedidos `pending`, filtra por estado, muestra detalle con historial y
> marca `paid` (transiciones `pending → paid → in_kitchen → ready → delivered`).
> G1-T5 (E2E completo carrito → checkout → admin → `delivered`) está pendiente
> de cierre formal.

**Sub-scope**

- Checkout real conectado a `POST /api/checkout`.
- Datos del cliente: nombre, teléfono y email; sin login.
- Pago manual: Pago Móvil o Transferencia + número de operación/referencia.
- Orden creada en `pending`.
- Panel de pedidos `/admin/orders` con autenticación: listar, filtrar, ver
  detalle, marcar pagado y avanzar estados de retiro.
- Flujo de retiro: `pending → paid → in_kitchen → ready → delivered`.
- El cliente puede consultar su pedido por email.

**Fuera de scope**

- Delivery, zonas y fee de delivery.
- Conversión USD/Bs y tasa.
- Recibo formal y subida de comprobante.
- Administración de catálogo, fotos, agotado y eliminación de control de stock.
- Deploy.

**Tareas**

| ID | Tarea | Tests primero | Done when |
| --- | --- | --- | --- |
| G1-T1 | Permitir `pending → paid` y `ready → delivered` en la máquina de estados. | `transitions.test.ts`, `d1.test.ts`, `admin-orders.test.ts` | Transiciones válidas cubiertas; tests verdes. Estado: hecho. |
| G1-T2 | Ajustar el contrato de checkout: métodos de pago Pago Móvil/Transferencia, validación de referencia, orden pendiente y datos de contacto. | `checkout.test.ts`, `d1.test.ts` | Payload válido crea orden; inválidos devuelven 400; sin regresiones. |
| G1-T3 | Reemplazar el checkout mock por el formulario real y el `fetch` al endpoint; mostrar errores y confirmación. | E2E de checkout | No existe `alert`; la orden aparece en la base/UI. |
| G1-T4 | Implementar panel admin de pedidos con auth, filtros, detalle, marcar pagado y transiciones de retiro. | E2E admin + tests API existentes | El operador completa un pedido de retiro sin curl. |
| G1-T5 | Cerrar el flujo E2E completo de retiro, desde el carrito hasta `delivered`. | E2E nuevo de flujo completo | Test E2E verde y repetible. |

**Validación manual del gate**

1. Agregar productos al carrito y pagar como Pago Móvil/Transferencia.
2. Confirmar que se crea una orden `pending`.
3. Entrar al panel admin y marcarla `paid`.
4. Moverla a `in_kitchen`, `ready` y `delivered`.
5. Consultar el pedido desde el email del cliente.

## Gate 2 — Catálogo administrable y disponibilidad

**Resultado:** el admin puede mantener el menú sin ayuda técnica; el cliente ve
productos agotados sin poder pedirlos.

**Sub-scope**

- CRUD de categorías, productos, precios y disponibilidad.
- Subida de fotos a R2 y visualización en tienda.
- Marcar producto como agotado manteniéndolo visible.
- Quitar validación y descuento de stock del checkout.

**Fuera de scope**

- Delivery y moneda Bs.
- Comprobante y recibo.
- Wizard de pizza.

**Tareas**

| ID | Tarea | Tests primero | Done when |
| --- | --- | --- | --- |
| G2-T1 | Quitar control de stock del checkout y modelar disponibilidad/agotado. | Tests de checkout y productos | El stock no se descuenta; producto agotado no se puede pedir. |
| G2-T2 | CRUD de categorías/productos, incluyendo foto y disponibilidad. | Tests de API y repositorio | Admin crea/edita/producto y foto; validaciones cubiertas. |
| G2-T3 | Pantalla admin de menú con carga de foto y toggle de agotado. | E2E admin de productos | Un humano administra todo el menú sin tocar código. |
| G2-T4 | Mostrar “Agotado” en catálogo/detalle y bloquear el add-to-cart. | E2E storefront | Producto visible como agotado; no se puede agregar. |

**Validación manual del gate**

1. Crear un producto con foto desde el admin.
2. Marcarlo como agotado.
3. Verlo en la tienda como “Agotado”.
4. Intentar agregarlo al carrito y confirmar que se bloquea.
5. Verificar que no se descuenta stock.

## Gate 3 — Delivery, tasa BCV, recibo y comprobante

**Resultado:** el pedido puede ser de delivery, verse en Bs y tener comprobante
de pago y número de recibo.

**Sub-scope**

- CRUD de zonas de delivery y fee fijo; el admin puede crear zonas.
- Checkout con retiro/delivery, dirección, zona y fee.
- Tasa BCV cargada manualmente; toggle USD/Bs; tasa y total en Bs guardados
  por pedido.
- Recibo con número de pedido (`Recibo #00001`), sin PDF.
- Subida de comprobante de pago (R2 privado) y consulta desde el admin.
- El cliente puede acceder a su pedido por email para subir/ver el comprobante.

**Fuera de scope**

- Consulta automática de tasa por API.
- Efectivo.
- Conciliación automática, pasarelas de pago y facturación fiscal.
- Ruteo de delivery.

**Tareas**

| ID | Tarea | Tests primero | Done when |
| --- | --- | --- | --- |
| G3-T1 | CRUD de zonas de delivery y fee fijo. | Tests de API/validación | Admin crea/edita zonas; API pública devuelve solo activas. |
| G3-T2 | Integrar delivery y fee en checkout y persistir tipo/dirección/zona/fee. | Tests de checkout y repositorio | Total correcto; retiro no cobra fee; delivery exige zona/dirección. |
| G3-T3 | Configuración manual de tasa BCV, toggle USD/Bs y snapshot por pedido. | Unit de conversión + tests API | Vista Bs correcta; tasa histórica no cambia retroactivamente. |
| G3-T4 | Mostrar número de recibo por pedido. | Test de UI/API | Recibo visible; sin PDF en este gate. |
| G3-T5 | Subida de comprobante a R2 y vista en admin. | Tests de upload/API + E2E | Admin ve el comprobante; el archivo no es público. |
| G3-T6 | E2E completo: delivery + comprobante + Bs + recibo. | E2E nuevo | Flujo completo verde. |

**Validación manual del gate**

1. Crear una zona con fee y pedir con delivery.
2. Ver el total en USD y en Bs.
3. Subir un comprobante.
4. Ver el comprobante y el recibo en el admin.
5. Cambiar la tasa y confirmar que un pedido anterior mantiene su tasa.

## Gate 4 — Deploy y piloto inicial

**Resultado:** el producto está en producción con datos reales de la pizzería.

**Sub-scope**

- Configurar Cloudflare D1/R2, migraciones, secretos, dominio (si existe) y variables.
- Cargar el menú real con fotos y zonas.
- Deploy, smoke de rutas, health check y verificación del flujo real.
- Capacitación inicial y primer pedido real con la pizzería.

**Fuera de scope**

- Features nuevas, métricas avanzadas, productización.

**Tareas**

| ID | Tarea | Validación |
| --- | --- | --- |
| G4-T1 | Configurar producción: D1, R2, migraciones, secretos y dominio. | Deploy reproducible; health check responde. |
| G4-T2 | Cargar menú real, fotos, precios, zonas y datos de pago. | Datos reales visibles y pedibles. |
| G4-T3 | Smoke de todas las rutas y E2E/smoke contra el entorno real. | Evidencia de rutas 200 y flujo completo. |
| G4-T4 | Capacitación y primer pedido real. | Pedido real creado, pagado y entregado en producción. |

**Nota:** este gate requiere autorización humana explícita para deploy. Cualquier
bug que aparezca se corrige con test de regresión.

## Gate 5 — Estabilización y cierre

**Resultado:** uso real durante 2–3 semanas y decisión informada sobre el producto.

**Sub-scope**

- Uso real de la pizzería con feedback semanal.
- Corrección de bugs con TDD.
- Medición de métricas y criterios de éxito.
- Documentar aprendizajes, costos, horas reales y decisión de productizar o no.

**Fuera de scope**

- Nuevas features no bloqueantes.

**Tareas**

| ID | Tarea | Validación |
| --- | --- | --- |
| G5-T1 | Acompañar 2–3 semanas de uso real y registrar incidencias. | Log de feedback y bugs. |
| G5-T2 | Corregir bugs con test que reproduzca primero; re-ejecutar gates afectados. | Suite verde y evidencia de regresión. |
| G5-T3 | Evaluar criterios de éxito y decidir: continuar, iterar o detener. | Decisión escrita en el README o handoff. |

## Cierre de gate: checklist

- [ ] Tests nuevos escritos primero y actualmente verdes.
- [ ] Suite completa, lint, typecheck, build y E2E en verde.
- [ ] Migraciones validadas si el gate tocó esquema.
- [ ] Escenario manual del gate ejecutado y registrado.
- [ ] Sin bugs P0/P1 abiertos.
- [ ] Diff sin cambios fuera de scope.
- [ ] README/handoff actualizado.
- [ ] Gate aceptado por el responsable.
- [ ] Siguiente gate definido y scope congelado.

## Registro de cierre

| Gate | Fecha | Commit | Evidencia | Aprobado por |
| --- | --- | --- | --- | --- |
| G0 |  |  |  |  |
| G1 |  |  |  |  |
| G2 |  |  |  |  |
| G3 |  |  |  |  |
| G4 |  |  |  |  |
| G5 |  |  |  |  |
