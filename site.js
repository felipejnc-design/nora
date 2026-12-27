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

// Pedido: confere peça, quantidade e data, e abre o WhatsApp com tudo escrito. Nada é guardado.
(function () {
  var form = document.querySelector('.pedido-form');
  if (!form) return;
  function campo(nome) { return document.getElementById('pedido-' + nome); }
  function valor(nome) { return campo(nome).value.trim(); }
  function hoje() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function avisar(nome, texto) {
    document.getElementById('erro-' + nome).textContent = texto;
    if (texto) campo(nome).setAttribute('aria-invalid', 'true');
    else campo(nome).removeAttribute('aria-invalid');
    return !texto;
  }
  var regras = {
    peca: function () { return valor('peca') ? '' : 'Escolha a peça.'; },
    quantidade: function () { return /^[1-9][0-9]*$/.test(valor('quantidade')) ? '' : 'Diga quantas peças, a partir de 1.'; },
    outra: function () { return valor('peca') !== 'outra' || valor('outra') ? '' : 'Diga qual é a peça.'; },
    data: function () {
      if (!valor('data')) return 'Falta a data. Diga para quando você precisa.';
      return valor('data') < hoje() ? 'Essa data já passou. Escolha outra.' : '';
    }
  };
  form.noValidate = true;
  // Quem toca num cartão já encontra a ocasião ou a ideia preenchida. Ideia escrita pela pessoa não é trocada.
  var sugerida = '';
  function preencher(busca) {
    var vindo = new URLSearchParams(busca);
    if (vindo.get('ocasiao')) campo('ocasiao').value = vindo.get('ocasiao');
    if (vindo.get('ideia') && (!valor('ideia') || valor('ideia') === sugerida)) {
      sugerida = vindo.get('ideia').slice(0, 600);
      campo('ideia').value = sugerida;
    }
  }
  preencher(location.search);
  // Nesta página o cartão não recarrega, para não apagar o que já foi escrito.
  [].forEach.call(document.querySelectorAll('.cartao'), function (cartao) {
    cartao.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      preencher(cartao.search);
      var pedido = document.getElementById('pedido');
      pedido.scrollIntoView();
      pedido.focus({ preventScroll: true });
    });
  });
  campo('data').min = hoje();
  campo('peca').addEventListener('change', function () {
    document.getElementById('campo-outra').hidden = valor('peca') !== 'outra';
  });
  Object.keys(regras).forEach(function (nome) {
    campo(nome).addEventListener('input', function () { avisar(nome, ''); });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var falta = Object.keys(regras).filter(function (nome) { return !avisar(nome, regras[nome]()); });
    if (falta.length) { campo(falta[0]).focus(); return; }
    var linhas = [
      'Olá, NŌRA! Quero fazer um pedido.',
      '',
      'Peça: ' + (valor('peca') === 'outra' ? valor('outra') : valor('peca')),
      'Quantidade: ' + valor('quantidade'),
      valor('ocasiao') && 'Ocasião: ' + valor('ocasiao'),
      'Data: ' + valor('data').split('-').reverse().join('/'),
      valor('ideia') && 'Ideia: ' + valor('ideia')
    ].filter(function (linha, i) { return i === 1 || linha; });
    var endereco = form.action + '?text=' + encodeURIComponent(linhas.join('\n'));
    var aba = window.open(endereco, '_blank');
    if (aba) aba.opener = null;
    else window.location.href = endereco;
    form.querySelector('[role="status"]').textContent = 'Seu pedido está escrito no WhatsApp. Falta só tocar em enviar por lá.';
  });
})();
