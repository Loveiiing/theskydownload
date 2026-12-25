// A página funciona sem este arquivo. Ele só mantém a versão em dia e ajuda quem abriu em outro aparelho.
const todos = (seletor) => document.querySelectorAll(seletor);
const escrever = (seletor, texto) => todos(seletor).forEach((el) => { el.textContent = texto; });

const noWindows = /Windows NT/.test(navigator.userAgent);
const comecou = document.querySelector(".comecou");

todos("[data-baixar]").forEach((link) => link.addEventListener("click", () => {
  comecou.innerHTML = "O download vai começar. Se o Windows avisar que o editor é desconhecido, veja <a href=\"#instalar\">como instalar</a>.";
  comecou.hidden = false;
}));

if (!noWindows) {
  document.querySelector(".outro-aparelho").hidden = false;
  const mandar = document.querySelector("[data-mandar]");
  const endereco = location.href.split("#")[0];
  if (!navigator.share) mandar.textContent = "Copiar o link";
  mandar.addEventListener("click", async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url: endereco });
      } else {
        await navigator.clipboard.writeText(endereco);
        mandar.textContent = "Link copiado";
      }
    } catch (erro) {
      if (erro.name !== "AbortError") mandar.textContent = endereco;
    }
  });
}

// Uma versão nova publicada no GitHub aparece aqui sozinha. Se a consulta falhar, ficam os números escritos na página.
fetch("https://api.github.com/repos/Loveiiing/theskydownload/releases/latest")
  .then((resposta) => (resposta.ok ? resposta.json() : Promise.reject(resposta.status)))
  .then(({ tag_name: etiqueta, assets: arquivos }) => {
    const tamanho = (final) => arquivos.find((a) => a.name.endsWith(final))?.size;
    const launcher = tamanho("Launcher.exe");
    const jogo = tamanho("windows-x86_64.zip");
    escrever("[data-versao]", etiqueta.replace(/^v/, ""));
    if (launcher) escrever("[data-tamanho-launcher]", `${Math.round(launcher / 1e6)}\u00a0MB`);
    if (jogo) escrever("[data-tamanho-jogo]", `${(jogo / 1e9).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}\u00a0GB`);
  })
  .catch(() => {});
