// Versículo del día (única función para toda la app).
// El día del año marca el punto de partida en versiculos-dia.json; si ese versículo no cabe en este dispositivo
// (máximo MAX_LINEAS, medido con su ancho y su letra) se pasa al siguiente de la lista. Mismo día y mismo dispositivo = mismo versículo.
(function () {
  var MAX_LINEAS = 5;
  var RECORTE_MAX = 64;   // px: lo más que se acorta la imagen del encabezado para llegar a MAX_LINEAS (0 si ya caben)
  var libros = {};

  function json(url) { return fetch(url).then(function (r) { return r.json(); }); }
  function libro(id) { return libros[id] || (libros[id] = json('libro-' + id + '.json')); }

  function diaDelAnio(fecha) {
    return Math.round((Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()) - Date.UTC(fecha.getFullYear(), 0, 0)) / 86400000);
  }

  // Acorta la imagen del encabezado SOLO lo que falte para que quepan MAX_LINEAS, sin llegar al texto que lleva encima.
  function recortarEncabezado(textoEl, zona, limite, encabezado, contenido) {
    encabezado.style.removeProperty('--recorte-hero');
    var falta = Math.ceil(MAX_LINEAS * parseFloat(getComputedStyle(textoEl).lineHeight) - pixelesLibres(textoEl, zona, limite));
    var sobraImagen = Math.floor(encabezado.getBoundingClientRect().bottom - contenido.getBoundingClientRect().bottom - 24);   // 18 px los tapa la zona de abajo
    var recorte = Math.max(0, Math.min(falta, sobraImagen, RECORTE_MAX));
    if (recorte) encabezado.style.setProperty('--recorte-hero', recorte + 'px');
  }

  // Alto disponible para el texto del versículo sin empujar 'limite' (el carrusel) fuera de la zona visible de 'zona'.
  function pixelesLibres(textoEl, zona, limite) {
    var estilo = getComputedStyle(textoEl);
    var actual = textoEl.getBoundingClientRect().height - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom);
    var fondo = limite.getBoundingClientRect().bottom - zona.getBoundingClientRect().top + zona.scrollTop;
    return zona.clientHeight - fondo + actual;
  }

  // Líneas de versículo que caben, con tope MAX_LINEAS.
  function lineasQueCaben(textoEl, zona, limite) {
    var libres = Math.floor((pixelesLibres(textoEl, zona, limite) + 0.5) / parseFloat(getComputedStyle(textoEl).lineHeight));
    return Math.max(0, Math.min(MAX_LINEAS, libres));
  }

  // Mide en una copia invisible: así nunca se ve un versículo que luego se descarta.
  function contarLineas(textoEl, html) {
    var copia = textoEl.cloneNode(false);
    copia.removeAttribute('id');
    copia.style.position = 'absolute';
    copia.style.visibility = 'hidden';
    copia.style.width = textoEl.getBoundingClientRect().width + 'px';
    copia.innerHTML = html;
    textoEl.parentElement.appendChild(copia);
    var estilo = getComputedStyle(copia);
    var n = Math.round((copia.getBoundingClientRect().height - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom)) / parseFloat(estilo.lineHeight));
    copia.remove();
    return n;
  }

  // Devuelve {libro, capitulo, versiculo, html, lineas}. 'medir(html)' da las líneas que ocupa un texto.
  async function elegir(lista, medir, maximo, fecha) {
    var inicio = diaDelAnio(fecha || new Date()) % lista.length, masCorto = null;
    for (var k = 0; k < lista.length; k++) {
      var e = lista[(inicio + k) % lista.length];
      var capitulo = (await libro(e.libro)).find(function (c) { return c.c === e.capitulo; });
      var html = capitulo.v.find(function (v) { return v[0] === e.versiculo; })[1].replace(/^<em>.*?<\/em>\s*/, '');
      var candidato = { libro: e.libro, capitulo: e.capitulo, versiculo: e.versiculo, html: html, lineas: medir(html) };
      if (candidato.lineas <= maximo) return candidato;
      if (!masCorto || candidato.lineas < masCorto.lineas) masCorto = candidato;
    }
    return masCorto;   // pantalla tan baja que ninguno cabe: el más corto a partir del día
  }

  // Escribe el versículo del día en la tarjeta. Se puede volver a llamar (cambio de tamaño o de paleta).
  async function poner(opciones) {
    var textoEl = opciones.texto, refEl = opciones.referencia;
    var datos = await Promise.all([json('versiculos-dia.json'), json('indice.json')]);
    if (document.fonts) await document.fonts.load("400 15px 'Versiculo Serif'").catch(function () {});
    recortarEncabezado(textoEl, opciones.zona, opciones.limite, opciones.encabezado, opciones.contenidoEncabezado);
    var maximo = lineasQueCaben(textoEl, opciones.zona, opciones.limite);
    var elegido = await elegir(datos[0], function (html) { return contarLineas(textoEl, html); }, maximo);
    var info = datos[1].find(function (l) { return l.id === elegido.libro; });
    textoEl.innerHTML = elegido.html;
    refEl.textContent = (info ? info.nombre : elegido.libro).toUpperCase() + ' ' + elegido.capitulo + ':' + elegido.versiculo;
    return elegido;
  }

  window.VersiculoDelDia = { MAX_LINEAS: MAX_LINEAS, poner: poner, elegir: elegir, diaDelAnio: diaDelAnio };
})();
