// Paletas de color de la app. Se carga en el <head> de cada pantalla (antes de pintar).
// - La paleta por defecto es "turquesa" (Turquesa renovación); quien eligió Púrpura la conserva.
// - Si hay guardada una paleta antigua (clásica, esmeralda, zafiro) o desconocida, se descarta y se usa la de por defecto.
(function () {
  var VALIDOS = ['azul', 'borgona', 'olivo', 'tierra', 'purpura', 'turquesa', 'nocturna', 'marfil', 'ambar'];
  var DEFECTO = 'turquesa';
  // Barra inferior: true = cada icono sobre una placa con borde dorado (la definitiva); false = iconos sin marco.
  var MARCO_BARRA = true;
  if (MARCO_BARRA) document.documentElement.setAttribute('data-marco', 'si');

  function leerGuardada() {
    try {
      var t = localStorage.getItem('temaApp');
      if (t && VALIDOS.indexOf(t) > -1) return t;
      if (t) localStorage.removeItem('temaApp');
    } catch (e) {}
    return DEFECTO;
  }

  // Avisa a la parte nativa (Android) para que los iconos de la barra del sistema sean oscuros en Marfil.
  function avisarSistema(nombre) {
    try {
      if (window.AndroidTema && window.AndroidTema.barraNavegacionClara) {
        window.AndroidTema.barraNavegacionClara(nombre === 'marfil');
      }
    } catch (e) {}
  }

  window.temaActual = function () {
    return document.documentElement.getAttribute('data-tema') || DEFECTO;
  };

  window.aplicarTema = function (nombre) {
    if (VALIDOS.indexOf(nombre) < 0) nombre = DEFECTO;
    document.documentElement.setAttribute('data-tema', nombre);
    try { localStorage.setItem('temaApp', nombre); } catch (e) {}
    avisarSistema(nombre);
  };

  var inicial = leerGuardada();
  document.documentElement.setAttribute('data-tema', inicial);
  avisarSistema(inicial);
  // La escala de letra guardada vale tambien en las listas (temas.css le pone tope alli)
  try {
    var escala = parseFloat(localStorage.getItem('escalaTexto'));
    if (!isNaN(escala)) document.documentElement.style.setProperty('--escala-texto', escala);
  } catch (e) {}
  document.addEventListener('DOMContentLoaded', function () { avisarSistema(window.temaActual()); });

  // Precarga de los dibujos de la barra inferior de la paleta actual.
  ['inicio', 'leer', 'guia', 'favoritos'].forEach(function (n) {
    var l = document.createElement('link');
    l.rel = 'preload'; l.as = 'image'; l.href = 'nav-' + n + '-' + (inicial === 'marfil' ? 'bronce' : 'oro') + '.webp';
    document.head.appendChild(l);
  });

  // Mantener el dedo sobre la navegacion o un boton no debe mostrar nada del sistema: ni el arrastre del enlace
  // (una etiqueta con su direccion) ni el menu contextual. El texto de lectura y los campos de texto no se tocan.
  var SIN_MENU = 'a, button, img, header, nav, .tab, .pestana, .tab-legal, .item-libro, .num-capitulo, .item-guardado, .rollo, .flecha-carrusel, ' +
    '.tarjeta-oracion, .tarjeta-historia, .tarjeta-mapa, .tarjeta-favorito, .tarjeta-termino, .btn-ir-verso-flotante, .btn-nav-cap, .btn-overlay, .btn-confirmar, .btn-copiar-lista';
  function anularEn(selector) {
    return function (e) {
      var el = e.target && (e.target.nodeType === 1 ? e.target : e.target.parentElement);
      if (el && el.closest(selector)) e.preventDefault();
    };
  }
  document.addEventListener('dragstart', anularEn('a, img'), true);
  document.addEventListener('contextmenu', anularEn(SIN_MENU), true);

  // Listas: si una palabra larga no cabe en su columna, se reduce la letra solo de ese texto, lo necesario (nunca con guiones)
  var TEXTOS_LISTA = '.tarjeta-favorito .referencia, .tarjeta-favorito .fragmento, .tarjeta-mapa .titulo, .tarjeta-mapa .referencia, .tarjeta-mapa .descripcion, ' +
    '.tarjeta-oracion .titulo, .tarjeta-oracion .referencia, .tarjeta-historia .titulo, .tarjeta-historia .referencia, .tarjeta-historia .resumen';
  document.addEventListener('DOMContentLoaded', function () {
    var pendiente = false;
    function caber() {
      pendiente = false;
      var textos = Array.prototype.slice.call(document.querySelectorAll(TEXTOS_LISTA));
      if (!textos.length) return;
      // Un rango como «31-32» no se corta en su guion: detras va un unificador invisible (U+2060)
      textos.forEach(function (el) {
        el.style.fontSize = '';
        if (!el.classList.contains('referencia')) return;
        el.childNodes.forEach(function (n) {
          if (n.nodeType === 3 && /-(?!\u2060)/.test(n.data)) n.data = n.data.replace(/-(?!\u2060)/g, '-\u2060');
        });
      });
      var sobran = textos.filter(function (el) { return el.clientWidth && el.scrollWidth > el.clientWidth; });
      if (!sobran.length) return;
      var prueba = sobran[0]; prueba.style.fontSize = '100px';
      var zoom = (parseFloat(getComputedStyle(prueba).fontSize) / 100) || 1; prueba.style.fontSize = '';
      sobran.forEach(function (el) {
        var px = parseFloat(getComputedStyle(el).fontSize);
        while (el.scrollWidth > el.clientWidth && px > 11) { px -= 0.5; el.style.fontSize = (px / zoom) + 'px'; }
      });
    }
    function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(caber); } }
    new MutationObserver(pedir).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    new MutationObserver(pedir).observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-tema'] });
    window.addEventListener('resize', pedir);
    if (document.fonts) document.fonts.ready.then(pedir);
    pedir();
  });

  // Titulos largos del encabezado ("Deuteronomio 28"): una sola linea. Si no cabe junto a los botones, la linea sube lo justo
  // para pasar por encima de buscar y A-/A+, y solo si aun asi llegaria al menu se reduce la letra.
  document.addEventListener('DOMContentLoaded', function () {
    var t = document.getElementById('titulo-header');
    if (!t) return;
    var bloque = t.parentElement, cabecera = t.closest('header'), pendiente = false;
    function ajustar() {
      pendiente = false;
      t.classList.remove('titulo-ancho'); t.style.fontSize = ''; bloque.style.top = '';
      var herramientas = cabecera.querySelector('.control-tamano'), menu = cabecera.querySelector('.btn-menu');
      if (bloque.classList.contains('titulo-lectura')) return unaLinea();
      if (!herramientas || !menu) return;   // sin botones en medio, el titulo puede ocupar dos lineas
      var columna = bloque.getBoundingClientRect().width;
      t.classList.add('titulo-ancho');
      if (t.getBoundingClientRect().width <= columna + 0.5) { t.classList.remove('titulo-ancho'); return; }
      var base = parseFloat(getComputedStyle(t).fontSize);
      var libre = menu.getBoundingClientRect().left - 6 - t.getBoundingClientRect().left, ancho = t.getBoundingClientRect().width;
      // 'base' es la letra YA ampliada por el telefono (zoom de texto de Android, p. ej. 1,16): al asignarla como px se ampliaria otra vez,
      // asi que se divide por ese factor (se mide con una letra de prueba de 100px)
      t.style.fontSize = '100px'; var zoom = (parseFloat(getComputedStyle(t).fontSize) / 100) || 1; t.style.fontSize = '';
      if (ancho > libre) t.style.fontSize = (Math.max(13, Math.floor(base * libre / ancho * 10) / 10) / zoom) + 'px';
      var r = t.getBoundingClientRect(), h = herramientas.getBoundingClientRect(), letra = parseFloat(getComputedStyle(t).fontSize);
      // --subir-extra: lo que la paleta sube de mas tambien los titulos largos; con tilde la mitad, para no entrar en la barra de estado
      var extra = parseFloat(getComputedStyle(bloque).getPropertyValue('--subir-extra')) || 0;
      if (/[áéíóúüñ]/i.test(t.textContent)) extra /= 2;
      var sobra = (r.bottom - letra * 0.22) - (h.top - 4 - extra);   // borde inferior de las mayusculas contra el borde superior de los botones
      if (r.right > h.left - 4 && sobra > 0) {
        // con 'top' y no 'translate': asi el halo oscuro del titulo sigue pintandose detras de los botones
        bloque.style.position = 'relative';
        bloque.style.top = ((parseFloat(getComputedStyle(bloque).top) || 0) - Math.ceil(sobra)) + 'px';
      }
    }
    // Leer: los botones estan en su propia fila; el titulo usa todo el ancho entre la flecha y el menu, en una linea
    function unaLinea() {
      t.style.whiteSpace = 'nowrap';
      if (t.scrollWidth <= t.clientWidth) return;
      var base = parseFloat(getComputedStyle(t).fontSize);
      t.style.fontSize = '100px'; var zoom = (parseFloat(getComputedStyle(t).fontSize) / 100) || 1; t.style.fontSize = '';
      var px = Math.floor(base * t.clientWidth / t.scrollWidth * 10) / 10;
      do { t.style.fontSize = (px / zoom) + 'px'; px -= 0.5; } while (t.scrollWidth > t.clientWidth && px > 11);
    }
    function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(ajustar); } }
    new MutationObserver(ajustar).observe(t, { childList: true, characterData: true, subtree: true });
    window.addEventListener('resize', pedir);
    new MutationObserver(pedir).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
    if (document.fonts) document.fonts.ready.then(ajustar);
    ajustar();
  });

  // Transiciones sin parpadeo: al cambiar de pantalla la parte nativa deja a la vista la pantalla anterior
  // hasta que esta avisa. Se avisa en cuanto lo imprescindible esta listo (fondo, encabezado y barra con sus
  // iconos, ya decodificados). Las fuentes y el contenido solo se esperan hasta LIMITE_MS desde que empezo la
  // carga, y las imagenes secundarias no se esperan: lo que falte aparece despues (el contenido, sobre las
  // siluetas de .cargando). Una pantalla puede retrasar el aviso (dentro de ese limite) con window.esperaPantalla.
  var LIMITE_MS = 150;
  var ESPERA_MAXIMA_MS = 1200;   // tope si algo falla

  function sinCargando(vencido) {
    return new Promise(function (listo) {
      (function mirar() { if (!vencido() && document.querySelector('.cargando')) requestAnimationFrame(mirar); else listo(); })();
    });
  }

  // decodifica los fondos de lo imprescindible: pantalla, encabezado, barra inferior e iconos
  function imagenesPrincipales() {
    var urls = {};
    function anotar(valor) {
      var re = /url\("([^"]+)"\)/g, m;
      while ((m = re.exec(valor))) if (m[1].indexOf(location.origin) === 0 || m[1].indexOf('data:') === 0) urls[m[1]] = true;
    }
    Array.prototype.forEach.call(document.querySelectorAll('.phone, header, nav, .icono-nav'), function (el) {
      anotar(getComputedStyle(el).backgroundImage);
      anotar(getComputedStyle(el, '::before').backgroundImage);
      anotar(getComputedStyle(el, '::after').backgroundImage);
    });
    return Promise.all(Object.keys(urls).map(function (u) {
      var img = new Image(); img.src = u;
      return img.decode ? img.decode().catch(function () {}) : null;
    }));
  }

  document.addEventListener('DOMContentLoaded', function () {
    var avisado = false;
    function avisar() {
      if (avisado) return;
      avisado = true;
      if (window.performance && performance.mark) performance.mark('pantalla-lista');
      // un fotograma para que lo ultimo se aplique; la parte nativa ademas espera a que este dibujado
      requestAnimationFrame(function () {
        try { if (window.AndroidTema && window.AndroidTema.pantallaLista) window.AndroidTema.pantallaLista(); } catch (e) {}
      });
    }
    setTimeout(avisar, ESPERA_MAXIMA_MS);
    var vencido = false;
    var limite = new Promise(function (listo) {
      setTimeout(function () { vencido = true; listo(); }, Math.max(0, LIMITE_MS - performance.now()));
    });
    var contenido = Promise.resolve(window.esperaPantalla)
      .then(function () { return sinCargando(function () { return vencido || avisado; }); });
    var resto = Promise.all([contenido, document.fonts && document.fonts.ready]);
    Promise.all([imagenesPrincipales(), Promise.race([resto, limite])]).then(avisar, avisar);
  });
})();
