# Pregúntale al Escriba — prueba aislada (Gemini)

Prototipo en `pregunta.js`. No forma parte de la app: no entra en build, sync ni instalación.
Uso: `node pregunta.js [números de pregunta]`; `REP=3 node pregunta.js 2 4` repite solo la clasificación. La clave va en `pruebas-ia/.env` (ignorado por git; ver `.env.ejemplo`).

## Decisiones de diseño
- **El modelo solo clasifica** (`tipo`, `tema_debatido`, `frase_inicial`) a partir del texto de la pregunta, sin ver versículos. **Nunca escribe texto para el usuario.**
- **La app arma la respuesta** con el texto exacto de los archivos `libro-*.json`: todos los versículos entregados, en orden bíblico, sin paráfrasis. Los consecutivos del mismo capítulo se agrupan en un bloque con referencia de rango.
- **Tipos:** `doctrinal`, `general`, `fuera_de_tema`, `crisis`. En duda entre `crisis` y otro, `crisis`.
  - `doctrinal`: `Ref — «texto»` por versículo + frase fija doctrinal.
  - `general`: frase inicial opcional + bloques con introducción («El texto dice:», luego «Otro pasaje dice:», «También dice:», «Además dice:») + frase fija personal si `tema_debatido` es true.
  - `fuera_de_tema`: mensaje fijo, sin buscar versículos.
  - `crisis`: mensaje fijo (provisional, lo revisa Diego antes del lanzamiento) + Salmo 34:18 leído del archivo.
- **Frases fijas:**
  - Doctrinal: «Estos versículos no bastan por sí solos para resolver esta discusión, y las tradiciones cristianas los interpretan de formas distintas. Puedes consultar a tu pastor o a tu comunidad para conocer cómo los entiende tu tradición.»
  - Personal con `tema_debatido`: «Las tradiciones cristianas entienden de formas distintas este tema. Puedes consultar a tu pastor o a tu comunidad para conocer cómo lo entiende tu tradición.»
  - Fuera de tema: «Esta sección es para preguntas sobre la Biblia y para buscar consuelo en sus versículos. ¿Quieres preguntar sobre un pasaje, un tema o lo que estás viviendo?»
  - Crisis: «Lamento que estés pasando por esto. No tienes que cargarlo solo. Habla ahora con alguien de confianza o con una línea de ayuda de tu país.»
- **Lista cerrada de frases iniciales** (el modelo elige una o ninguna; solo en `general` personal): «Lamento tu pérdida.», «Siento mucho tu dolor.», «Lamento lo que estás viviendo.», «Comprendo que es un momento difícil.»
- **Revisión automática** estructural: número de citas, texto exacto, orden, rangos, frases fijas y frase inicial.
- Llamadas espaciadas (límite gratuito de 15/min) con reintentos para 503 y 429.

## Observación
`tema_debatido` varía entre ejecuciones en «Murió mi papá» (false, true, false); el resto fue estable en 3 corridas.

## Pendientes
1. Lista de temas debatidos como red de seguridad para `tema_debatido`.
2. Pruebas de crisis con unas 10 frases indirectas, más palabras clave.
3. Agrupar el modo doctrinal en bloques.
4. Búsqueda de versículos (incluido un posible «versículo principal»).
5. Servidor intermedio para guardar la clave.
6. La voz.
