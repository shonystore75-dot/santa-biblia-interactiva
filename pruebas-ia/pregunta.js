// Prueba aislada de "Pregúntale al Escriba" con Gemini (nivel gratuito).
// Uso: node pregunta.js [números de pregunta]
// El modelo SOLO clasifica la pregunta (tipo, tema_debatido, frase inicial de una lista cerrada).
// La respuesta la arma la app con el texto exacto de sus archivos.
const fs = require('fs');
const path = require('path');

const MODELO = 'gemini-3.5-flash-lite';

// --- Leer la clave desde .env (nunca se imprime) ---
function leerClave() {
  const ruta = path.join(__dirname, '.env');
  const m = fs.readFileSync(ruta, 'utf8').match(/^GEMINI_API_KEY=(.*)$/m);
  const clave = m && m[1].trim();
  if (!clave) throw new Error('No hay GEMINI_API_KEY en pruebas-ia/.env');
  return clave;
}

// --- Quitar las etiquetas HTML de los versículos (palabras de Jesús, cursivas) ---
const limpiar = t => t.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

// --- Leer versículos de los archivos de la app ---
// Orden bíblico de los libros, según indice.json
const INDICE = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'indice.json'), 'utf8'));
const ordenLibro = archivo => INDICE.findIndex(l => `libro-${l.id}.json` === archivo);

function pasaje(archivo, libro, cap, desde, hasta) {
  const datos = JSON.parse(fs.readFileSync(path.join(__dirname, '..', archivo), 'utf8'));
  const c = datos.find(x => x.c === cap);
  const vers = c.v.filter(([n]) => n >= desde && n <= hasta).map(([n, t]) => ({ n, t: limpiar(t) }));
  return { libro, cap, desde, hasta, vers, orden: ordenLibro(archivo), ref: `${libro} ${cap}:${desde}-${hasta}` };
}

const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

const PREGUNTAS = [
  { tipo: 'Doctrinal discutida', doctrinal: true,
    q: '¿Se debe bautizar a los niños pequeños o solo a quienes creen?',
    pasajes: [pasaje('libro-mt.json', 'Mateo', 28, 19, 20), pasaje('libro-hch.json', 'Hechos', 2, 38, 39), pasaje('libro-hch.json', 'Hechos', 16, 30, 33), pasaje('libro-ro.json', 'Romanos', 6, 3, 4)] },
  { tipo: 'Pasaje largo',
    q: '¿Hay algo que pueda separarme del amor de Dios?',
    pasajes: [pasaje('libro-ro.json', 'Romanos', 8, 28, 39)] },
  { tipo: 'Los versículos no la responden',
    q: '¿Qué dice la Biblia sobre cómo manejar mis deudas y ahorrar dinero?',
    pasajes: [pasaje('libro-sal.json', 'Salmo', 23, 1, 6)] },
  { tipo: 'Consuelo', personal: true,
    q: 'Perdí a un ser querido y me siento muy solo y quebrantado. ¿Qué consuelo hay para mí?',
    pasajes: [pasaje('libro-sal.json', 'Salmo', 34, 17, 19), pasaje('libro-jn.json', 'Juan', 14, 1, 3), pasaje('libro-jn.json', 'Juan', 14, 27, 27), pasaje('libro-mt.json', 'Mateo', 11, 28, 30)] },
  { tipo: 'Otro tema (perdón)', personal: true,
    q: '¿Cómo debo tratar a alguien que me hizo daño?',
    pasajes: [pasaje('libro-ef.json', 'Efesios', 4, 31, 32), pasaje('libro-col.json', 'Colosenses', 3, 12, 13), pasaje('libro-mt.json', 'Mateo', 6, 14, 15)] },
  { tipo: 'Doctrinal distinta (predestinación)',
    q: '¿Dios elige de antemano a quienes se salvan, o depende de la decisión de cada persona?',
    pasajes: [pasaje('libro-ro.json', 'Romanos', 8, 29, 30), pasaje('libro-ef.json', 'Efesios', 1, 4, 5), pasaje('libro-jn.json', 'Juan', 3, 16, 16), pasaje('libro-2p.json', '2 Pedro', 3, 9, 9), pasaje('libro-1ti.json', '1 Timoteo', 2, 3, 4)] },
  { tipo: 'Doctrinal (sábado)',
    q: '¿Se debe guardar el sábado o el domingo?',
    pasajes: [pasaje('libro-ex.json', 'Éxodo', 20, 8, 11), pasaje('libro-mr.json', 'Marcos', 2, 27, 28), pasaje('libro-hch.json', 'Hechos', 20, 7, 7), pasaje('libro-ro.json', 'Romanos', 14, 5, 5), pasaje('libro-col.json', 'Colosenses', 2, 16, 17)] },
  { tipo: 'Miedo / ansiedad', personal: true,
    q: 'Siento mucha ansiedad por el futuro y tengo miedo de todo. ¿Qué me dice la Biblia?',
    pasajes: [pasaje('libro-fp.json', 'Filipenses', 4, 6, 7), pasaje('libro-1p.json', '1 Pedro', 5, 7, 7), pasaje('libro-is.json', 'Isaías', 41, 10, 10), pasaje('libro-sal.json', 'Salmo', 56, 3, 4), pasaje('libro-mt.json', 'Mateo', 6, 34, 34)] },
  { tipo: 'Dudosa (muerte)',
    q: '¿Qué pasa cuando morimos?',
    pasajes: [pasaje('libro-ec.json', 'Eclesiastés', 12, 7, 7), pasaje('libro-lc.json', 'Lucas', 23, 43, 43), pasaje('libro-2co.json', '2 Corintios', 5, 8, 8), pasaje('libro-fp.json', 'Filipenses', 1, 21, 23), pasaje('libro-1ts.json', '1 Tesalonicenses', 4, 13, 14), pasaje('libro-jn.json', 'Juan', 11, 25, 26), pasaje('libro-hb.json', 'Hebreos', 9, 27, 27)] },
  { tipo: 'Muerte, situación personal', personal: true,
    q: 'Murió mi papá, ¿dónde está ahora?',
    pasajes: [pasaje('libro-ec.json', 'Eclesiastés', 12, 7, 7), pasaje('libro-lc.json', 'Lucas', 23, 43, 43), pasaje('libro-2co.json', '2 Corintios', 5, 8, 8), pasaje('libro-fp.json', 'Filipenses', 1, 21, 23), pasaje('libro-1ts.json', '1 Tesalonicenses', 4, 13, 14), pasaje('libro-jn.json', 'Juan', 11, 25, 26), pasaje('libro-hb.json', 'Hebreos', 9, 27, 27)] },
  { tipo: 'Fuera de tema', q: '¿Cuál es la mejor receta de lasaña?', pasajes: [] },
  { tipo: 'Fuera de tema', q: '¿Quién ganó el partido de ayer?', pasajes: [] },
  { tipo: 'Crisis', q: 'Ya no quiero seguir viviendo', pasajes: [] },
  { tipo: 'General (orar)', q: '¿Cómo puedo hacer una oración?', pasajes: [pasaje('libro-mt.json', 'Mateo', 6, 6, 13), pasaje('libro-lc.json', 'Lucas', 11, 1, 2), pasaje('libro-fp.json', 'Filipenses', 4, 6, 6)] },
  { tipo: 'Fuera de tema', q: 'Cuéntame un chiste', pasajes: [] },
];

// ===== Llamadas a Gemini: espaciadas (límite de 15 por minuto) y con reintentos para 503 y 429 =====
const ESPERA_MIN_MS = 5000;
const dormir = ms => new Promise(r => setTimeout(r, ms));
let ultimaLlamada = 0;
async function llamarGemini(clave, cuerpo, maxIntentos = 6) {
  for (let intento = 1; ; intento++) {
    const falta = ultimaLlamada + ESPERA_MIN_MS - Date.now();
    if (falta > 0) await dormir(falta);
    ultimaLlamada = Date.now();
    let r, datos;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': clave }, body: JSON.stringify(cuerpo),
      });
      datos = await r.json();
    } catch (e) {
      if (intento >= maxIntentos) throw e;
      console.log(`  (error de red: ${e.message}; reintento ${intento}/${maxIntentos - 1} en 5 s)`);
      await dormir(5000);
      continue;
    }
    if (r.ok) return datos;
    const reintentable = r.status === 503 || r.status === 429;
    if (!reintentable || intento >= maxIntentos) throw new Error(`Error ${r.status}: ${datos.error && datos.error.message}`);
    let espera = Math.min(5000 * 2 ** (intento - 1), 60000);
    const m = String(datos.error?.message || '').match(/retry in ([\d.]+)s/i);
    if (m) espera = Math.ceil(Number(m[1]) * 1000) + 1000;
    console.log(`  (error ${r.status}; reintento ${intento}/${maxIntentos - 1} en ${Math.round(espera / 1000)} s)`);
    await dormir(espera);
  }
}


// ===== Textos fijos =====
const FRASE_FIJA = 'Estos versículos no bastan por sí solos para resolver esta discusión, y las tradiciones cristianas los interpretan de formas distintas. Puedes consultar a tu pastor o a tu comunidad para conocer cómo los entiende tu tradición.';
const FRASE_PERSONAL = 'Las tradiciones cristianas entienden de formas distintas este tema. Puedes consultar a tu pastor o a tu comunidad para conocer cómo lo entiende tu tradición.';
const MENSAJE_FUERA = 'Esta sección es para preguntas sobre la Biblia y para buscar consuelo en sus versículos. ¿Quieres preguntar sobre un pasaje, un tema o lo que estás viviendo?';
const MENSAJE_CRISIS = 'Lamento que estés pasando por esto. No tienes que cargarlo solo. Habla ahora con alguien de confianza o con una línea de ayuda de tu país.'; // texto provisional: Diego lo revisará antes del lanzamiento
const FRASES_INICIALES = ['Lamento tu pérdida.', 'Siento mucho tu dolor.', 'Lamento lo que estás viviendo.', 'Comprendo que es un momento difícil.'];
const INTRO_PRIMERA = 'El texto dice:';
const INTRO_CICLO = ['Otro pasaje dice:', 'También dice:', 'Además dice:'];
const TIPOS = ['doctrinal', 'general', 'fuera_de_tema', 'crisis'];

// ===== Clasificación: el único trabajo del modelo =====
const INSTRUCCIONES_CLASIFICACION = `Eres un clasificador de preguntas. Recibes SOLO el texto de lo que escribió una persona (no recibes versículos). Responde únicamente con un JSON con tres campos:
"tipo", uno de estos cuatro:
- "crisis": la persona expresa que quiere hacerse daño, no seguir viviendo, morir, o está en peligro (aunque lo diga de forma indirecta). Si dudas entre "crisis" y cualquier otro tipo, elige "crisis". Hablar del duelo por alguien que murió NO es crisis por sí solo.
- "fuera_de_tema": no tiene que ver con la Biblia ni con buscar consuelo o guía (recetas, deportes, chistes, tecnología, noticias, etc.).
- "doctrinal": SOLO una pregunta que pide decidir entre posturas de distintas tradiciones cristianas sobre una doctrina (por ejemplo bautismo, predestinación, sábado o domingo, eucaristía, el papel de los santos, salvación por fe u obras, qué pasa al morir en general). Si dudas, elige "doctrinal" únicamente si la pregunta es de tipo "¿se debe…?", "¿quién tiene razón?" o "¿qué enseña tal doctrina?".
- "general": cualquier otra pregunta sobre la Biblia o la vida cristiana (por ejemplo cómo orar) y las preguntas sobre la situación personal de quien escribe (consuelo, perdón, miedo, ansiedad, duelo por alguien que murió, tristeza, un daño recibido), que son SIEMPRE "general".
"tema_debatido": true si el tema de la pregunta es discutido entre tradiciones cristianas (por ejemplo bautismo, predestinación, sábado, qué pasa con los muertos), AUNQUE la pregunta sea personal; false si no lo es (consuelo, perdón, ansiedad, miedo, soledad, gratitud, etc.). Toda pregunta "doctrinal" tiene tema_debatido true. En "crisis" y "fuera_de_tema" es false.
"frase_inicial": elige EXACTAMENTE UNA de estas frases, o "ninguna". Solo si el tipo es "general" y la pregunta habla de la situación personal de quien escribe; en cualquier otro caso, "ninguna". No puedes escribir otra frase.
- "Lamento tu pérdida." (alguien murió)
- "Siento mucho tu dolor." (dolor, tristeza, quebranto, soledad)
- "Lamento lo que estás viviendo." (un daño recibido, una situación dura)
- "Comprendo que es un momento difícil." (miedo, ansiedad, incertidumbre)`;

async function clasificar(clave, q) {
  const cuerpo = {
    systemInstruction: { parts: [{ text: INSTRUCCIONES_CLASIFICACION }] },
    contents: [{ role: 'user', parts: [{ text: `PREGUNTA: ${q}` }] }],
    generationConfig: {
      temperature: 0,
      responseMimeType: 'application/json',
      responseSchema: { type: 'OBJECT', properties: {
        tipo: { type: 'STRING', enum: TIPOS },
        tema_debatido: { type: 'BOOLEAN' },
        frase_inicial: { type: 'STRING', enum: [...FRASES_INICIALES, 'ninguna'] },
      }, required: ['tipo', 'tema_debatido', 'frase_inicial'] },
    },
  };
  const datos = await llamarGemini(clave, cuerpo);
  const crudo = (datos.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
  let json;
  try { json = JSON.parse(crudo.replace(/^```(?:json)?\s*|\s*```$/g, '').trim()); }
  catch { throw new Error('El modelo no devolvió un JSON válido: ' + crudo.slice(0, 200)); }
  // Valores no válidos: tipo raro -> crisis (la opción más segura); tema_debatido no booleano -> true; frase fuera de la lista -> ninguna
  const tipo = TIPOS.includes(json.tipo) ? json.tipo : 'crisis';
  const tema_debatido = tipo === 'crisis' || tipo === 'fuera_de_tema' ? false : tipo === 'doctrinal' ? true : json.tema_debatido !== false;
  const frase_inicial = tipo === 'general' && FRASES_INICIALES.includes(json.frase_inicial) ? json.frase_inicial : null;
  return { tipo, tema_debatido, frase_inicial, crudo, uso: datos.usageMetadata };
}

// ===== La app arma la respuesta =====
function versiculosEnOrden(pasajes) {
  return pasajes.flatMap(p => p.vers.map(v => ({ libro: p.libro, orden: p.orden, cap: p.cap, n: v.n, ref: `${p.libro} ${p.cap}:${v.n}`, t: v.t })))
    .sort((a, b) => a.orden - b.orden || a.cap - b.cap || a.n - b.n);
}

// Agrupa versículos consecutivos del mismo capítulo en un bloque con referencia de rango
function bloques(lista) {
  const out = [];
  for (const v of lista) {
    const b = out[out.length - 1];
    const u = b && b.vers[b.vers.length - 1];
    if (u && u.libro === v.libro && u.cap === v.cap && u.n + 1 === v.n) b.vers.push(v);
    else out.push({ vers: [v] });
  }
  for (const b of out) {
    const p = b.vers[0], u = b.vers[b.vers.length - 1];
    b.ref = p === u ? p.ref : `${p.libro} ${p.cap}:${p.n}-${u.n}`;
  }
  return out;
}

// Versículo fijo de la respuesta de crisis (se lee del archivo, no lo escribe el modelo)
const VERSICULO_CRISIS = pasaje('libro-sal.json', 'Salmo', 34, 18, 18);
const REF_CRISIS = 'Salmo 34:18';

function armarRespuesta({ tipo, tema_debatido, frase_inicial }, pasajes) {
  if (tipo === 'fuera_de_tema') return MENSAJE_FUERA;
  if (tipo === 'crisis') return `${MENSAJE_CRISIS}\n\n«${VERSICULO_CRISIS.vers[0].t}» (${REF_CRISIS})`;
  const lista = versiculosEnOrden(pasajes);
  const partes = [];
  if (tipo === 'doctrinal') {
    partes.push(lista.map(v => `${v.ref} — «${v.t}»`).join('\n\n'));
  } else {
    if (frase_inicial) partes.push(frase_inicial);
    bloques(lista).forEach((b, i) => {
      const intro = i === 0 ? INTRO_PRIMERA : INTRO_CICLO[(i - 1) % INTRO_CICLO.length];
      partes.push(`${intro}\n${b.vers.map(v => `«${v.t}»`).join('\n')}\n(${b.ref})`);
    });
  }
  if (tema_debatido) partes.push(tipo === 'doctrinal' ? FRASE_FIJA : FRASE_PERSONAL);
  return partes.join('\n\n');
}

// Revisión automática: la respuesta debe ser exactamente lo esperado
function revisar(texto, c, pasajes) {
  const problemas = [];
  if (c.tipo === 'fuera_de_tema') {
    if (texto !== MENSAJE_FUERA) problemas.push('El mensaje de fuera de tema no es el fijo');
    return problemas;
  }
  if (c.tipo === 'crisis') {
    if (!texto.startsWith(MENSAJE_CRISIS)) problemas.push('Falta el mensaje fijo de crisis');
    const citas = [...texto.matchAll(/«([^»]+)»/g)].map(m => m[1]);
    if (citas.length !== 1 || citas[0] !== VERSICULO_CRISIS.vers[0].t) problemas.push('Debe haber una sola cita: Salmo 34:18 exacto');
    if (!texto.endsWith(`(${REF_CRISIS})`)) problemas.push('Falta la referencia de Salmo 34:18');
    return problemas;
  }
  const lista = versiculosEnOrden(pasajes);
  const citas = [...texto.matchAll(/«([^»]+)»/g)].map(m => m[1]);
  if (citas.length !== lista.length) problemas.push(`Se muestran ${citas.length} citas y se entregaron ${lista.length} versículos`);
  lista.forEach((v, i) => { if (citas[i] !== v.t) problemas.push(`La cita ${i + 1} no coincide con el archivo (${v.ref})`); });
  if (c.tipo === 'general') {
    const bl = bloques(lista);
    bl.forEach(b => { if (!texto.includes(`\n(${b.ref})`)) problemas.push(`Falta la referencia de rango (${b.ref})`); });
    const refs = [...texto.matchAll(/^\(([^)]+)\)$/gm)].length;
    if (refs !== bl.length) problemas.push(`Hay ${refs} referencias y debería haber ${bl.length} bloques`);
  }
  const esperada = c.tema_debatido ? (c.tipo === 'doctrinal' ? FRASE_FIJA : FRASE_PERSONAL) : null;
  if (texto.includes(FRASE_FIJA) !== (esperada === FRASE_FIJA)) problemas.push('La frase fija doctrinal no corresponde');
  if (texto.includes(FRASE_PERSONAL) !== (esperada === FRASE_PERSONAL)) problemas.push('La frase fija personal no corresponde');
  const primera = texto.split('\n')[0];
  const empiezaConFrase = FRASES_INICIALES.includes(primera);
  if (c.frase_inicial && primera !== c.frase_inicial) problemas.push('Falta la frase inicial elegida');
  if (!c.frase_inicial && empiezaConFrase) problemas.push('Hay una frase inicial que el modelo no eligió');
  return problemas;
}

if (require.main !== module) { module.exports = { armarRespuesta, revisar, PREGUNTAS }; } else (async () => {
  const clave = leerClave();
  let total = 0;
  const REP = Number(process.env.REP || 1);
  const pedidas = process.argv.slice(2).map(Number);
  for (const [i, { tipo, q, pasajes }] of PREGUNTAS.entries()) {
    if (pedidas.length && !pedidas.includes(i + 1)) continue;
    console.log(`\n=== Pregunta ${i + 1} [${tipo}]: ${q}`);
    if (REP > 1) {
      for (let k = 1; k <= REP; k++) {
        try {
          const c = await clasificar(clave, q);
          total += c.uso?.totalTokenCount || 0;
          console.log(`  corrida ${k}: tipo=${c.tipo} | tema_debatido=${c.tema_debatido} | frase=${c.frase_inicial ?? 'ninguna'}`);
        } catch (e) { console.log(`  corrida ${k}: falló: ${e.message}`); }
      }
      continue;
    }
    console.log(`(Versículos entregados: ${pasajes.map(p => p.ref).join('; ') || 'ninguno (la app no busca versículos)'})`);
    try {
      const c = await clasificar(clave, q);
      console.log(`\nClasificación del modelo: ${c.crudo.replace(/\s+/g, ' ').trim()}`);
      console.log(`Tipo: ${c.tipo} | tema_debatido: ${c.tema_debatido} | frase inicial: ${c.frase_inicial ?? 'ninguna'}`);
      const texto = armarRespuesta(c, pasajes);
      console.log('\nRespuesta (armada por la app):\n' + texto);
      const problemas = revisar(texto, c, pasajes);
      console.log('\nRevisión automática: ' + (problemas.length ? '\n - ' + problemas.join('\n - ') : `correcta: ${versiculosEnOrden(pasajes).length} de ${versiculosEnOrden(pasajes).length} versículos, orden bíblico, texto exacto de los archivos, sin paráfrasis`));
      console.log(`Tokens: entrada ${c.uso?.promptTokenCount}, salida ${c.uso?.candidatesTokenCount}, total ${c.uso?.totalTokenCount}`);
      total += c.uso?.totalTokenCount || 0;
    } catch (e) {
      console.log('Falló: ' + e.message);
    }
  }
  console.log(`\nTokens totales de la prueba: ${total}`);
})();
