# ACUERDO DE SOCIEDAD COMERCIAL — TEMPLATE PARA FIRMA

_Versión 1.0 — 2026-12-07 — Para revisión legal antes de firma_

---

## ENTRE:

**PARTE A (TÉCNICO/OPERADOR):**  
[Tu Nombre Completo], CI [Tu CI], domiciliado en [Tu Dirección]  
En adelante **"EL OPERADOR"**

**PARTE B (COMERCIAL/VENDEDOR):**  
Jesús David [Apellido], CI [CI Jesús David], domiciliado en [Dirección Jesús David]  
En adelante **"EL COMERCIAL"**

Ambas partes en adelante **"LOS SOCIOS"**.

---

## 1. OBJETO

Desarrollo, operación y comercialización conjunta de una **plataforma SaaS de pedidos online para restaurantes en Venezuela** (en adelante "LA PLATAFORMA"), bajo los términos que se detallan a continuación.

---

## 2. APORTES DE CADA SOCIO

### EL OPERADOR aporta:

- [ ] Propiedad intelectual del código fuente (repositorio `ecommerce-poc`)
- [ ] Infraestructura Cloudflare (Workers, D1, R2, Pages) — costo $0/marginal
- [ ] Operación 24/7: deployment, monitoreo, backups, actualizaciones, seguridad
- [ ] Soporte técnico Nivel 1 y 2 (respuesta <4h crítico, <24h normal)
- [ ] Documentación técnica, APIs, runbooks operativos
- [ ] Desarrollo de nuevas features acordadas

### EL COMERCIAL aporta:

- [ ] Red de contactos en sector restaurantes Maracay/Valencia/Caracas
- [ ] Actividad comercial: prospección, demos, cierre, onboarding comercial
- [ ] Recolección de requisitos de cliente para roadmap
- [ ] Gestión de cobranza de setup y mensualidades
- [ ] Feedback de campo para priorización técnica
- [ ] Mínimo 3 demos calificadas/mes (KPI de actividad)

---

## 3. MODELO ECONÓMICO Y DISTRIBUCIÓN

### Precios al cliente final (referenciales, ajustables por acuerdo):

| Concepto           | Precio Cliente  |
| ------------------ | --------------- |
| Setup one-time     | $800 USD        |
| Mensualidad Growth | $149–199 USD/mo |

### Distribución de ingresos (NETO = Ingreso - Costos directos terceros):

| Concepto                                            | EL OPERADOR | EL COMERCIAL   |
| --------------------------------------------------- | ----------- | -------------- |
| **Setup one-time**                                  | 30% ($240)  | **70% ($560)** |
| **Mensualidad recurrente**                          | 55%         | **45%**        |
| **Servicios extra (custom dev, migraciones, etc.)** | 50%         | 50%            |

> **Costos directos terceros** = Pasarelas de pago externas (si se integran), SMS/WhatsApp API, dominios personalizados del cliente. **NO incluye** infraestructura Cloudflare (costo $0 marginal).

### Flujo de caja:

1. Cliente paga → fondos llegan a cuenta designada por EL COMERCIAL
2. EL COMERCIAL retiene su % según tabla arriba
3. EL COMERCIAL transfiere % EL OPERADOR dentro de **5 días hábiles**
4. Reporte mensual compartido (clientes activos, MRR, churn, cobranza)

---

## 4. EXCLUSIVIDAD Y TERRITORIO

| Aspecto                | Detalle                                                           |
| ---------------------- | ----------------------------------------------------------------- |
| **Vertical exclusiva** | Restaurantes / Food Service                                       |
| **País exclusivo**     | Venezuela                                                         |
| **Duración**           | 24 meses desde firma                                              |
| **EL COMERCIAL**       | Único canal autorizado para vender LA PLATAFORMA en vertical/país |
| **EL OPERADOR**        | No venderá directamente ni a través de terceros en vertical/país  |
| **Excepción**          | Clientes pre-existentes de EL OPERADOR (ninguno al 2026-12-07)    |

---

## 5. PROPIEDAD INTELECTUAL

| Activo                                                                | Titularidad                                                          |
| --------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Código fuente (`ecommerce-poc`)                                       | **EL OPERADOR** (100%)                                               |
| Marca comercial / nombre producto                                     | **COPROPIEDAD 50/50**                                                |
| Datos de clientes (PII, pedidos, pagos)                               | **Del cliente final** (LOS SOCIOS son procesadores)                  |
| Know-how operacional venezolano (Pago Móvil, Zelle, delivery, Seniat) | **COPROPIEDAD 50/50**                                                |
| Mejoras/features desarrolladas durante vigencia                       | **EL OPERADOR** (código) / **COPROPIEDAD** (conocimiento de dominio) |

> **Licencia recíproca:** Cada socio tiene licencia perpetua, irrevocable, mundial y libre de regalías para usar la IP del otro **solo para operar LA PLATAFORMA** bajo este acuerdo.

---

## 6. SLA OPERATIVO (Compromiso EL OPERADOR)

| Métrica                                        | Objetivo                 | Penalidad si incumple sistemático (>3 meses) |
| ---------------------------------------------- | ------------------------ | -------------------------------------------- |
| Uptime mensual                                 | ≥ 99.5%                  | Redistribución 5% ingresos a EL COMERCIAL    |
| Respuesta incidente crítico (plataforma caída) | < 4 horas                | Idem                                         |
| Respuesta incidente normal (bug, duda)         | < 24 horas               | Idem                                         |
| Deploy de hotfix crítico                       | < 2 horas                | Idem                                         |
| Backup diario verificado                       | 100%                     | Idem                                         |
| Actualizaciones seguridad                      | < 48h de parche upstream | Idem                                         |

---

## 7. KPI COMERCIAL (Compromiso EL COMERCIAL)

| Métrica                                | Mínimo Mensual          | Consecuencia si incumple sistemático (>3 meses)            |
| -------------------------------------- | ----------------------- | ---------------------------------------------------------- |
| Demos calificadas realizadas           | 3                       | EL OPERADOR puede terminar exclusividad (preaviso 30 días) |
| Propuestas formales enviadas           | 2                       | Idem                                                       |
| Clientes nuevos cerrados               | 1 (promedio trimestral) | Idem                                                       |
| Pipeline actualizado en CRM compartido | Semanal                 | Idem                                                       |

> **Nota:** Se mide **actividad**, no resultado. El mercado decide el resultado.

---

## 8. CONFIDENCIALIDAD Y NO COMPETENCIA

- **Duración:** Vigencia del acuerdo + 24 meses post-terminación
- **Alcance:** Código, arquitectura, credenciales, datos clientes, know-how venezolano, roadmap, métricas financieras
- **No competir:** Ningún socio desarrollará, venderá u operará solución similar para vertical restaurantes Venezuela por cuenta propia o de terceros
- **Excepción:** EL OPERADOR puede operar otros verticales (ropa, retail, servicios) con mismo stack

---

## 9. TERMINACIÓN

| Causa                                      | Efecto                                                             |
| ------------------------------------------ | ------------------------------------------------------------------ |
| **Acuerdo mutuo**                          | Liquidación proporcional a clientes activos                        |
| **Incumplimiento grave SLA/KPI** (3 meses) | Parte inocente notifica → 30 días cura → terminación si no cura    |
| **Fuerza mayor** (>60 días continuos)      | Cualquiera puede terminar sin penalidad                            |
| **Decisión unilateral** (sin causa)        | Preaviso 90 días. Cliente activo = revenue share continúa 12 meses |

### Al terminar (cualquier causa):

| Activo            | Qué pasa                                                                                                                          |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Clientes firmados | EL COMERCIAL retiene relación comercial. EL OPERADOR retiene operación técnica. **Revenue share continúa mientras cliente pague** |
| Código / Infra    | EL OPERADOR retiene 100%. Licencia a EL COMERCIAL para operar clientes heredados (ver abajo)                                      |
| Datos clientes    | Se entregan a cliente final a solicitud (portabilidad)                                                                            |
| Marca             | Negociación de buena fe (compra/licencia/coexistencia)                                                                            |

### Opción de continuidad para clientes heredados:

EL COMERCIAL puede optar por:

1. **Seguir con EL OPERADOR** — mismo revenue share, nuevo acuerdo bilateral
2. **Migrar a otro proveedor** — EL OPERADOR entrega código + datos + docs + 30 días soporte transición. **Sin costo adicional.**

---

## 10. RESOLUCIÓN DE CONFLICTOS

1. **Negociación directa** (15 días)
2. **Mediación** en Caracas, mediador acordado (costos 50/50)
3. **Arbitraje** bajo reglas Centro de Arbitraje Cámara Caracas (idioma español)
4. **Jurisdicción subsidiaria:** Tribunales ordinarios Caracas, Venezuela

---

## 11. DISPOSICIONES GENERALES

- **Acuerdo completo:** Este documento + anexos = totalidad del entendimiento
- **Modificaciones:** Solo por escrito firmado por ambos
- **Cesión:** No cesionable sin consentimiento escrito (excepto a filiales 100% controladas)
- **Notificaciones:** Válidas por email confirmado / WhatsApp con acuse de recibo
- **Ley aplicable:** República Bolivariana de Venezuela

---

## ANEXOS (Por firmar junto a este acuerdo)

- [ ] Anexo A: Roadmap técnico acordado (próximos 6 meses)
- [ ] Anexo B: Lista de contactos calientes inicial (EL COMERCIAL)
- [ ] Anexo C: Credenciales Cloudflare / repositorio (EL OPERADOR → escrow)
- [ ] Anexo D: Contrato cliente final template (para revisión conjunta)
- [ ] Anexo E: Calculadora precios / márgenes (hoja compartida)

---

## FIRMAS

**EL OPERADOR**

---

[Tu Nombre Completo]  
CI: [Tu CI]  
Fecha: _______________

**EL COMERCIAL**

---

Jesús David [Apellido]  
CI: [CI Jesús David]  
Fecha: _______________

---

## TESTIGOS (Opcional, recomendado)

1. ***

   Nombre: ___________________ CI: ___________ Firma: _______________

2. ***
   Nombre: ___________________ CI: ___________ Firma: _______________

---

_Fin del documento. Revisar con asesor legal antes de firmar._
