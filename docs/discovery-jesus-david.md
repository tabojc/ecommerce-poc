# DISCOVERY — Jesús David (Product Owner)

_Completar ANTES de firmar. Respuestas honestas = negocio alineado._

---

## FORMATO

**P:** Pregunta  
**R1 (Nosotros):** Nuestra suposición / realidad técnica  
**R2 (Tú):** Tu respuesta real — completala vos

---

## 0. PREGUNTAS INCÓMODAS (AHORA, PARA EVITAR PROBLEMAS DESPUÉS)

**P0.1: ¿Cuánto dinero PUEDES Y QUIERES poner HOY en este negocio?**  
R1: $0 (ponemos código, operación, riesgo técnico)  
R2: _______________________________________________________________

**P0.2: Si NO pones dinero, ¿esperás tener % de la empresa (equity)? ¿Cuánto?**  
R1: Sin capital → 0% equity. Comisión premium por vender.  
R2: _______________________________________________________________

**P0.3: ¿Aceptás que tu % (si hay) tenga vesting 3 años / cliff 1 año?**  
R1: Sí, obligatorio para todos.  
R2: _______________________________________________________________

**P0.4: ¿Cuántos contactos de restaurantes CALIENTES tenés HOY para llamar?**  
R1: 0 (nuestra red es técnica, no restaurantes)  
R2: _______________________________________________________________

**P0.5: ¿Cuál es tu "línea roja" — si pasa esto, te vas?**  
R1: Que pidas features fuera de scope sin ajustar precio/tiempo. Que no haya exclusividad vertical.  
R2: _______________________________________________________________

**P0.6: ¿Cuál es MI "línea roja"?**  
R1: Que no pongas capital ni actividad comercial medible y quieras >20% equity. Que cambies precios sin consultarme costos.  
R2: _______________________________________________________________

---

## 1. EL NEGOCIO EN SIMPLE

**P1.1: ¿Qué problema EXACTO le resolvemos a un dueño de restaurante en Maracay hoy?**  
R1: 1) Nuevo canal de venta web propio (sin apps de terceros) 2) Conciliación bancaria fácil: cliente paga → operador ve pago → click "Pagado" → match automático con la orden. Hoy buscan manualmente los últimos 4-6 dígitos de la referencia en el banco. Opcional: suben CSV/texto crudo del banco y hacemos match automático.  
R2: _______________________________________________________________

**P1.2: ¿Cuál es el dolor #1 que hace que diga "SÍ, ¿dónde firmo?"?**  
R1: "Pierdo horas conciliando pagos a mano y me quitan 20% por cada pedido."  
R2: _______________________________________________________________

**P1.3: ¿Qué NO hace esta versión y está bien que no haga?**  
R1: No es ERP, no es nómina, no es inventario avanzado, no es marketplace. Solo: pedidos + pagos + cocina + delivery + factura.  
R2: _______________________________________________________________

**P1.4: En 12 meses, ¿cómo se ve "éxito" para VOS?**  
R1: 10-15 restós en Maracay/Valencia, $2-3k MRR, yo operando sin ayuda externa.  
R2: _______________________________________________________________

**P1.5: En 12 meses, ¿cómo se ve "éxito" para el negocio (si entra inversor)?**  
R1: $10k MRR, 50+ restós, equipo 2-3 personas, listos para ronda seed.  
R2: _______________________________________________________________

---

## 2. EL CLIENTE REAL (DE LO GENERAL A LO ESPECÍFICO)

**P2.1: Describime UN dueño de restaurante real que conozcás y que compraría esto.**  
R1: Dueño único, 1-2 locales, 100-200 pedidos/mes, usa WhatsApp + Pago Móvil/Zelle, factura en Seniat, tiene 1-2 motorizados, pierde horas conciliando pagos a mano (busca últimos 4-6 dígitos en banco), paga $150-300/mes en comisiones si usa apps.  
R2: _______________________________________________________________

**P2.2: ¿Cuánto factura realmente ese restaurante al mes?**  
R1: $500-1,500 USD/mes (ticket $3-5, 150-300 pedidos).  
R2: _______________________________________________________________

**P2.3: ¿Por qué ESE dueño NO usa Yummy/PedidosYa hoy (o quiere irse)?**  
R1: 1) Le quitan 15-25% por pedido 2) Le retienen la plata 15 días 3) No resuelve su dolor real: conciliar pagos (igual tiene que buscar referencias a mano) 4) Pierde relación directa con cliente.  
R2: _______________________________________________________________

**P2.4: ¿Cuál es la objeción REAL que va a poner (no la excusa, la real)?**  
R1: "No sé tecnología / Me da miedo que falle / Mi hijo maneja el WhatsApp."  
R2: _______________________________________________________________

**P2.5: ¿Cuántos como ese conocés y podés llamar ESTA SEMANA?**  
R1: 0  
R2: _______________________________________________________________

---

## 3. EL PRODUCTO MÍNIMO PARA COBRAR

**P3.1: ¿Qué 5 cosas TIENEN que funcionar para cobrarle al primer cliente?**  
R1: 1) Ver menú y armar pedido 2) Elegir delivery/retiro 3) Pagar (Pago Móvil/Zelle/efectivo) y que operador verifique 4) Panel: aprobar → cocina → delivery 5) **Conciliación: lista de órdenes con estado "Pendiente/Pagado", click en "Pagado" + match automático por últimos 4-6 dígitos de referencia, opcional: subir CSV/texto banco para match masivo**  
R2: _______________________________________________________________

**P3.2: ¿Qué dejamos para DESPUÉS de los primeros 5 clientes?**  
R1: Puntos/loyalty, CRM, inventario auto, app motorizado, marketplace, API contador.  
R2: _______________________________________________________________

**P3.3: ¿Qué tan crítico es que funcione SIN internet (offline)?**  
R1: Crítico. Maracay tiene cortes diarios. Sin esto no vendemos. Requiere 2-3 semanas extra.  
R2: _______________________________________________________________

**P3.4: ¿Impresoras fiscales (Seniat) ahora o después?**  
R1: Después. v1 = factura PDF legal + CSV para contador. Impresoras = hardware + drivers + certificación.  
R2: _______________________________________________________________

**P3.5: ¿Un mismo sistema para TODOS los restaurantes (multi-tenant) o uno por cliente?**  
R1: Multi-tenant real. 1 código, 1 deploy, N restaurantes aislados. Costo extra por cliente = ~$5/mes.  
R2: _______________________________________________________________

---

## 4. CÓMO VENDEMOS

**P4.1: Tu proceso de venta real, paso a paso.**  
R1: No vendo. Yo: demo técnica + onboarding técnico + soporte.  
R2: _______________________________________________________________

**P4.2: ¿Cuánto tarda de "hola" a "firma + pago setup"?**  
R1: Estimamos 2-4 semanas (demo → prueba → propuesta → cierre).  
R2: _______________________________________________________________

**P4.3: ¿Qué material NECESITÁS de mí para vender (y para cuándo)?**  
R1: Demo URL (ya), One-pager PDF (hecho), Calculadora ahorro vs Yummy (pendiente), Contrato cliente (template listo), Video 3 min (pendiente).  
R2: _______________________________________________________________

**P4.4: ¿Cómo respondés a "es caro / no tengo presupuesto"?**  
R1: No manejo objeciones comerciales.  
R2: _______________________________________________________________

**P4.5: ¿Cuántas demos/llamadas REALES te comprometés a hacer POR SEMANA?**  
R1: 0 (no soy vendedor).  
R2: _______________________________________________________________

**P4.6: ¿Quién carga el menú, precios, zonas y capacita al equipo del cliente?**  
R1: Yo: config técnico (30 min). Vos: menú/precios/zonas + capacitación equipo (1-2h).  
R2: _______________________________________________________________

---

## 5. DINERO Y ESTRUCTURA

**P5.1: ¿Preferís: (A) Socio con equity + vesting + comisión, (B) Solo comisión premium, (C) Traer inversor externo y vos comisión?**  
R1: (A) solo si ponés capital real + vesting 3 años. Sino (B) comisión premium. (C) también viable.  
R2: _______________________________________________________________

**P5.2: Si sos socio (A), ¿cuánto ponés y qué % esperás?**  
R1: $20k por 20% + vesting 3 años/cliff 1. Comisión $500/cierre + 15% MRR override.  
R2: _______________________________________________________________

**P5.3: Si sos comisionista (B), ¿qué números te cierran?**  
R1: $600-700/setup + 25% MRR por 24 meses (tope 3x setup). Sin equity.  
R2: _______________________________________________________________

**P5.4: ¿Cuánto necesitás ganar TÚ personalmente en 6 meses? ¿En 12?**  
R1: Yo: $0 a 6m (reinvierto), $1-2k a 12m si MRR > $5k.  
R2: _______________________________________________________________

**P5.5: ¿Quién decide QUÉ se construye (roadmap técnico)?**  
R1: Yo (technical partner). Vos das prioridad comercial.  
R2: _______________________________________________________________

**P5.6: ¿Quién decide PRECIOS, paquetes, descuentos?**  
R1: Vos (Product Owner). Yo doy costos/márgenes.  
R2: _______________________________________________________________

---

## 6. OPERACIÓN Y RIESGOS (LO QUE NADIE PREGUNTA)

**P6.1: ¿Qué pasa si yo (el técnico) me enfermo 2 semanas?**  
R1: Docs completas + runbooks + credenciales en escrow. Otro dev senior opera en 4-8h.  
R2: _______________________________________________________________

**P6.2: ¿Soporte 24/7 real siendo 1 persona técnica?**  
R1: No es 24/7 real hoy. Horario comercial + alertas críticas me despiertan. Meta: support part-time al 3er cliente.  
R2: _______________________________________________________________

**P6.3: ¿Si Cloudflare sube precios o cierra free tier?**  
R1: Migramos a VPS + PostgreSQL + S3 en 2-3 semanas. Costo base ~$50-100/mes. Código es portable.  
R2: _______________________________________________________________

**P6.4: ¿Datos de clientes venezolanos en servidores EE.UU. (Cloudflare)?**  
R1: v1 aceptable. v2: opción D1 local (Cloudflare) o servidor en VE.  
R2: _______________________________________________________________

**P6.5: ¿Cuál es tu mayor miedo técnico que NO te digo?**  
R1: Límites reales de D1 (no documentados), Pago Móvil sin API oficial (scraping frágil), impresoras fiscales.  
R2: _______________________________________________________________

---

## 7. CIERRE Y PRÓXIMO PASO

**P7.1: Si esto alinea, ¿firmamos term sheet ESTA SEMANA?**  
R1: Sí, tengo term sheet listo para las 3 opciones.  
R2: _______________________________________________________________

**P7.2: Primera demo conjunta ¿cuándo?**  
R1: Esta semana (demo URL + seed restaurante listo).  
R2: _______________________________________________________________

**P7.3: ¿Me das lista de 10 contactos para llamar YA?**  
R1: 0 (mi red no es restaurantes).  
R2: _______________________________________________________________

---

## FIRMA DE ALINEAMIENTO

> Confirmamos: leímos todas las respuestas del otro, discutimos desalineaciones, acordamos base para term sheet.

**Technical Partner**  
Nombre: _______________ Fecha: ___________ Firma: _______________

**Product Owner (Jesús David)**  
Nombre: _______________ Fecha: ___________ Firma: _______________

---

## ANEXO: TERM SHEET RÁPIDO (Completar post-discovery)

| Término          | Valor                                                                           |
| ---------------- | ------------------------------------------------------------------------------- |
| Estructura       | [ ] Socio Inversor [ ] Comisionista Premium [ ] Inversor Externo + Comisionista |
| Capital (PO)     | $__________                                                                     |
| Equity (PO)      | ____% (vesting 3a / cliff 1a)                                                   |
| Comisión Setup   | $____/cierre                                                                    |
| Override MRR     | ____% (tope: ____ meses / ____x setup)                                          |
| Mínimo actividad | ____ demos/mes, ____ cierres/trim                                               |
| Exclusividad     | Vertical: ________                                                              | País: ________ | Meses: ____ |
| SLA Técnico      | Uptime ____%                                                                    | Crítico ____h  |

---

_v1.0 — 2026-12-07 — Confidencial entre socios._
