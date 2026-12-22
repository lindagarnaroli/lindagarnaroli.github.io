/* LGA · piccoli comportamenti del sito */
(function () {
  // Chiude il menu mobile quando si tocca una voce
  const menu = document.getElementById('menu');
  if (menu) {
    menu.querySelectorAll('[data-close-menu]').forEach(function (a) {
      a.addEventListener('click', function () {
        const oc = bootstrap.Offcanvas.getInstance(menu);
        if (oc) oc.hide();
      });
    });
  }

  // Striscia della storia: mentre la pagina scende, la striscia resta ferma sullo schermo
  // e scorre verso destra; risalendo torna verso sinistra.
  const pin = document.querySelector('[data-pin]');
  const sticky = document.querySelector('[data-sticky]');
  const strip = document.querySelector('[data-strip]');
  const fermo = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (pin && strip && !fermo.matches) {
    pin.classList.add('pin-attivo');
    let corsa = 0, top = 0;
    const LENTEZZA = 2.2;   // pixel di scorrimento verticale per ogni pixel di spostamento laterale
    // a fine corsa la striscia resta ferma ancora un po' prima che la pagina riprenda a scendere
    const PAUSA = function () { return Math.round(window.innerHeight * 0.45); };
    const misura = function () {
      strip.style.transform = '';
      corsa = Math.max(0, strip.scrollWidth - strip.clientWidth);
      const h = sticky.offsetHeight;
      top = Math.max(88, (window.innerHeight - h) / 2);      // la striscia sta al centro, sotto il menu
      sticky.style.top = top + 'px';
      pin.style.height = (h + corsa * LENTEZZA + PAUSA()) + 'px';
      muovi();
    };
    const muovi = function () {
      const inizio = pin.getBoundingClientRect().top - top;   // 0 quando la striscia si ferma
      const t = Math.min(1, Math.max(0, -inizio / ((corsa * LENTEZZA) || 1)));
      strip.style.transform = 'translate3d(' + (-t * corsa) + 'px,0,0)';
    };
    window.addEventListener('scroll', function () { requestAnimationFrame(muovi); }, { passive: true });
    window.addEventListener('resize', misura);
    // arrivando da "Torna alla storia" la striscia è già al suo posto, senza scorrimento visibile
    const vaiAllaStriscia = function () {
      if (location.hash !== '#striscia') return;
      window.scrollTo({ top: pin.getBoundingClientRect().top + window.scrollY - top, behavior: 'instant' });
    };
    const mostra = function () { document.documentElement.classList.remove('salto'); };
    window.addEventListener('load', function () { misura(); vaiAllaStriscia(); mostra(); });
    misura();
    vaiAllaStriscia();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { misura(); vaiAllaStriscia(); mostra(); });
    setTimeout(mostra, 2500);   // in ogni caso non lasciare la pagina nascosta
  }

  // Video "Disagi fuori sede": anteprima in loop che parte da sola; il pulsante attiva/spegne l'audio
  document.querySelectorAll('[data-video]').forEach(function (box) {
    const v = box.querySelector('video');
    const btn = box.querySelector('.audio');
    v.play().catch(function () {});
    btn.addEventListener('click', function () {
      v.muted = !v.muted;
      if (!v.muted) { v.volume = 1; v.play().catch(function () {}); }
      btn.setAttribute('aria-pressed', String(!v.muted));
      btn.setAttribute('aria-label', v.muted ? "Attiva l'audio" : "Spegni l'audio");
      box.classList.toggle('con-audio', !v.muted);
    });
  });
  // Foto che si ingrandiscono un poco al passaggio e si aprono con un clic
  // (nella home: le foto dei Lavori, esclusi video e modello 3D)
  const fotoApribili = document.querySelector('.st-hero')
    ? 'main .photo img'                       // pagine della storia: la foto grande in cima resta ferma
    : '#lavori .media-duo .photo img';
  if (document.querySelector(fotoApribili)) {
    const foto = document.querySelectorAll(fotoApribili);
    const box = document.createElement('div');
    box.className = 'modal fade lightbox';
    box.tabIndex = -1;
    box.setAttribute('aria-label', 'Immagine ingrandita');
    box.innerHTML = '<div class="modal-dialog modal-fullscreen"><div class="modal-content">' +
      '<button type="button" class="lb-chiudi" data-bs-dismiss="modal" aria-label="Chiudi">×</button>' +
      '<img alt=""><p class="lb-testo"></p></div></div>';
    document.body.appendChild(box);
    const modal = new bootstrap.Modal(box);
    const grande = box.querySelector('img');
    const testo = box.querySelector('.lb-testo');
    foto.forEach(function (img) {
      const cornice = img.parentElement;
      cornice.classList.add('apribile');
      cornice.setAttribute('role', 'button');
      cornice.setAttribute('tabindex', '0');
      cornice.setAttribute('aria-label', 'Apri immagine: ' + img.alt);
      function apri() {
        grande.src = img.currentSrc || img.src;
        grande.alt = img.alt;
        // la didascalia è il paragrafo .caption vicino alla foto, se c'è
        const blocco = cornice.closest('.offset-bg');
        const cap = blocco && blocco.parentElement.querySelector('.caption');
        testo.textContent = cap ? cap.textContent : img.alt;
        modal.show();
      }
      cornice.addEventListener('click', apri);
      cornice.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apri(); }
      });
    });
  }
  // Pagine della storia: la linea sotto la frase è lunga quanto l'ultima riga (es. "rifacendo.")
  const lineeFrase = document.querySelectorAll('.st-frase h2 > svg');
  const misuraLineeFrase = function () {
    lineeFrase.forEach(function (svg) {
      const h = svg.parentElement, r = document.createRange();
      r.setStart(h, 0); r.setEndBefore(svg);
      const righe = Array.prototype.filter.call(r.getClientRects(), function (q) { return q.width > 0; });
      if (!righe.length) return;
      const fondo = Math.max.apply(null, righe.map(function (q) { return q.bottom; }));
      const ultima = righe.filter(function (q) { return q.bottom > fondo - 4; });
      const destra = Math.max.apply(null, ultima.map(function (q) { return q.right; }));
      svg.style.right = 'auto';
      svg.style.width = Math.round(destra - h.getBoundingClientRect().left) + 'px';
    });
  };
  misuraLineeFrase();
  window.addEventListener('resize', misuraLineeFrase);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(misuraLineeFrase);

  // Animazioni allo scorrimento: partono solo quando un elemento entra dal basso, cioè scorrendo
  // dall'alto verso il basso. Quando l'elemento esce di nuovo dal basso (risalendo) si azzera,
  // così riscendendo l'animazione riparte. Se si arriva a un elemento risalendo, compare già pronto.
  const animabile = 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // direzione dello scorrimento: true quando si sta risalendo
  let ultimoY = window.scrollY, risalendo = false;
  window.addEventListener('scroll', function () {
    const y = window.scrollY;
    if (y !== ultimoY) { risalendo = y < ultimoY; ultimoY = y; }
  }, { passive: true });
  const subito = function (el, fai) {
    el.classList.add('subito');
    fai();
    getComputedStyle(el).opacity;
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.remove('subito'); }); });
  };
  const allaDiscesa = function (el, soglia, margine, entra, azzera) {
    let fatto = false;
    new IntersectionObserver(function (voci) {
      voci.forEach(function (v) {
        if (!v.isIntersecting || fatto) return;
        fatto = true;
        const daSopra = risalendo || v.boundingClientRect.top < (v.rootBounds ? v.rootBounds.top : 0);
        if (daSopra) subito(el, entra); else entra();
      });
    }, { threshold: soglia, rootMargin: margine || '0px' }).observe(el);
    new IntersectionObserver(function (voci) {
      voci.forEach(function (v) {
        if (v.isIntersecting || !fatto) return;
        const sotto = v.boundingClientRect.top >= (v.rootBounds ? v.rootBounds.bottom : window.innerHeight);
        if (sotto) { fatto = false; subito(el, azzera); }
      });
    }, { threshold: 0 }).observe(el);
  };
  // gruppo di card che entrano una alla volta (Chi sono, box dei contatti)
  const cardSfalsate = function (riga, attesa) {
    if (!riga) return;
    const card = Array.prototype.slice.call(riga.children);
    card.forEach(function (c) { c.classList.add('entra'); });
    allaDiscesa(riga, 0.25, null, function () {
      const base = attesa ? attesa() : 0;      // secondi da aspettare prima della prima card
      card.forEach(function (c, i) { c.style.transitionDelay = (base + i * 0.5) + 's'; c.classList.add('dentro'); });
    }, function () {
      card.forEach(function (c) { c.style.transitionDelay = ''; c.classList.remove('dentro'); });
    });
  };

  if (animabile) {
    // "Chi sono": ogni card entra solo quando è davvero sullo schermo (oltre un quarto dal basso);
    // le card che arrivano insieme (sulla stessa riga) entrano comunque una alla volta
    const rigaChi = document.querySelector('.row-chi');
    if (rigaChi) {
      const card = Array.prototype.slice.call(rigaChi.children);
      const entrata = card.map(function () { return false; });
      let ultimaEntrata = 0;
      card.forEach(function (c) { c.classList.add('entra'); });
      // entra la card i e, prima di lei, quelle precedenti non ancora entrate: sempre 1, poi 2, poi 3
      const entraFino = function (i) {
        for (let k = 0; k <= i; k++) {
          if (entrata[k]) continue;
          entrata[k] = true;
          const c = card[k];
          if (risalendo) { subito(c, function () { c.classList.add('dentro'); }); continue; }
          const ora = performance.now();
          const attesa = Math.max(0, ultimaEntrata + 500 - ora);
          ultimaEntrata = ora + attesa;
          c.style.transitionDelay = (attesa / 1000) + 's';
          c.classList.add('dentro');
        }
      };
      const ossChi = new IntersectionObserver(function (voci) {
        let piuAvanti = -1;
        voci.forEach(function (v) { if (v.isIntersecting) piuAvanti = Math.max(piuAvanti, card.indexOf(v.target)); });
        if (piuAvanti >= 0) entraFino(piuAvanti);
      }, { threshold: 0, rootMargin: '0px 0px -25% 0px' });
      // quando una card esce di nuovo dal basso si azzera (e con lei quelle dopo)
      const ossAzzera = new IntersectionObserver(function (voci) {
        voci.forEach(function (v) {
          if (v.isIntersecting) return;
          const sotto = v.boundingClientRect.top >= (v.rootBounds ? v.rootBounds.bottom : window.innerHeight);
          if (!sotto) return;
          for (let k = card.indexOf(v.target); k < card.length; k++) {
            if (!entrata[k]) continue;
            entrata[k] = false;
            const c = card[k];
            subito(c, function () { c.style.transitionDelay = ''; c.classList.remove('dentro'); });
          }
        });
      }, { threshold: 0 });
      card.forEach(function (c) { ossChi.observe(c); ossAzzera.observe(c); });
    }

    // Segni disegnati a mano (ovali e sottolineature): si tracciano dopo il testo.
    // Nel manifesto prima si traccia l'ovale attorno a "durano", poi la linea sotto l'ultima frase.
    const segni = document.querySelectorAll('.cerchio-wrap svg, .sottolineato-onda svg, .st-frase h2 > svg');
    const ATTESA = 450, DURATA = 1800;           // ms, uguali al CSS
    let fineUltimo = 0;                          // quando finisce il segno tracciato per ultimo
    // lunghezza della linea come appare sullo schermo (le linee sono allungate per adattarsi al testo)
    const misuraSegno = function (svg) {
      const vb = svg.viewBox.baseVal, r = svg.getBoundingClientRect();
      const scala = Math.max(r.width / (vb.width || 1), r.height / (vb.height || 1));
      svg.querySelectorAll('path').forEach(function (p) {
        p.style.setProperty('--lunghezza', Math.ceil(p.getTotalLength() * scala + 20) + 'px');
      });
    };
    segni.forEach(function (svg) {
      misuraSegno(svg);
      svg.classList.add('da-tracciare');
      allaDiscesa(svg, 0.6, null, function () {
        const ora = performance.now();
        // la linea del manifesto aspetta che l'ovale sia finito
        const dopo = svg.closest('.sottolineato-onda') ? Math.max(0, fineUltimo - ora - ATTESA + 150) : 0;
        svg.style.setProperty('--ritardo', (ATTESA + dopo) + 'ms');
        fineUltimo = Math.max(fineUltimo, ora + ATTESA + dopo + DURATA);
        svg.classList.add('tracciato');
      }, function () {
        svg.classList.remove('tracciato');
      });
    });
    window.addEventListener('resize', function () { segni.forEach(misuraSegno); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { segni.forEach(misuraSegno); });

    // Lavori: ogni progetto entra alternando sinistra e destra
    document.querySelectorAll('#lavori .progetto').forEach(function (art, i) {
      art.classList.add(i % 2 ? 'entra-dx' : 'entra-sx');
      allaDiscesa(art, 0, '0px 0px -25% 0px',
        function () { art.classList.add('dentro'); },
        function () { art.classList.remove('dentro'); });
    });

    // Contatti: il titolo entra una parola alla volta
    const titoloContatti = document.querySelector('#contatti h2');
    let fineTitolo = 0;                        // quando compare del tutto l'ultima parola, "prova…"
    if (titoloContatti) {
      let i = 0;
      Array.from(titoloContatti.childNodes).forEach(function (n) {
        if (n.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (pezzo) {
          if (!pezzo) return;
          if (/^\s+$/.test(pezzo)) { frag.appendChild(document.createTextNode(pezzo)); return; }
          const sp = document.createElement('span');
          sp.className = 'parola'; sp.textContent = pezzo; sp.style.setProperty('--i', i++);
          frag.appendChild(sp);
        });
        n.replaceWith(frag);
      });
      titoloContatti.classList.add('parole-entrano');
      allaDiscesa(titoloContatti, 0.5, null,
        function () {
          // l'ultima parola parte dopo (parole-1)×220 ms e impiega 700 ms a comparire
          if (!titoloContatti.closest('.subito')) fineTitolo = performance.now() + (i - 1) * 220 + 700;
          titoloContatti.classList.add('dentro');
        },
        function () { fineTitolo = 0; titoloContatti.classList.remove('dentro'); });
    }

    // Contatti: le tre box entrano una alla volta, come le card di "Chi sono"
    // ...e partono mezzo secondo dopo che è comparsa la parola "prova…" del titolo
    cardSfalsate(document.querySelector('#contatti .row.gy-4'), function () {
      return Math.max(0, fineTitolo + 500 - performance.now()) / 1000;
    });
  }

  // scorrimento morbido per i link interni, ma solo dopo il caricamento della pagina
  window.addEventListener('load', function () {
    setTimeout(function () { document.documentElement.classList.add('morbido'); }, 100);
  });
  // Titoli lunghi da tenere su una riga: il carattere si riduce quanto basta per stare nella colonna
  const unaRiga = document.querySelectorAll('[data-una-riga]');
  const adattaUnaRiga = function () {
    unaRiga.forEach(function (h) {
      h.style.fontSize = '';
      h.style.whiteSpace = 'nowrap';
      const base = parseFloat(getComputedStyle(h).fontSize);
      const largo = h.scrollWidth, spazio = h.clientWidth;
      if (largo > spazio) h.style.fontSize = Math.floor(base * spazio / largo * 0.98) + 'px';
    });
  };
  adattaUnaRiga();
  window.addEventListener('resize', adattaUnaRiga);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(adattaUnaRiga);
})();
