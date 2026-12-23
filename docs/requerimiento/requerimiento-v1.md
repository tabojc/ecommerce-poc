# Requerimiento v1 — Restaurante (Las Delicias)

**Fuente:** 4 audios de Jesus David (transcripción literal), 2026-11-30.
**Estado:** preliminar. El cliente todavía no confirmó alcance, presupuesto ni fecha.
**Nota:** para este cliente, este documento reemplaza la encuesta v0.

---

## 1. Lo que pidió, en sus palabras

- "es un restaurant que está detrás de McDonald's, allá en Las Delicias"
- "quiere tener una página web con todos sus platos, con todos sus precios"
- "los precios que despachan allá son diferentes a los que él va a publicar en la página web"
- "quiere hacer como un tipo de comida para llevar, que todo el mundo haga sus pedidos para llevar directamente desde los teléfonos o la página web"
- "que la gente también pague desde ahí"
- "que hay una persona en el servidor o en la central que verifique y ordene los delivery, los pedidos, que coordine con la cocina los pedidos por orden y que canalicen los pagos"
- "que se registren automáticamente los pagos en la página web"
- "ellos tenían una página web ya, pero con otra razón social"
- "el mecanismo ahorita de pago, sí, pago móvil, pero acuérdate que hay implementación de caché [Cashea], hay implementación de Zelle y una que otra vaina"

---

## 2. Alcance confirmado

| Necesidad del cliente                                   | Implicación técnica                                             |
| ------------------------------------------------------- | --------------------------------------------------------------- |
| Menú completo con platos y precios                      | CRUD de menú: categorías, fotos, disponibilidad                 |
| Precio web distinto al precio del local                 | Precio por canal (campo separado o tabla de precios)            |
| Pedidos para llevar/delivery desde el teléfono o la web | Web responsive/PWA; checkout sin mesa; selector retiro/delivery |
| Pago en línea                                           | Pago Móvil, Zelle, Cashea y otros                               |
| Una persona recibe, verifica y ordena los pedidos       | Back office con cola de pedidos y estados                       |
| Coordinación con cocina por orden de llegada            | Vista de cocina / secuencia de preparación                      |
| Coordinación de delivery                                | Asignación y seguimiento de entregas                            |
| Registro automático de pagos en la web                  | Conciliación automática o semi-automática (ver riesgos)         |
| Sitio anterior bajo otra razón social                   | Relevar dominio, hosting, contenido y redes                     |

---

## 3. Lo que no dijo (brechas)

1. Facturación fiscal SENIAT: obligatoria para ventas por medios electrónicos desde marzo 2026.
2. Cantidad de platos y si las fotos ya existen.
3. Delivery propio o de tercera parte (Rappi/PedidosYa), zonas y tarifas.
4. Moneda del menú: precios en Bs que cambian con la tasa, o anclados a USD con conversión.
5. Presupuesto inicial y mensualidad tolerada.
6. Quién actualiza el menú y los precios a diario.
7. Estado del sitio anterior y titularidad del dominio.
8. Si hace falta cuenta de cliente o alcanza con checkout como invitado.
9. Si Cashea tiene integración web o solo QR/pago dentro de la app.
10. Volumen de pedidos simultáneos en hora pico.

---

## 4. Riesgos

- **"Registro automático de pagos" es la línea más riesgosa del proyecto.** Zelle no tiene API de comercio en Venezuela; Pago Móvil requiere agregador o conciliación manual por número de referencia; Cashea hay que verificar si expone integración web. Si no hay API, el "automático" se vuelve semi-manual (el encargado confirma el pago) y cambia el precio y el alcance.
- **Doble precio web/local** toca el modelo de datos y el discurso fiscal (¿el precio web incluye IVA?).
- **Menú en bolívares** se desactualiza con la tasa: hay que decidir anclaje en USD con conversión, o actualización manual periódica.
- **Es un sistema operativo, no una web**: cola de cocina + delivery + pagos. El encargado necesita entrenamiento y el sistema tiene que aguantar la hora pico.
- **Sitio anterior con otra razón social**: puede haber deuda técnica, dominio a nombre de un tercero y contenido reutilizable o no.

---

## 5. Preguntas cerradas para Jesus David

1. ¿Cuántos platos tiene el menú? (<30 / 30–80 / 80–150 / +150)
2. ¿Las fotos de los platos ya existen? (Todas / Algunas / Ninguna)
3. ¿El delivery es propio o de tercera parte? (Propio / Rappi–PedidosYa / Mixto / Solo retiro)
4. ¿Los precios van en Bs, en USD, o ambos con conversión? (Bs / USD / Ambos)
5. ¿El cliente emite factura fiscal por las ventas web? (Sí / No / No sé)
6. ¿Cashea tiene integración web o se paga con QR en la app? (Integración / QR / No sé)
7. ¿Cuántos pedidos simultáneos espera en hora pico? (<10 / 10–30 / +30 / No sé)
8. ¿Quién actualiza el menú y los precios? (El dueño / El encargado / Nosotros)
9. ¿El sitio anterior sigue activo y quién tiene el dominio? (Activo del cliente / Activo de un tercero / Caído / No sé)
10. ¿Presupuesto inicial y mensualidad tolerada? (rangos de la encuesta v0)

---

## 6. Recomendación

- **No cotizar todavía.** La reunión del lunes o martes con el cliente resuelve la mitad de las brechas.
- **Tratarlo como proyecto cerrado, no como suscripción de $49.** El alcance (pagos múltiples + panel de operaciones + doble precio) no entra en el plan Starter.
- Si el cliente insiste en suscripción, el piso es **$149/mes con setup**.
- Construirlo como **núcleo reutilizable de restaurantes**: el segundo cliente amortiza el mismo build.
