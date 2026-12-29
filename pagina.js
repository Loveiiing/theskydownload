// A página funciona sem este arquivo. Ele só mantém a versão em dia e ajuda quem abriu em outro aparelho.
const todos = (seletor) => document.querySelectorAll(seletor);
const escrever = (seletor, texto) => todos(seletor).forEach((el) => { el.textContent = texto; });

const noWindows = /Windows NT/.test(navigator.userAgent);
const noLinux = /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);
const comecou = document.querySelector(".comecou");
todos("[data-baixar]").forEach((link) => link.addEventListener("click", () => {
  if (!comecou) return;
  comecou.innerHTML = "O download vai começar. Se o Windows avisar que o editor é desconhecido, veja <a href=\"#instalar\">como instalar</a>.";
  comecou.hidden = false;
}));

if (!noWindows && !noLinux && document.querySelector(".outro-aparelho")) {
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

// Os links fixos apontam para a última versão verificada. Se a API falhar, continuam funcionando.
// A atualização só substitui links quando o pacote e o launcher daquela plataforma existem.
fetch("https://api.github.com/repos/Loveiiing/theskydownload/releases/latest")
  .then(res => res.ok ? res.json() : Promise.reject(res.status))
  .then(({ tag_name: etiqueta, assets: arquivos }) => {
    const versao = etiqueta.replace(/^v/, "");
    const asset = name => arquivos.find(a => a.name === name && a.state === "uploaded");
    const manifest = asset("manifesto.json");
    const win = asset("BeforeTheSkyLauncher.exe");
    const winGame = asset(`BeforeTheSky-${versao}-windows-x86_64.zip`);
    const linux = asset("BeforeTheSkyLauncher-linux.tar.gz") || asset("BeforeTheSkyLauncher");
    const linuxGame = asset(`BeforeTheSky-${versao}-linux-x86_64.zip`);
    const link = (selector, file) => todos(selector).forEach(el => { el.href = file.browser_download_url; el.hidden = false; });
    // Cada plataforma só muda quando a release tem o launcher e o pacote dela.
    if (manifest && win && winGame) {
      link("[data-baixar]", win);
      link("[data-win-game]", winGame);
      escrever("[data-versao]", versao);
      escrever("[data-tamanho-launcher]", `${Math.round(win.size / 1e6)} MB`);
      escrever("[data-tamanho-jogo]", `${(winGame.size / 1e9).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} GB`);
    }
    if (manifest && linux && linuxGame) {
      link("[data-linux-download]", linux);
      link("[data-linux-game]", linuxGame);
      escrever("[data-linux-status]", `Linux x86_64: disponível na versão ${versao}.`);
    }
  })
  .catch(() => {}); // O fallback estático permanece utilizável.
