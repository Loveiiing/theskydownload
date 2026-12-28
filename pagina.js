// A página funciona sem este arquivo. Ele só mantém a versão em dia e ajuda quem abriu em outro aparelho.
const todos = (seletor) => document.querySelectorAll(seletor);
const escrever = (seletor, texto) => todos(seletor).forEach((el) => { el.textContent = texto; });

const noWindows = /Windows NT/.test(navigator.userAgent);
const noLinux = /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);
const comecou = document.querySelector(".comecou");
// No Linux o botão principal nunca deve induzir a baixar o executável de Windows.
if (noLinux) {
  todos(".abertura [data-baixar], .fim [data-baixar]").forEach(link => { link.hidden = true; });
  const info = document.querySelector(".abertura .baixar .miudo");
  if (info) info.textContent = "Linux de 64 bits: consulte a disponibilidade abaixo.";
}

todos("[data-baixar]").forEach((link) => link.addEventListener("click", () => {
  comecou.innerHTML = "O download vai começar. Se o Windows avisar que o editor é desconhecido, veja <a href=\"#instalar\">como instalar</a>.";
  comecou.hidden = false;
}));

if (!noWindows && !noLinux) {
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
    const linuxLauncher = arquivos.find(a => a.name === "BeforeTheSkyLauncher-linux.tar.gz");
    const linuxGame = arquivos.find(a => a.name === `BeforeTheSky-${etiqueta.replace(/^v/, "")}-linux-x86_64.zip`);
    const manifest = arquivos.find(a => a.name === "manifesto.json");
    if (linuxLauncher && linuxGame && manifest) {
      todos("[data-linux-download]").forEach(link => { link.href = linuxLauncher.browser_download_url; link.hidden = false; });
      escrever("[data-linux-status]", "Linux x86_64: disponível nesta versão.");
    } else {
      escrever("[data-linux-status]", "Linux x86_64: versão pública ainda em preparação. Não baixe o .exe para Linux.");
    }
    const launcher = tamanho("Launcher.exe");
    const jogo = tamanho("windows-x86_64.zip");
    escrever("[data-versao]", etiqueta.replace(/^v/, ""));
    if (launcher) escrever("[data-tamanho-launcher]", `${Math.round(launcher / 1e6)}\u00a0MB`);
    if (jogo) escrever("[data-tamanho-jogo]", `${(jogo / 1e9).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}\u00a0GB`);
  })
  .catch(() => escrever("[data-linux-status]", "Não foi possível consultar a versão Linux. Tente novamente mais tarde."));
