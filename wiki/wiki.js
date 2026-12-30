// As páginas funcionam sem este arquivo. Ele acrescenta a busca, o menu do celular, os filtros e o mapa clicável.
const um = (seletor, onde = document) => onde.querySelector(seletor);
const todos = (seletor, onde = document) => [...onde.querySelectorAll(seletor)];
const simples = (texto) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Menu do celular
const menu = um("#menu");
const abrir = um(".abrir");
abrir.addEventListener("click", () => {
  const aberto = menu.classList.toggle("aberto");
  abrir.setAttribute("aria-expanded", aberto);
  abrir.textContent = aberto ? "Fechar" : "Menu";
});

// Partes: no computador a lista ao lado mostra uma por vez; no celular cada uma abre com um toque.
const partes = todos(".folhas > .texto > .parte");
const lista = um(".secoes.uma");
const larga = matchMedia("(min-width: 900px)");
const emAbas = () => Boolean(lista) && larga.matches;
const mostrarParte = (parte) => {
  partes.forEach((outra) => { outra.open = outra === parte; });
  const id = um("[id]", parte).id;
  todos("a", lista).forEach((link) => (link.hash === `#${id}` ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current")));
};
const seguirEndereco = (rolar) => {
  const alvo = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  const parte = alvo ? alvo.closest(".texto > .parte") : null;
  if (emAbas()) mostrarParte(parte || partes[0]);
  if (!alvo) return;
  for (let dona = alvo.closest("details"); dona; dona = dona.parentElement.closest("details")) dona.open = true;
  if (!rolar) return;
  const titulo = parte && um("[id]", parte) === alvo;
  (titulo && emAbas() ? um(".folhas") : alvo).scrollIntoView();
};
if (partes.length) {
  if (lista) document.body.classList.add("vivas");
  partes.forEach((parte) => um("summary", parte).addEventListener("click", (evento) => { if (emAbas()) evento.preventDefault(); }));
  larga.addEventListener("change", () => { if (emAbas()) seguirEndereco(false); });
  addEventListener("hashchange", () => seguirEndereco(true));
  // Clicar de novo no mesmo endereço também volta à parte.
  lista?.addEventListener("click", (evento) => { const link = evento.target.closest("a"); if (link && link.hash === location.hash) seguirEndereco(true); });
}
if (partes.length || um(".parte")) seguirEndereco(true);
um(".abas [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center", behavior: "instant" });
if (!location.hash) scrollTo(0, 0);

// Busca
const campo = um("#busca");
const achados = um("#achados");
let entradas = null;
let marcado = -1;

const carregar = () => (entradas ??= fetch("busca.json")
  .then((resposta) => (resposta.ok ? resposta.json() : Promise.reject(resposta.status)))
  .then((lista) => lista.map(([pagina, trecho, endereco, texto]) => ({
    pagina, trecho, endereco, texto, nome: simples(trecho || pagina), dona: simples(pagina), corpo: simples(texto),
  }))));

// Vale mais o que começa com a palavra, depois o que a traz no nome, depois no texto.
const pontos = (entrada, termos) => {
  let soma = 0;
  for (const termo of termos) {
    if (entrada.nome === termo) soma += 60;
    else if (entrada.nome.startsWith(termo)) soma += 40;
    else if (entrada.nome.includes(` ${termo}`)) soma += 28;
    else if (entrada.nome.includes(termo)) soma += 14;
    else if (entrada.dona.includes(termo)) soma += 8;
    else if (entrada.corpo.includes(termo)) soma += 3;
    else return 0;
  }
  return soma + (entrada.trecho ? 0 : 6);
};

const pedaco = (entrada, termo) => {
  const onde = entrada.corpo.indexOf(termo);
  const inicio = onde > 60 ? entrada.texto.indexOf(" ", onde - 50) + 1 : 0;
  const fim = entrada.texto.length > inicio + 110 ? entrada.texto.lastIndexOf(" ", inicio + 110) : entrada.texto.length;
  return (inicio ? "… " : "") + entrada.texto.slice(inicio, fim) + (fim < entrada.texto.length ? " …" : "");
};

const marcar = (indice) => {
  const linhas = todos("[role=option]", achados);
  marcado = linhas.length ? (indice + linhas.length) % linhas.length : -1;
  linhas.forEach((linha, i) => linha.setAttribute("aria-selected", i === marcado));
  if (marcado >= 0) {
    campo.setAttribute("aria-activedescendant", linhas[marcado].id);
    linhas[marcado].scrollIntoView({ block: "nearest" });
  } else campo.removeAttribute("aria-activedescendant");
};

const fechar = () => { achados.hidden = true; campo.setAttribute("aria-expanded", "false"); marcar(-1); };

const avisar = (texto) => {
  const linha = document.createElement("li");
  linha.className = "vazio";
  linha.textContent = texto;
  achados.replaceChildren(linha);
};

const procurar = async () => {
  const pedido = campo.value;
  const termos = simples(pedido).split(/\s+/).filter((termo) => termo.length > 1);
  if (!termos.length) return fechar();
  let lista;
  try {
    lista = await carregar();
  } catch {
    entradas = null;
    avisar("A busca não carregou. Confira a internet e tente de novo.");
  }
  if (campo.value !== pedido) return;
  if (lista) {
    const melhores = lista.map((entrada) => [pontos(entrada, termos), entrada]).filter(([valor]) => valor)
      .sort((a, b) => b[0] - a[0]).slice(0, 12);
    if (melhores.length) {
      achados.replaceChildren(...melhores.map(([, entrada], i) => {
        const linha = document.createElement("li");
        linha.id = `achado-${i}`;
        linha.setAttribute("role", "option");
        const link = document.createElement("a");
        link.href = entrada.endereco;
        link.tabIndex = -1;
        const lugar = document.createElement("span");
        if (entrada.trecho) lugar.textContent = ` ${entrada.pagina}`;
        const texto = document.createElement("small");
        texto.textContent = pedaco(entrada, termos[0]);
        link.append(entrada.trecho || entrada.pagina, lugar, texto);
        linha.append(link);
        return linha;
      }));
    } else avisar("Nada encontrado. Tente uma palavra mais curta.");
  }
  achados.hidden = false;
  campo.setAttribute("aria-expanded", "true");
  marcar(lista && um("[role=option]", achados) ? 0 : -1);
};

campo.addEventListener("focus", () => carregar().catch(() => { entradas = null; }), { once: true });
campo.addEventListener("input", procurar);
campo.addEventListener("focus", () => { if (campo.value) procurar(); });
campo.addEventListener("keydown", (evento) => {
  if (evento.key === "ArrowDown") { evento.preventDefault(); marcar(marcado + 1); }
  else if (evento.key === "ArrowUp") { evento.preventDefault(); marcar(marcado - 1); }
  else if (evento.key === "Enter") um("[aria-selected=true] a", achados)?.click();
  else if (evento.key === "Escape") fechar();
});
achados.addEventListener("click", fechar);
document.addEventListener("click", (evento) => { if (!evento.target.closest(".busca")) fechar(); });
document.addEventListener("keydown", (evento) => {
  if (evento.key === "/" && !evento.ctrlKey && !evento.metaKey && !evento.target.closest("input")) { evento.preventDefault(); campo.focus(); }
});

// No celular a tabela vira lista, e cada valor leva o nome da coluna.
todos("table").forEach((tabela) => {
  const nomes = todos("thead th", tabela).map((th) => th.textContent);
  todos("tbody tr", tabela).forEach((linha) => [...linha.children].forEach((celula, i) => { if (i && nomes.length > 2) celula.dataset.coluna = nomes[i]; }));
});

// Filtro de itens e receitas
todos("[data-filtro]").forEach((filtro) => filtro.addEventListener("input", () => {
  const termo = simples(filtro.value.trim());
  let sobrou = false;
  todos("[data-grupo]").forEach((grupo) => {
    let algum = false;
    todos("tr[data-nome]", grupo).forEach((linha) => {
      linha.hidden = !simples(linha.dataset.nome).includes(termo);
      algum ||= !linha.hidden;
    });
    grupo.hidden = !algum;
    sobrou ||= algum;
  });
  um(".nada").hidden = sobrou;
}));

// Mapa
const fichas = um(".fichas");
if (fichas) {
  const mostrar = (id) => {
    const ficha = id && um(`#${CSS.escape(id)}`, fichas);
    if (!ficha) return false;
    fichas.classList.add("vivas");
    todos(".ficha", fichas).forEach((outra) => outra.classList.toggle("aberta", outra === ficha));
    todos(".pino").forEach((pino) => pino.classList.toggle("escolhido", pino.hash === `#${id}`));
    return true;
  };
  um(".mapa").addEventListener("click", (evento) => {
    const link = evento.target.closest('a[href^="#mapa-"]');
    if (!link || !mostrar(link.hash.slice(1))) return;
    evento.preventDefault();
    // O endereço muda sem rolar a página, para o mapa não sair da vista.
    history.replaceState(null, "", link.hash);
  });
  if (!mostrar(location.hash.slice(1))) mostrar(um(".ficha", fichas).id);
  addEventListener("hashchange", () => mostrar(location.hash.slice(1)));
}
