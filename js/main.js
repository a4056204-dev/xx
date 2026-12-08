/* MysticPeony — site behaviour */
(function () {
  'use strict';

  /* ===== Editable site settings ===== */
  const SITE = {
    // Social profiles: paste full URLs. Empty ones are not shown.
    social: { Discord: '', YouTube: '', TikTok: '', Instagram: '' },
    // Contact e-mail for the footer. Empty hides the link.
    contact: ''
  };

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ===== i18n ===== */
  const PT = {
    'skip': 'Pular para o conteúdo',
    'nav.home': 'Início', 'nav.discover': 'Descobrir', 'nav.features': 'Recursos', 'nav.gallery': 'Galeria', 'nav.faq': 'FAQ', 'nav.cta': 'Baixar o mod', 'nav.menu': 'Menu',
    'hero.h1a': 'Onde a magia', 'hero.h1b': 'floresce.',
    'hero.lede': 'Entre num mundo de sonhos em tons pastel, descobertas mágicas e criatividade sem fim.',
    'hero.cta1': 'Baixar o mod', 'hero.cta2': 'Descobrir o mundo',
    'hero.alt': 'Um jardim de flores lilás e grama alta ao lado de um lago de borda rosa, com um gazebo branco ao fundo.',
    'hero.alt2': 'Um jogador montado num unicórnio num estábulo rosa.',
    'hero.alt3': 'Um quarto rosa com penteadeira, cama e arara de roupas.',
    'fact.loader': 'Loader', 'fact.edition': 'Edição', 'fact.build': 'Versão',
    'disc.h2': 'Um pequeno mundo de encanto.',
    'disc.lede': 'Descubra uma atmosfera mágica onde criatividade, imaginação e beleza se encontram.',
    'disc.p': 'O MysticPeony dá ao seu servidor um visual novo: cores mais suaves, luz mais delicada e um mundo mais calmo para construir, sem pesar no seu FPS.',
    'spec.ed': 'Edição', 'spec.ver': 'Versão', 'spec.verv': 'Somente 1.21.11', 'spec.loader': 'Loader', 'spec.loaderv': 'Fabric Loader', 'spec.file': 'Arquivo',
    'disc.alt1': 'Um bosque de peônias ao entardecer numa ilha flutuante, com pétalas espalhadas por um caminho de pedra.',
    'disc.alt2': 'Uma torre de tijolos rosa com janelas acesas sob um céu estrelado.',
    'disc.alt3': 'Um lago de jardim com vitórias-régias e uma ponte de madeira, cercado de lavandas em flor.',
    'feat.h2': 'O que o mod traz para o seu mundo.',
    'feat.1t': 'Um visual novo para o seu servidor', 'feat.1d': 'Gráficos de alta qualidade feitos para rodar com eficiência: cores pastel, luz suave e detalhes floridos onde você construir.',
    'feat.2t': 'Leve no desempenho', 'feat.2d': 'Feito para ter impacto mínimo no FPS, para o mundo continuar fluido enquanto fica mais bonito.',
    'feat.4t': 'Feito para multiplayer', 'feat.4d': 'Pensado para servidores multiplayer, para toda a sua comunidade passear pelo jardim junta.',
    'feat.5t': 'Instalação simples', 'feat.5d': 'Fabric Loader e um .jar na pasta mods. A instalação é só isso.',
    'feat.alt1': 'Um chalé creme de telhado lavanda ao lado de uma peônia.',
    'feat.alt2': 'Uma pequena ilha flutuante coberta de peônias e lavandas.',
    'feat.alt4': 'Dois chalés vizinhos ligados por um caminho no jardim.',
    'feat.alt5': 'Um bosque de peônias iluminado por uma lanterna ao entardecer.',
    'gal.h2': 'Cartões-postais do jardim MysticPeony.',
    'gal.p': 'Cenas do mundo MysticPeony. Abra qualquer uma para ver maior.',
    'gal.a1': 'Abrir: unicórnios no estábulo rosa', 'gal.a2': 'Abrir: uma jogadora com um cajado numa caverna rosa', 'gal.a3': 'Abrir: um quarto rosa com penteadeira', 'gal.a4': 'Abrir: a vila rosa e seus jardins', 'gal.a5': 'Abrir: o balcão da confeitaria', 'gal.a6': 'Abrir: uma casa de praia com tartarugas e bichinhos', 'gal.a7': 'Abrir: uma cozinha rosa listrada com mesa xadrez', 'gal.a8': 'Abrir: um quarto de madeira com um ursão de pelúcia', 'gal.a9': 'Abrir: uma sala verde com uma TV grande', 'gal.a10': 'Abrir: um quarto rosa-bala com quadros de arco-íris',
    'exp.h2': 'Feito para sonhadores.',
    'exp.p': 'Lanternas pelo caminho, pétalas na água, a janela de um chalé ainda acesa. O MysticPeony é feito para noites tranquilas de construção e passeios com os amigos.',
    'start.h2': 'Instale o MysticPeony em três passos.',
    'start.p': 'O MysticPeony é um mod Fabric para Minecraft: Java Edition. Ele não está disponível para Bedrock Edition nem no Marketplace do Minecraft.',
    'plat.game': 'Jogo', 'plat.ver': 'Versão', 'plat.loader': 'Loader', 'plat.bed': 'Bedrock', 'plat.bedv': 'Não suportado',
    's1.t': 'Instale o Fabric Loader para 1.21.11', 's1.p': 'Abra o instalador oficial do Fabric, escolha o Minecraft 1.21.11 e crie o perfil Fabric.', 's1.a': 'Abrir o instalador do Fabric',
    's3.t': 'Baixe o MysticPeony', 's3.p': 'Um único arquivo, pronto para a pasta mods.', 's3.a': 'Baixar MysticPeonyBeta-1.0.0.jar',
    's4.t': 'Coloque na pasta mods', 's4.p': 'Coloque o MysticPeonyBeta-1.0.0.jar em .minecraft/mods e abra o jogo com o perfil Fabric 1.21.11.',
    'faq.h2a': 'Perguntas', 'faq.h2b': 'respondidas.',
    'q1': 'O que é o MysticPeony?', 'a1': 'Um mundo pastel e sonhador para Minecraft: Java Edition. O MysticPeony é um mod Fabric independente que suaviza as cores e a luz do jogo e enche de flores os lugares que você constrói.',
    'q2': 'O que muda no meu mundo?', 'a2': 'As cores ficam pastel, a luz fica mais delicada e flores aparecem ao redor das suas construções.',
    'q3': 'Posso explorar com amigos?', 'a3': 'Sim. O MysticPeony é feito para servidores multiplayer, para todo o grupo passear pelo jardim junto.',
    'q4': 'Em qual Minecraft ele roda?', 'a4': 'Minecraft: Java Edition 1.21.11, via Fabric. Não existe versão para Bedrock Edition nem para o Marketplace.',
    'a5': 'Instale o Fabric Loader para 1.21.11, depois coloque o MysticPeonyBeta-1.0.0.jar na pasta .minecraft/mods. Os três passos acima mostram tudo.',
    'q5': 'Como eu instalo?',
    'q6': 'Onde saem as novas versões?', 'a6': 'As novas versões são publicadas neste site, nos passos de download acima. A versão atual é a Beta 1.0.0.',
    'fin.h2': 'Sua história mágica começa aqui.', 'fin.p': 'Descubra a beleza. Explore a magia. Deixe sua imaginação florescer.', 'fin.cta': 'Explorar o MysticPeony',
    'foot.tag': 'Um mundo pastel e sonhador para Minecraft: Java Edition.', 'foot.site': 'Site', 'foot.res': 'Recursos', 'foot.install': 'Guia de instalação', 'foot.legal': 'Legal',
    'foot.privacy': 'Política de Privacidade', 'foot.terms': 'Termos de Uso', 'foot.contact': 'Contato',
    'foot.disc': 'O MysticPeony é um projeto independente. Não é um produto oficial do Minecraft. Não é aprovado nem associado à Mojang ou à Microsoft.',
    'lb.prev': 'Imagem anterior', 'lb.next': 'Próxima imagem', 'lb.close': 'Fechar',
    '_title': 'MysticPeony — Onde a magia floresce · Mod Fabric para Minecraft Java 1.21.11',
    '_desc': 'O MysticPeony é um mod Fabric independente que deixa o Minecraft: Java Edition 1.21.11 com um visual mais suave e sonhador e impacto mínimo no FPS.'
  };
  const EN = {};
  $$('[data-i18n]').forEach(el => { EN[el.dataset.i18n] = el.textContent; });
  $$('[data-i18n-aria]').forEach(el => { EN[el.dataset.i18nAria] = el.getAttribute('aria-label'); });
  $$('[data-i18n-alt]').forEach(el => { EN[el.dataset.i18nAlt] = el.getAttribute('alt'); });
  EN._title = document.title;
  const metaDesc = $('meta[name="description"]');
  EN._desc = metaDesc.content;

  function setLang(lang, save) {
    const d = lang === 'pt' ? PT : EN;
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
    $$('[data-i18n]').forEach(el => { const v = d[el.dataset.i18n]; if (v != null) el.textContent = v; });
    $$('[data-i18n-aria]').forEach(el => { const v = d[el.dataset.i18nAria]; if (v != null) el.setAttribute('aria-label', v); });
    $$('[data-i18n-alt]').forEach(el => { const v = d[el.dataset.i18nAlt]; if (v != null) el.setAttribute('alt', v); });
    // keep the <code> path inside step 4
    const s4 = $('[data-i18n="s4.p"]');
    if (s4) s4.innerHTML = s4.textContent.replace('.minecraft/mods', '<code>.minecraft/mods</code>');
    document.title = d._title; metaDesc.content = d._desc;
    $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    if (save) try { localStorage.setItem('mp-lang', lang); } catch (e) { /* private mode */ }
  }
  $$('[data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang, true)));
  if (document.documentElement.lang === 'pt-BR') setLang('pt', false);

  /* ===== Footer settings ===== */
  const soc = $('[data-social]');
  Object.entries(SITE.social).forEach(([name, url]) => {
    if (!url) return;
    const li = document.createElement('li'), a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = name;
    li.appendChild(a); soc.appendChild(li);
  });
  const contact = $('[data-contact]');
  if (SITE.contact) { contact.href = 'mailto:' + SITE.contact; contact.hidden = false; }
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ===== Nav ===== */
  const nav = $('[data-nav]'), menuBtn = $('[data-menu]');
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    menuBtn.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
  }
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });
  matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

  // current section in nav
  const links = $$('.nav-links > a');
  const secIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id));
      links.forEach(a => { if (a.hasAttribute('aria-current')) a.setAttribute('aria-current', 'true'); });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['top', 'discover', 'features', 'gallery', 'faq'].forEach(id => { const el = document.getElementById(id); if (el) secIO.observe(el); });

  /* ===== Scenes ===== */
  function drawScene(cv, wOverride, hOverride) {
    if (!window.MPWorld) return;
    const rect = { width: cv.clientWidth, height: cv.clientHeight };
    const W = wOverride || Math.round(Math.max(rect.width, 40) * DPR);
    const H = hOverride || Math.round(Math.max(rect.height, 40) * DPR);
    const cover = cv.dataset.fit === 'cover';
    MPWorld.render(MPWorld.scene(cv.dataset.scene), {
      canvas: cv, width: W, height: H, time: cv.dataset.time || 'day',
      sky: cv.hasAttribute('data-sky'), seed: cv.dataset.scene.length * 13,
      fit: +cv.dataset.fitv || (cover ? (W / H > 1 ? 1.08 : 1.7) : (cv.classList.contains('hero-island') ? .94 : .84)),
      zoom: +cv.dataset.zoom || 1, cx: +cv.dataset.cx || .5, cy: +cv.dataset.cy || (cover ? .66 : .5)
    });
    cv.dataset.w = rect.width;
  }
  const sceneIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      sceneIO.unobserve(en.target);
      const go = () => drawScene(en.target);
      'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 400 }) : setTimeout(go, 16);
    });
  }, { rootMargin: '600px 0px' });

  function initScenes() {
    $$('canvas[data-scene]').forEach(cv => {
      if (cv.closest('.hero')) drawScene(cv); else sceneIO.observe(cv);
    });
  }
  let rT;
  addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => {
      $$('canvas[data-scene]').forEach(cv => {
        if (!cv.dataset.w) return;
        const w = cv.clientWidth;
        if (Math.abs(w - cv.dataset.w) > 24) drawScene(cv);
      });
      sizePetals();
    }, 180);
  });

  /* ===== Hero: entrance + petals ===== */
  const hero = $('.hero');
  const petals = $('[data-petals]');
  let pctx, parts = [], heroVisible = true, raf = 0;
  function sizePetals() {
    if (!petals) return;
    const r = petals.getBoundingClientRect();
    petals.width = Math.round(r.width * DPR); petals.height = Math.round(r.height * DPR);
  }
  function spawn(init) {
    const W = petals.width, H = petals.height, sparkle = Math.random() < .32;
    return {
      x: Math.random() * W, y: init ? Math.random() * H : -20 * DPR,
      vx: (.15 + Math.random() * .35) * DPR, vy: (.25 + Math.random() * .45) * DPR,
      s: Math.round((sparkle ? 2 : 3 + Math.random() * 3) * DPR), ph: Math.random() * 6.28,
      c: sparkle ? '#ffffff' : ['#eab6d2', '#f7dceb', '#d488b4', '#fff7fb'][Math.random() * 4 | 0], sparkle
    };
  }
  function tick(t) {
    raf = 0;
    if (!heroVisible || document.hidden) return;
    const W = petals.width, H = petals.height;
    pctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.x += p.vx + Math.sin(t / 900 + p.ph) * .25 * DPR; p.y += p.vy;
      if (p.y > H + 20 || p.x > W + 20) Object.assign(p, spawn(false), { x: Math.random() * W * .8 });
      if (p.sparkle) {
        const a = .35 + .65 * Math.abs(Math.sin(t / 700 + p.ph));
        pctx.globalAlpha = a; pctx.fillStyle = p.c;
        pctx.fillRect(p.x, p.y - p.s, p.s, p.s * 3); pctx.fillRect(p.x - p.s, p.y, p.s * 3, p.s);
      } else {
        pctx.globalAlpha = .85; pctx.fillStyle = p.c;
        const flip = Math.sin(t / 600 + p.ph) > 0;
        pctx.fillRect(p.x, p.y, flip ? p.s : p.s * .6, flip ? p.s * .6 : p.s);
      }
    }
    pctx.globalAlpha = 1;
    raf = requestAnimationFrame(tick);
  }
  function startPetals() { if (!raf && !reduce && pctx) raf = requestAnimationFrame(tick); }
  if (petals && !reduce) {
    sizePetals(); pctx = petals.getContext('2d');
    const n = innerWidth < 700 ? 22 : 40;
    for (let i = 0; i < n; i++) parts.push(spawn(true));
    new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; if (heroVisible) startPetals(); }).observe(hero);
    document.addEventListener('visibilitychange', startPetals);
  }

  /* ===== Features: one stage, four scenes ===== */
  const fBtns = $$('.feature-btn'), stageC = $$('.stage-c');
  function setFeature(i) {
    fBtns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    stageC.forEach((c, k) => {
      c.classList.toggle('is-on', k === i);
      if (k === i && !c.dataset.w) { sceneIO.unobserve(c); drawScene(c); }
    });
  }
  fBtns.forEach((b, i) => {
    b.addEventListener('click', () => setFeature(i));
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') setFeature(i); });
  });

  /* ===== Gallery entrance + lightbox ===== */
  const masonry = $('[data-gallery]');
  if (masonry) {
    if (reduce) masonry.classList.add('is-in');
    else new IntersectionObserver(([en], o) => { if (en.isIntersecting) { masonry.classList.add('is-in'); o.disconnect(); } }, { threshold: .12 }).observe(masonry);
  }
  const lb = $('[data-lightbox]'), lbC = $('.lb-canvas'), lbImg = $('.lb-img'), lbCount = $('[data-lb-count]');
  const tiles = $$('.tile');
  let cur = 0;
  function showLB(i) {
    cur = (i + tiles.length) % tiles.length;
    const t = tiles[cur];
    const label = t.getAttribute('aria-label').replace(/^(Open|Abrir): /, '');
    lbCount.textContent = (cur + 1) + ' / ' + tiles.length;
    if (t.dataset.img) {
      lbC.hidden = true; lbImg.hidden = false; lbImg.src = t.dataset.img; lbImg.alt = label;
      return;
    }
    lbImg.hidden = true; lbC.hidden = false;
    lbC.dataset.scene = t.dataset.scene; lbC.dataset.time = t.dataset.time; lbC.setAttribute('data-sky', '');
    const inner = $('canvas', t); if (inner.dataset.zoom) lbC.dataset.zoom = inner.dataset.zoom; else delete lbC.dataset.zoom;
    drawScene(lbC, 1800, 1200);
    lbC.setAttribute('aria-label', t.getAttribute('aria-label').replace(/^(Open|Abrir): /, ''));
    lbCount.textContent = (cur + 1) + ' / ' + tiles.length;
  }
  tiles.forEach((t, i) => t.addEventListener('click', () => { lb.showModal(); showLB(i); }));
  lb.addEventListener('click', e => {
    if (e.target === lb) { lb.close(); return; }
    const b = e.target.closest('[data-lb]'); if (!b) return;
    if (b.dataset.lb === 'close') lb.close();
    if (b.dataset.lb === 'next') showLB(cur + 1);
    if (b.dataset.lb === 'prev') showLB(cur - 1);
  });
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') showLB(cur + 1);
    if (e.key === 'ArrowLeft') showLB(cur - 1);
  });
  lb.addEventListener('close', () => tiles[cur] && tiles[cur].focus());

  /* ===== Experience: gentle parallax on the night scene ===== */
  const par = $('[data-parallax]');
  if (par && !reduce) {
    const sec = par.closest('section'); let pr = 0;
    const upd = () => {
      pr = 0;
      const r = sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = (r.top + r.height / 2 - innerHeight / 2) / (innerHeight + r.height);
      par.style.transform = `translate3d(0, ${(p * 12).toFixed(2)}%, 0)`;
    };
    addEventListener('scroll', () => { if (!pr) pr = requestAnimationFrame(upd); }, { passive: true });
    upd();
  }

  /* ===== Go ===== */
  function start() {
    initScenes();
    startPetals();
    requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-in')));
  }
  if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 600))]).then(start);
  else start();
})();
