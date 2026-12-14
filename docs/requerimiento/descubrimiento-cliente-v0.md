# Descubrimiento — restaurante (cliente final)

**Objetivo:** entender la operación real antes de cotizar. Una hora. Sin pitch, sin soluciones.
**Regla:** preguntar, escuchar, anotar textual. Si das la solución en la reunión, dejás de aprender.

---

## A. Historia digital (la mina de oro)

1. ¿Cuál era la página anterior? ¿Me pasás la URL?
2. ¿Qué hacía bien? ¿Qué no funcionaba?
3. ¿Quién la hizo? ¿Quién tiene el **dominio**? ¿Quién pagó el **hosting**?
4. ¿Sigue activa, redirige o está caída? ¿Tienen redes sociales activas?
5. ¿Por qué cambiaron de razón social? ¿La web vieja quedó a nombre de quién?

**Probe:** pedir acceso al dominio y ver el historial. Si el dominio está a nombre de un tercero, es un riesgo de migración, no un detalle.

**Qué desbloquea:** presupuesto que ya toleraron, si había tráfico, y quién controla el activo más importante.

---

## B. Delivery

6. ¿Delivery propio o de terceros? (propio / Rappi / PedidosYa / Yummy / mixto)
7. Si es propio: ¿cuántos motorizados? ¿quién los asigna? ¿quién coordina?
8. ¿Qué zonas cubren y cómo calculan la tarifa?
9. ¿Quién cobra el delivery: el restaurante o el cliente?
10. ¿Tiempo promedio de entrega? ¿qué hacen si se retrasa?
11. ¿El motorizado usa app, WhatsApp o teléfono?

**Qué desbloquea:** si el alcance es despacho propio (plugin de delivery) o integración con una app de terceros (API o nada).

---

## C. Cobros, validación y conciliación

12. ¿En qué monedas cobran? (bolívares / dólares / ambas)
13. ¿Qué medios usan? (Pago Móvil, transferencia, Zelle, efectivo, tarjeta, crypto)
14. **¿Quién valida cada pago y cómo?** (revisa el banco, pide captura, usa una app)
15. ¿Cuánto tarda la validación? ¿qué pasa si el pago no llega?
16. ¿Reciben crypto hoy? ¿quién la convierte a bolívares?
17. ¿Les interesa cobrar con crypto? ¿por qué?
18. Cuando decís "conciliación", ¿hablás de **pago↔pedido**, de **cierre de caja** o de **contabilidad**? ¿O las tres?
19. ¿Quién cuadra la caja al final del día y en qué lo hace?

**Qué desbloquea:** la línea más riesgosa del proyecto. Zelle no tiene API; Pago Móvil necesita agregador o validación manual; crypto necesita convertidor y tratamiento contable.

---

## D. Sistemas que ya tienen

20. ¿Usan **Profit Plus**, otro POS o software de facturación? ¿Qué versión?
21. ¿Quién lo administra? ¿El proveedor les da soporte?
22. ¿Ese sistema tiene API o solo exportación a Excel?
23. ¿Emiten factura fiscal? ¿Máquina fiscal o factura digital?
24. ¿Manejan inventario en el sistema o en Excel?
25. **¿Qué hacen hoy en Excel?** (menú, costos, ventas, compras, nómina)
26. ¿Quién actualiza precios y menú? ¿cada cuánto?

**Qué desbloquea:** si hay que integrar o reemplazar. Si ya tienen Profit Plus, duplicar el módulo de ventas es tirar plata; integrar puede ser caro; y si todo vive en Excel, el problema real no es una web.

---

## E. Operación diaria

27. ¿Quién toma el pedido hoy y quién lo pasa a cocina?
28. ¿Cómo se ordena la cocina: por orden de llegada o por ticket?
29. ¿Cuál es la hora pico y cuántos pedidos simultáneos manejan?
30. ¿Cuántas personas hay en cocina, caja y delivery?
31. ¿Qué pasa cuando se cae internet o la luz?

**Qué desbloquea:** si necesitan un KDS o si el cuello de botella es el proceso, no la tecnología.

---

## F. Decisión

32. ¿Quién decide la compra: el dueño, un gerente, la familia?
33. ¿Qué presupuesto hay, aunque sea un rango?
34. ¿Qué prioridad tienen: vender más, ordenar la operación o cobrar mejor?
35. ¿Aceptarían un piloto pagado de 2 semanas antes de comprar todo?

---

## Las 5 respuestas que matan el proyecto

1. El **dominio y el hosting** están a nombre de un tercero que no los suelta.
2. No tienen **RIF ni cuenta bancaria** para pasarela de pago.
3. El **delivery es de un tercero** con app cerrada, sin API.
4. Ya tienen **Profit Plus** y no quieren duplicar; la versión no expone API.
5. **El que decide no está en la reunión.**

---

## Sobre el curso de Binance

Es una línea de negocio distinta y **no debe mezclarse con el levantamiento**. Si lo mencionás en la misma reunión, pasás de "proveedor de sistemas" a "profesor de crypto" y contaminás los datos.

Además, ojo con el efecto secundario: si les enseñás a operar crypto, puede bajar la necesidad de que vos les integres el cobro. Vendelo después, como servicio separado, con precio propio.

---

## Cómo preguntar sin vender

- No propongas soluciones en la reunión. Anotá y decí "lo evalúo".
- Pedí artefactos: URL del sitio viejo, captura del menú, export del Excel, pantalla de Profit Plus.
- Preguntá por el pasado, no por el futuro: "¿cómo lo hacen hoy?" revela más que "¿qué quieren?".
- Si te dicen "queremos todo", pedí que ordenen tres prioridades.
