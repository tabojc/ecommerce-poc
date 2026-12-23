# Stack WordPress listo — restaurante (2026)

**Objetivo:** entregar el requerimiento del restaurante con piezas existentes, sin construir software.
**Moneda:** USD. Precios de lista 2026.

---

## 1. Cobertura del requerimiento

| Necesidad                                                    | Pieza existente                                                                                                          | Precio                                |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- |
| Menú, carrito, checkout, pedidos                             | WooCommerce                                                                                                              | Gratis                                |
| Cocina: el cocinero recibe y marca listo                     | **Libre Bite** (KDS Kanban, gratis) o **FoodOrd** (KDS + app Android)                                                    | Gratis (Pro opcional)                 |
| KDS con timbres y estaciones                                 | **CodeOrder KDS** o **MultiPOS Kitchen Display**                                                                         | Prueba 14 días / Pro                  |
| KDS simple por año                                           | **Food Menu Pro** (RadiusTheme)                                                                                          | $49/año                               |
| Delivery propio: asignar motorizado, ruta, prueba de entrega | **Local Delivery Drivers and Route Manager** (Woo oficial)                                                               | $59/año                               |
| Delivery propio gratis                                       | **Fleetbase** (GPL) o **Local Delivery Drivers** (PowerfulWP)                                                            | Gratis                                |
| Integración con Yummy (pedidos del marketplace)              | **Yummy Marketplace API v3.4** — sincroniza stock/precios, recibe ventas, marca pedido como listo (`ready-for-dispatch`) | Gratis, requiere activación con Yummy |
| Delivery de Yummy para pedidos propios                       | **Yummy B2B última milla** — API, <30 min, 35 ciudades                                                                   | Contrato con Yummy                    |
| Pagos con tarjeta / Pago Móvil / Zelle                       | Instapago, VEX Pay, SPIDI                                                                                                | 2,4–5,3% + mensualidad                |
| Cashea                                                       | Acuerdo aparte con Cashea                                                                                                | Comisión de Cashea                    |
| Factura fiscal SENIAT                                        | Plugin/ERP local (Xetux/Novus y similares)                                                                               | $100–300                              |

**Licencias mínimas realistas:** $60–120/año.
**Implementación:** 40–80 h (menú, pagos, zonas de delivery, KDS, capacitación).

---

## 2. Lo que NO viene incluido

- **Bot de Instagram/WhatsApp con IA.** No está en WooCommerce. Se resuelve con ManyChat ($29–39/mes), Wink o desarrollo propio.
- **Doble precio web/local** como regla nativa. Se hace con listas de precios o roles; hay que configurarlo.
- **Facturación fiscal automática.** Requiere plugin/ERP y validación con contador.

---

## 3. Yummy: dos integraciones distintas

1. **Yummy Marketplace API** (v3.4, octubre 2026): para pedidos que llegan _desde la app de Yummy_. Sincroniza catálogo, recibe ventas en tiempo real, permite marcar el pedido como listo y conciliar pagos. Se activa pidiéndolo al contacto de Yummy.
2. **Yummy B2B última milla**: para pedidos de _tu propia web_ entregados por la flota de Yummy. Integración por API, contrato aparte.

No son lo mismo. Confundirlas es el error más común al cotizar.

---

## 4. El competidor que hay que mirar: Wink

**Wink** (producto de Yummy) vende exactamente la idea del canal conversacional:

- Agente de IA en WhatsApp que toma pedidos y cobra 24/7.
- Tienda en línea lista en 24 horas.
- Integrado con la flota de entregas de Yummy.
- +400 negocios.
- **Wink POS**: POS gratis, multimoneda, 4 roles, multi-sucursal, inventario. No emite factura fiscal todavía.

Es decir: "Instagram/WhatsApp + IA + tienda + delivery de Yummy" ya está productizado por el jugador más grande del país.

---

## 5. Presupuesto de entrega (rápido)

| Concepto                                                        | Rango       |
| --------------------------------------------------------------- | ----------- |
| Implementación (stack + menú + pagos + delivery + capacitación) | $500–1.000  |
| Soporte mensual                                                 | $50–100/mes |
| Licencias (las paga el cliente o se incluyen)                   | $60–120/año |
| Tiempo de entrega                                               | 2–4 semanas |

**Margen:** alto. No hay desarrollo; hay configuración y servicio.

---

## 6. Recomendación

Armar el stack, no construirlo. Cobrar implementación + soporte. Si el cliente quiere el canal de WhatsApp/Instagram con IA, cotizarlo aparte con ManyChat o Wink, no desarrollarlo.
