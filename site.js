(function () {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var tipos = {
    sobe: '.desenhos-lista > li, .frase-texto > *, .cabeca > *, .peca, .entrega-mais, .medida-topo > div > *, .escolhas > div, .dividida-historia .dividida-texto > *, .dividida-mesa .dividida-texto > *, .chamada-frase, .chamada .link-linha, .medida-mais, .passos li, .passos-cabeca > *, .escolhe-texto > *, .historias-cabeca > *, .selos li, .traco-nota, .partida > *',
    abre: '.cartoes li, .escolhe-foto'
  };
  var alvos = [];
  Object.keys(tipos).forEach(function (tipo) {
    [].forEach.call(document.querySelectorAll(tipos[tipo]), function (el) {
      el.setAttribute('data-rev', tipo);
      var irmaos = [].filter.call(el.parentNode.children, function (x) { return x.matches(tipos[tipo]); });
      el.style.setProperty('--espera', Math.min(irmaos.indexOf(el), 5) * 110 + 'ms');
      alvos.push(el);
    });
  });
  document.documentElement.classList.add('anima');
  // Quem abre por recorte começa sem área visível, então quem é observado é o pai.
  var olho = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      if (el.hasAttribute('data-rev')) el.classList.add('visto');
      [].forEach.call(el.children, function (f) { if (f.getAttribute('data-rev') === 'abre') f.classList.add('visto'); });
      olho.unobserve(el);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
  var pais = [];
  alvos.forEach(function (el) {
    if (el.getAttribute('data-rev') === 'abre') { if (pais.indexOf(el.parentNode) < 0) pais.push(el.parentNode); }
    else olho.observe(el);
  });
  pais.forEach(function (p) { olho.observe(p); });
  // Rede de segurança: numa rolagem muito rápida, nada que já passou pela tela fica escondido.
  var marcado = false;
  function varrer() {
    marcado = false;
    var limite = window.innerHeight * 0.92;
    alvos.forEach(function (el) {
      if (el.classList.contains('visto')) return;
      var ref = el.getAttribute('data-rev') === 'abre' ? el.parentNode : el;
      if (ref.getBoundingClientRect().top < limite) el.classList.add('visto');
    });
  }
  window.addEventListener('scroll', function () { if (!marcado) { marcado = true; requestAnimationFrame(varrer); } }, { passive: true });
  var moldura = document.querySelector('.chamada-moldura');
  new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { moldura.classList.add('visto'); o.disconnect(); } }, { threshold: 0.25 }).observe(moldura);
})();

(function () {
  var lista = document.querySelector('.pecas');
  if (!lista) return;
  var passador = document.querySelector('.passador');
  var itens = [].slice.call(lista.children);
  var botoes = itens.map(function (item, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Ver ' + item.querySelector('h3').textContent);
    b.addEventListener('click', function () {
      lista.scrollTo({ left: item.offsetLeft - lista.offsetLeft, behavior: 'smooth' });
    });
    passador.appendChild(b);
    return b;
  });
  function atualizar() {
    passador.hidden = lista.scrollWidth <= lista.clientWidth + 2;
    var meio = lista.scrollLeft + lista.clientWidth / 2, atual = 0, menor = Infinity;
    itens.forEach(function (item, i) {
      var d = Math.abs(item.offsetLeft - lista.offsetLeft + item.offsetWidth / 2 - meio);
      if (d < menor) { menor = d; atual = i; }
    });
    botoes.forEach(function (b, i) { b.setAttribute('aria-current', i === atual ? 'true' : 'false'); });
  }
  lista.addEventListener('scroll', atualizar, { passive: true });
  window.addEventListener('resize', atualizar);
  atualizar();
})();
