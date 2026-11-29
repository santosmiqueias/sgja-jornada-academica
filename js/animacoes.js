/*
 * Animações do site com GSAP (core + ScrollTrigger + SplitText), seguindo as práticas oficiais:
 * timelines para sequências, transforms/autoAlpha (nada de width/top), quickTo para o mouse,
 * ScrollTrigger.batch para listas e gsap.matchMedia() para respeitar "reduzir movimento".
 * Sem GSAP (ou com movimento reduzido) a página aparece normalmente, sem animação.
 */
(function () {
  "use strict";
  const raiz = document.documentElement;
  const liberar = () => raiz.classList.remove("gsap-preparando");
  if (!window.gsap || !window.ScrollTrigger) { liberar(); return; }

  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  gsap.defaults({ duration: 0.8, ease: "power3.out" });

  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const dividir = (el, opcoes) => (window.SplitText && el ? SplitText.create(el, opcoes) : null);
  // Entrada "limpa": desliga a transição de CSS do elemento enquanto o GSAP anima (as duas brigam pelo
  // mesmo transform) e, no fim, remove os estilos inline para o CSS (hover etc.) voltar a valer.
  const limpo = (alvos, vars) => {
    const lista = gsap.utils.toArray(alvos);
    lista.forEach((el) => el.classList.add("sem-transicao"));
    const fim = vars.onComplete;
    return { clearProps: "transform,opacity,visibility", ...vars, onComplete() { lista.forEach((el) => el.classList.remove("sem-transicao")); if (fim) fim.call(this); } };
  };
  const de = (alvos, vars) => gsap.from(alvos, limpo(alvos, vars));

  // Elementos com inclinação 3D ao passar o mouse
  const SELETOR_TILT = ".card-destaque, .local-evento, #formatos .card, .doacao, .ingresso, .cartao-numero, .atalho, .stat, .mt-cartao, .cartao-checkin";

  /* ------------------------------------------------------------------ */
  /* Abertura de cada página (timeline)                                  */
  /* ------------------------------------------------------------------ */
  function abertura() {
    const tl = gsap.timeline({ defaults: { duration: 0.9, ease: "power4.out" } });
    const nav = $(".navbar");
    if (nav) {
      const itensNav = $$(".navbar-brand, .navbar-nav .nav-item, .navbar .btn-tema, .navbar-toggler", nav);
      tl.from(nav, limpo(nav, { yPercent: -100, duration: 0.7 }), 0)
        .from(itensNav, limpo(itensNav, { y: -14, autoAlpha: 0, stagger: 0.04, duration: 0.5 }), 0.25);
    }

    const hero = $(".hero");
    if (hero) {
      const titulo = $("h1", hero);
      const split = dividir(titulo, { type: "words", mask: "words" });
      const card = $(".local-evento", hero);
      const badge = $(".badge", hero), textos = $$(".tema, .lead", hero), botoes = $$(".col-lg-5 .btn", hero), nota = $(".col-lg-5 > p.small", hero);
      tl.addLabel("hero", 0.2)
        .from(badge, limpo(badge, { scale: 0.6, autoAlpha: 0, ease: "back.out(2.5)", duration: 0.6 }), "hero")
        .from(split ? split.words : titulo, { yPercent: 110, stagger: 0.06, duration: 1 }, "hero+=0.1")
        .from(textos, limpo(textos, { y: 24, autoAlpha: 0, stagger: 0.1 }), "hero+=0.45")
        .from(botoes, limpo(botoes, { y: 24, autoAlpha: 0, scale: 0.92, stagger: 0.08, ease: "back.out(1.8)" }), "hero+=0.65")
        .from(nota, limpo(nota, { autoAlpha: 0 }), "hero+=0.8");
      if (card) {
        const img = $(".local-foto img", card), pino = $(".local-pino", card), info = $$(".local-info > *", card);
        tl.from(card, limpo(card, { rotationY: -28, x: -70, autoAlpha: 0, transformPerspective: 1200, transformOrigin: "0% 50%", duration: 1.2 }), "hero")
          .from(img, limpo(img, { scale: 1.25, duration: 1.6, ease: "power2.out" }), "hero")
          .from(pino, limpo(pino, { scale: 0, rotation: -90, ease: "back.out(3)", duration: 0.7 }), "hero+=0.8")
          .from(info, limpo(info, { y: 18, autoAlpha: 0, stagger: 0.07, duration: 0.6 }), "hero+=0.5");
      }
    }

    const cab = $(".cabecalho-pagina");
    if (cab) {
      const h1 = $("h1", cab);
      const split = dividir(h1, { type: "chars, words", mask: "chars" });
      const ps = $$("p", cab);
      const blocos = $$(".cabecalho-pagina + .container > *").filter((el) => !el.matches(".modal, [hidden], script, template"));
      tl.addLabel("cab", 0.2)
        .from(split ? split.chars : h1, { yPercent: 110, stagger: 0.025, duration: 0.8 }, "cab")
        .from(ps, limpo(ps, { y: 16, autoAlpha: 0, stagger: 0.08 }), "cab+=0.25")
        .from(blocos, limpo(blocos, { y: 50, autoAlpha: 0, rotationX: -10, transformPerspective: 1000, transformOrigin: "50% 0%", stagger: 0.1, duration: 1 }), "cab+=0.35");
    }
    return tl;
  }

  /* ------------------------------------------------------------------ */
  /* Rolagem                                                             */
  /* ------------------------------------------------------------------ */
  function rolagem(desktop) {
    // Barra de progresso de leitura
    const barra = document.createElement("div");
    barra.className = "barra-progresso"; barra.setAttribute("aria-hidden", "true");
    document.body.appendChild(barra);
    gsap.fromTo(barra, { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 0.3 } });

    // Menu ganha sombra depois de rolar
    const nav = $(".navbar");
    if (nav) ScrollTrigger.create({ start: 8, end: "max", toggleClass: { targets: nav, className: "rolou" } });

    // Títulos das seções: palavras sobem de dentro de uma máscara e a linha amarela "cresce"
    $$("main .secao-titulo, .faixa-titulo-texto").forEach((t) => {
      const split = dividir(t, { type: "words", mask: "words" });
      const tl = gsap.timeline({ scrollTrigger: { trigger: t, start: "top 85%", once: true } });
      tl.from(split ? split.words : t, { yPercent: 110, stagger: 0.05, duration: 0.9 });
      if (t.classList.contains("secao-titulo")) tl.fromTo(t, { "--linha": 0 }, { "--linha": 1, duration: 0.8, ease: "power2.inOut" }, 0.2);
    });

    // Cartões entram em 3D, em lote, conforme aparecem
    const cartoes = $$("#sobre .card, #como-funciona .card, #formatos .card, .doacao, #faq .accordion-item, .rodape .row > *");
    if (cartoes.length) {
      cartoes.forEach((el) => el.classList.add("sem-transicao"));
      gsap.set(cartoes, { autoAlpha: 0, y: 60, rotationX: -14, transformPerspective: 900, transformOrigin: "50% 0%" });
      ScrollTrigger.batch(cartoes, {
        start: "top 88%", once: true,
        onEnter: (lote) => gsap.to(lote, limpo(lote, { autoAlpha: 1, y: 0, rotationX: 0, stagger: 0.12, duration: 1, overwrite: true }))
      });
    }
    // Números dos passos: moeda que gira ao entrar
    const passos = $$(".passo");
    if (passos.length) {
      ScrollTrigger.batch(passos, {
        start: "top 85%", once: true,
        onEnter: (lote) => de(lote, { scale: 0, rotationY: 540, transformPerspective: 400, stagger: 0.12, duration: 1.1, ease: "back.out(1.6)" })
      });
    }
    // Texto do "Sobre"
    const sobre = $("#sobre .col-lg-7");
    if (sobre) de($$("p", sobre), { y: 30, autoAlpha: 0, stagger: 0.12, scrollTrigger: { trigger: sobre, start: "top 80%", once: true } });

    // Programação e cronograma: a linha do dia "desenha" com a rolagem e as atividades deslizam
    $$(".timeline-dia").forEach((dia) => {
      gsap.fromTo(dia, { "--linha": 0 }, { "--linha": 1, ease: "none", scrollTrigger: { trigger: dia, start: "top 80%", end: "bottom 60%", scrub: 0.6 } });
      de($$(".atividade", dia), { x: -40, autoAlpha: 0, stagger: 0.08, duration: 0.7, scrollTrigger: { trigger: dia, start: "top 82%", once: true } });
    });

    // Cubos 3D da faixa giram junto com a rolagem
    $$(".cena-3d-palco").forEach((palco, i) => {
      gsap.set(palco, { rotationX: -18, rotationY: -28 });
      gsap.to(palco, { rotationY: i ? -208 : 152, rotationX: 12, ease: "none", scrollTrigger: { trigger: palco.closest(".faixa-titulo"), start: "top bottom", end: "bottom top", scrub: 1 } });
    });

    if (desktop) {
      // Parallax: foto do local e cabeçalho das páginas internas
      const foto = $(".local-foto img");
      if (foto) gsap.to(foto, { yPercent: 10, scale: 1.08, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
      const cab = $(".cabecalho-pagina > .container");
      if (cab) gsap.to(cab, { y: 50, autoAlpha: 0.35, ease: "none", scrollTrigger: { trigger: ".cabecalho-pagina", start: "top top", end: "bottom top", scrub: true } });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Inclinação 3D seguindo o mouse (quickTo: um tween reaproveitado)    */
  /* ------------------------------------------------------------------ */
  function inclinacao() {
    const cache = new WeakMap();
    const ctrl = (el) => {
      let c = cache.get(el);
      if (!c) {
        el.classList.add("tilt-3d");
        gsap.set(el, { transformPerspective: 1000 });
        c = { rx: gsap.quickTo(el, "rotationX", { duration: 0.5, ease: "power3" }), ry: gsap.quickTo(el, "rotationY", { duration: 0.5, ease: "power3" }) };
        cache.set(el, c);
      }
      return c;
    };
    let atual = null;
    const soltar = (el) => { if (!el) return; const c = ctrl(el); c.rx(0); c.ry(0); el.style.setProperty("--brilho", "0"); };
    const aoMover = (e) => {
      if (e.pointerType !== "mouse") return;
      const el = e.target.closest && e.target.closest(SELETOR_TILT);
      if (el !== atual) { soltar(atual); atual = el; }
      if (!el || el.closest(".modal")) return;
      const foco = document.activeElement;
      if (el.contains(foco) && /^(INPUT|TEXTAREA|SELECT)$/.test(foco.tagName)) { soltar(el); return; }
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const max = gsap.utils.clamp(2.5, 9, 9 * (380 / Math.max(r.width, r.height)));
      const c = ctrl(el);
      c.ry((x - 0.5) * 2 * max); c.rx((0.5 - y) * 2 * max);
      el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`); el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`); el.style.setProperty("--brilho", "1");
    };
    const aoSair = () => { soltar(atual); atual = null; };
    document.addEventListener("pointermove", aoMover, { passive: true });
    document.addEventListener("pointerleave", aoSair);
    window.addEventListener("blur", aoSair);
    return () => { document.removeEventListener("pointermove", aoMover); document.removeEventListener("pointerleave", aoSair); window.removeEventListener("blur", aoSair); };
  }

  /* ------------------------------------------------------------------ */
  /* Números que contam (contador de inscritos, painel)                  */
  /* ------------------------------------------------------------------ */
  function contadores() {
    const contados = new WeakSet();
    const contar = (el) => {
      const n = parseInt(String(el.textContent).replace(/\D/g, ""), 10);
      if (!n || contados.has(el)) return;
      contados.add(el);
      const obj = { v: 0 };
      gsap.to(obj, { v: n, duration: Math.min(1.6, 0.6 + n / 80), ease: "power2.out", onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString("pt-BR"); } });
    };
    const alvos = $$("#contador-inscritos, .cartao-numero-valor");
    const obs = new MutationObserver((lista) => lista.forEach((m) => { const el = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (el && !contados.has(el)) { obs.disconnect(); contar(el); alvos.forEach((a) => !contados.has(a) && obs.observe(a, { childList: true, characterData: true, subtree: true })); } }));
    alvos.forEach((a) => obs.observe(a, { childList: true, characterData: true, subtree: true }));
    return () => obs.disconnect();
  }

  /* ------------------------------------------------------------------ */
  /* Janelas, abas e painel                                              */
  /* ------------------------------------------------------------------ */
  function interface_() {
    const aoAbrirModal = (e) => {
      const d = $(".modal-dialog", e.target);
      if (d) gsap.fromTo(d, { rotationX: -14, y: -40, scale: 0.94, autoAlpha: 0, transformPerspective: 1200, transformOrigin: "50% 0%" },
        { rotationX: 0, y: 0, scale: 1, autoAlpha: 1, duration: 0.55, ease: "back.out(1.4)", clearProps: "transform,opacity,visibility" });
    };
    const aoMostrarAba = (e) => {
      const alvo = $(e.target.getAttribute("data-bs-target") || e.target.getAttribute("href") || "#-");
      if (!alvo) return;
      const filhos = Array.from(alvo.children).filter((x) => !x.hidden && !x.matches(".modal"));
      gsap.fromTo(filhos, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.07, duration: 0.6, overwrite: true, clearProps: "transform,opacity,visibility" });
      const linhas = $$("tbody tr", alvo).slice(0, 14);
      if (linhas.length) gsap.fromTo(linhas, { x: -16, autoAlpha: 0 }, limpo(linhas, { x: 0, autoAlpha: 1, stagger: 0.035, duration: 0.45, delay: 0.15 }));
    };
    document.addEventListener("show.bs.modal", aoAbrirModal);
    document.addEventListener("shown.bs.tab", aoMostrarAba);

    // Painel: menu lateral entra em cascata quando abre
    const lateral = $(".painel-lateral");
    let obs = null;
    if (lateral) {
      const entrar = () => de($$(".lateral-perfil, .lateral-grupo, .lateral-link, .lateral-rodape > *", lateral), { x: -24, autoAlpha: 0, stagger: 0.035, duration: 0.5 });
      if (lateral.offsetParent) entrar();
      else { obs = new MutationObserver(() => { if (lateral.offsetParent) { obs.disconnect(); entrar(); } }); obs.observe(document.body, { attributes: true, subtree: true, attributeFilter: ["hidden", "class"] }); }
    }
    return () => { document.removeEventListener("show.bs.modal", aoAbrirModal); document.removeEventListener("shown.bs.tab", aoMostrarAba); if (obs) obs.disconnect(); };
  }

  /* ------------------------------------------------------------------ */
  function iniciar() {
    const mm = gsap.matchMedia();
    mm.add({
      movimento: "(prefers-reduced-motion: no-preference)",
      desktop: "(min-width: 992px)",
      mouse: "(hover: hover) and (pointer: fine)"
    }, (ctx) => {
      const { movimento, desktop, mouse } = ctx.conditions;
      if (!movimento) { liberar(); return; }
      raiz.classList.add("efeitos-3d");
      abertura();
      liberar();
      rolagem(desktop);
      const limpar = [contadores(), interface_()];
      if (mouse) limpar.push(inclinacao());
      return () => { limpar.forEach((f) => f && f()); raiz.classList.remove("efeitos-3d"); $$(".barra-progresso").forEach((b) => b.remove()); };
    });
    // Fontes e imagens mudam a altura da página: recalcula as posições
    window.addEventListener("load", () => ScrollTrigger.refresh());
  }

  const fontes = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]) : Promise.resolve();
  const pronto = new Promise((r) => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", r) : r()));
  Promise.all([pronto, fontes]).then(iniciar).catch(liberar);
})();
