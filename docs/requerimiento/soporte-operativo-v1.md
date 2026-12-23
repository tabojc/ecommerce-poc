# Soporte operativo — modelo de dos niveles

---

## 1. Quién hace qué

| Actividad                        | L1 — Jesus David | L2 — Juan      |
| -------------------------------- | ---------------- | -------------- |
| Atención al cliente por WhatsApp | ✅               | —              |
| Cambios de menú y precios        | ✅               | —              |
| Dudas de uso del encargado       | ✅               | —              |
| Verificar si un pedido llegó     | ✅               | —              |
| Configuración de plugins         | ❌               | ✅             |
| Hosting, DNS, SSL                | ❌               | ✅             |
| Pasarelas de pago                | ❌               | ✅             |
| Base de datos                    | ❌               | ✅             |
| Facturación fiscal               | ❌               | ✅             |
| Cambios de alcance               | ❌               | ✅ (se cotiza) |

---

## 2. Regla de oro

**Si no sabe, no improvisa.** Frase exacta:

> "Lo reviso con el equipo técnico y te confirmo hoy."

**No tocar nunca:** hosting, DNS, SSL, plugins, base de datos, pasarelas de pago, archivos del tema.

El acceso de Jesus David debe ser **gestor de la tienda**, no administrador, y sin acceso al hosting.

---

## 3. Escalamiento

- **Canal:** grupo interno de WhatsApp (nunca el grupo del cliente).
- **Formato:** cliente + qué pasa + qué probó + urgencia.
- **SLA:**
  - Crítico (sitio caído, no se puede cobrar): **< 30 min**.
  - Alto (no llegan pedidos): **< 2 h**.
  - Normal: **< 8 h hábiles**.
- **Registro:** una hoja simple con fecha, cliente, problema, quién resolvió y estado.

---

## 4. Topes

- **L1:** 4 h por cliente por mes.
- **L2:** 4 h por cliente por mes.
- **Excedente:** se factura al cliente o se sube el plan. No se absorbe.

---

## 5. Runbook inicial (10 casos)

1. **No llega el pedido** → revisar bandeja, estado y spam; luego plugin.
2. **Precio mal** → corregir en el producto; verificar caché.
3. **No se puede pagar** → pasarela, credenciales, saldo, banco.
4. **Sitio lento o caído** → hosting, Cloudflare, logs.
5. **Imagen no carga** → ruta del archivo y almacenamiento.
6. **Pedido duplicado** → estado, webhook, idempotencia.
7. **Cliente no recibe confirmación** → plantilla, número, opt-in.
8. **Motorizado no ve la orden** → asignación, app, permisos.
9. **Menú desactualizado** → caché y fecha de publicación.
10. **SSL vencido** → renovación y DNS.

---

## 6. Compensación

- **40%** del soporte mensual para JD.
- **60%** para Juan, que cubre L2 y la infraestructura.
- Garantía de 30 días: **Juan** (bugs, no comisión para JD).
- Si L1 resuelve menos de la mitad de los tickets, el runbook falla: se revisa o se ajusta el split.

---

## 7. Métricas mínimas

- Tickets por mes.
- % resueltos en L1.
- Tiempo de primera respuesta.
- Horas L1 vs. L2.

Si L2 crece más que L1, el problema es de documentación, no de personas.
