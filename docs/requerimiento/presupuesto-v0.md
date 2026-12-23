# Presupuesto estimado — v0

**Estado:** borrador. Se reemplaza cuando vuelva la encuesta de requerimiento.
**Moneda:** USD. No incluye IVA. Ajustable a tasa BCV al momento de cobrar.

> Uso: este documento tiene dos partes. **Precio al cliente** (compartible con Jesus David) y **costo interno y margen** (no compartir). El precio se confirma recién cuando la encuesta vuelva respondida.

---

## 1. Precio al cliente — tres escenarios

|                        | Escenario 1 — Catálogo           | Escenario 2 — Tienda completa                                  | Escenario 3 — SaaS multi-tenant                     |
| ---------------------- | -------------------------------- | -------------------------------------------------------------- | --------------------------------------------------- |
| **Qué incluye**        | Catálogo + pedido por WhatsApp   | Carrito, checkout, pagos locales, factura digital, panel admin | Varias tiendas sobre una instancia (nuestro modelo) |
| **Inversión inicial**  | $300–650                         | $1.000–2.500                                                   | $800–1.200                                          |
| **Mensualidad**        | $25–55                           | $49–99                                                         | $49–149                                             |
| **TCO 3 años**         | ~$1.200–2.600                    | ~$2.800–6.000                                                  | ~$2.600–6.600                                       |
| **Encaja si responde** | P4 = catálogo, P19 = indiferente | P4 = carrito/mixto, P10 = sí                                   | P13 = nosotros, P19 = suscripción                   |

**Referencias del mercado venezolano 2026:** landing $300–570 · catálogo $600–905 · tienda Woo $600–1.500 · mantenimiento $30–100/mo · suscripciones $15–49/mo.

---

## 2. Qué mueve el precio

| Variable                                       | Impacto estimado      |
| ---------------------------------------------- | --------------------- |
| Productos por encima de 100                    | +$0,50–2 por producto |
| Facturación digital SENIAT                     | +$100–300             |
| Pasarela de tarjeta (afiliación + integración) | +$150–300             |
| Multi-idioma o multi-moneda                    | +$200–400             |
| Producción de contenido (fotos/textos)         | +$100–500             |
| Integración con inventario/ERP                 | +$300–1.000           |
| Entrega urgente (<2 semanas)                   | +20–30%               |
| Multi-sede                                     | +$150–400             |

---

## 3. Costo interno y margen (no compartir)

|                       | WordPress                  | Modelo propio (Astro + Cloudflare)                                 |
| --------------------- | -------------------------- | ------------------------------------------------------------------ |
| Hosting               | $10–40/mo                  | ~$0–2/mo                                                           |
| Licencias             | $37–86/mo ($443–1.026/año) | $0                                                                 |
| Mantenimiento (horas) | 2–4 h/mo                   | 1–2 h/mo                                                           |
| **Margen a $49/mo**   | **~$12/mo**                | **~$48/mo**                                                        |
| Inversión oculta      | —                          | 150–400 h de build (panel admin, facturación, pagos, multi-tenant) |

**Lectura:** a $49/mo, WordPress no cierra (las licencias se comen el margen). El modelo propio sí, pero solo amortizado entre clientes: punto de equilibrio ~3–10 clientes. Para un cliente único, conviene vender proyecto (Escenario 2), no suscripción.

---

## 4. Supuestos y exclusiones

**Supuestos de la estimación:**

- Mano de obra local: $8–15/h (junior/DIY), $15–25/h (freelance con experiencia).
- 50 productos cargados; onboarding de 3–6 h.
- Hosting local o internacional básico; dominio aparte.

**No incluye:**

- IVA (16% general).
- Dominio (si el cliente no lo tiene).
- Comisiones de pasarela (3–5% en tarjeta; 0–1% en Pago Móvil/transferencia).
- Hardware fiscal o afiliación bancaria.
- Soporte fuera de horario o SLA.
- Cambios de alcance posteriores a la aprobación.

---

## 5. Próximo paso

1. Jesus David responde la encuesta (`encuesta-cliente-v0.md`).
2. Se mapean las respuestas al escenario correspondiente.
3. Se reemplaza este documento por una cotización cerrada con alcance, plazos y exclusiones.
