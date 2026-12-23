# Presupuesto v1 — Restaurante (proyecto)

**Estado:** borrador con alcance preliminar. Se cierra después de la reunión con el cliente.
**Moneda:** USD. No incluye IVA. Ajustable a tasa BCV al momento de cobrar.

> Precio al cliente en la sección 1. Costo interno y margen en la sección 4 (no compartir).

---

## 1. Inversión inicial (una vez)

| Componente                                         | Rango                             |
| -------------------------------------------------- | --------------------------------- |
| Sitio + menú responsive (web/PWA)                  | $500–800                          |
| Checkout retiro/delivery + zonas                   | $200–400                          |
| Panel de pedidos (cola, estados, cocina, delivery) | $400–800                          |
| Pagos: Pago Móvil + Zelle (semi-automático)        | $250–500                          |
| Cashea (solo si hay integración web)               | $150–400                          |
| Precio por canal + admin de menú                   | $150–300                          |
| Facturación digital SENIAT (si aplica)             | $100–300                          |
| Carga de menú (50–120 platos)                      | $100–250                          |
| Onboarding del encargado + manual                  | $75–150                           |
| QA + deploy + dominio/SSL                          | $100–200                          |
| **Total**                                          | **$1.900–4.000** (típico ~$2.600) |

## 2. Costo mensual

| Componente                | Rango                                   |
| ------------------------- | --------------------------------------- |
| Hosting                   | $10–20                                  |
| Mantenimiento (2–4 h/mes) | $30–80                                  |
| Soporte                   | incluido                                |
| **Total**                 | **$50–100/mo** + comisiones de pasarela |

## 3. TCO a 3 años

| Ruta                                   | 3 años  |
| -------------------------------------- | ------- |
| Proyecto cerrado (~$2.600 + $75/mo)    | ~$5.300 |
| Proyecto rango bajo ($1.900 + $50/mo)  | ~$3.700 |
| Proyecto rango alto ($4.000 + $100/mo) | ~$7.600 |
| SaaS ($1.500 setup + $149/mo)          | ~$6.900 |
| SaaS ($1.500 setup + $199/mo)          | ~$9.100 |

**Lectura:** el proyecto cerrado es más barato para el cliente y le deja el código. El SaaS solo conviene si el cliente prefiere no administrar nada y paga la mensualidad.

---

## 4. Costo interno y margen (no compartir)

|                                                           | Estimación     |
| --------------------------------------------------------- | -------------- |
| Build propio desde cero (menú + checkout + panel + pagos) | 120–250 h      |
| Costo de esas horas a $15–25/h                            | $1.800–6.250   |
| Licencias si se hace en WordPress (stack + plugins)       | $443–1.026/año |
| Infraestructura Cloudflare                                | ~$0–2/mo       |

**Alerta de margen:** a $2.600, el proyecto cubre apenas el costo del build si se hace una sola vez. **Solo es rentable si el build se convierte en el núcleo multi-tenant de restaurantes** y se revende. Si no hay intención de reutilizar, cotizar en $4.000+ o no tomarlo.

**Nota sobre WordPress para este alcance:** el panel de pedidos, la conciliación de pagos y el doble precio se desarrollan a medida igual. WordPress no ahorra el trabajo pesado; solo agrega licencias. Su ventaja (panel de admin listo) no cubre este caso.

---

## 5. Supuestos y exclusiones

**Supuestos:**

- Mano de obra local: $8–15/h (junior), $15–25/h (freelance con experiencia).
- 50–120 platos; onboarding de 3–6 h.
- Hosting básico; dominio aparte si el cliente no lo tiene.
- Web responsive/PWA; sin app nativa.

**No incluye:**

- IVA (16% general).
- Dominio (si no lo tiene) y comisiones de pasarela (3–5% tarjeta; 0–1% Pago Móvil/transferencia).
- Hardware fiscal, afiliación bancaria ni contratos con Cashea/Zelle.
- Producción fotográfica del menú (se cotiza aparte: $100–500).
- Cambios de alcance posteriores a la aprobación.

---

## 6. Qué mueve el precio

| Variable                                  | Impacto     |
| ----------------------------------------- | ----------- |
| Automatización real de pagos (si hay API) | +$200–500   |
| Integración web de Cashea                 | +$150–400   |
| Facturación digital SENIAT                | +$100–300   |
| Delivery con zonas y tarifas propias      | +$150–300   |
| Multi-sede                                | +$400–800   |
| Producción de fotos del menú              | +$100–500   |
| Entrega urgente (<2 semanas)              | +20–30%     |
| App nativa en vez de web                  | +$800–1.500 |
