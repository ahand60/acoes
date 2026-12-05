/* =========================================================
   i18n-estrangeiros.js (Modo Automático via Google Translate)
   Conecta os botões PT / EN / ES / FR do site ao motor de
   tradução automática do Google, sem precisar editar chaves
   manualmente a cada alteração no HTML.
   ========================================================= */

(function () {
  const SUPPORTED_LANGS = ["pt", "en", "es", "fr"];
  const buttons = Array.from(document.querySelectorAll(".lang-btn[data-lang]"));

  // 1. Oculta a barra superior padrão e balões do Google Tradutor
  const style = document.createElement("style");
  style.textContent = `
    .skiptranslate,
    #google_translate_element,
    .goog-te-banner-frame,
    #goog-gt-tt,
    .goog-te-balloon-frame {
      display: none !important;
    }
    body {
      top: 0px !important;
      position: static !important;
    }
    font {
      background-color: transparent !important;
      box-shadow: none !important;
    }
  `;
  document.head.appendChild(style);

  // 2. Cria o container invisível exigido pelo script do Google
  const gtContainer = document.createElement("div");
  gtContainer.id = "google_translate_element";
  gtContainer.style.display = "none";
  document.body.appendChild(gtContainer);

  // 3. Atualiza o visual dos botões PT / EN / ES / FR
  function updateButtonsUI(activeLang) {
    buttons.forEach((btn) => {
      const isSelected = btn.getAttribute("data-lang") === activeLang;
      btn.setAttribute("aria-pressed", String(isSelected));
    });
  }

  // 4. Define o cookie googtrans para manter o idioma escolhido
  function setGoogleTranslateCookie(lang) {
    const cookieVal = lang === "pt" ? "/pt/pt" : `/pt/${lang}`;
    document.cookie = `googtrans=${cookieVal}; path=/`;
    if (window.location.hostname) {
      document.cookie = `googtrans=${cookieVal}; domain=${window.location.hostname}; path=/`;
    }
  }

  // 5. Dispara a troca de idioma no seletor oculto do Google
  function triggerTranslation(lang) {
    const safeLang = SUPPORTED_LANGS.includes(lang) ? lang : "pt";
    updateButtonsUI(safeLang);
    setGoogleTranslateCookie(safeLang);

    if (safeLang === "pt") {
      // Restaura o português original limpo
      const iframe = document.querySelector(".goog-te-banner-frame");
      if (iframe && iframe.contentDocument) {
        const restoreBtn = iframe.contentDocument.querySelector("button[id*='restore']");
        if (restoreBtn) {
          restoreBtn.click();
          return;
        }
      }
      

// Fallback caso o iframe não responda: limpa URL e recarrega
      const url = new URL(window.location.href);
      url.searchParams.delete("lang");
      window.location.href = url.toString();
      return;
    }

    const select = document.querySelector(".goog-te-combo");
    if (select) {
      select.value = safeLang;
      select.dispatchEvent(new Event("change"));
    } else {
      // Se o script do Google ainda estiver carregando, tenta novamente
      setTimeout(() => triggerTranslation(safeLang), 300);
    }
  }

  // 6. Função de inicialização chamada pela API do Google Translate
  window.googleTranslateElementInit = function () {
    new window.google.translate.TranslateElement(
      {
        pageLanguage: "pt",
        includedLanguages: "pt,en,es,fr",
        autoDisplay: false
      },
      "google_translate_element"
    );

    // Verifica se a URL veio com ?lang=en, ?lang=es ou ?lang=fr
    const urlLang = new URLSearchParams(window.location.search).get("lang");
    if (urlLang && SUPPORTED_LANGS.includes(urlLang) && urlLang !== "pt") {
      setTimeout(() => triggerTranslation(urlLang), 400);
    } else {
      // Verifica se já existia um cookie ativo
      const match = document.cookie.match(/googtrans=\/pt\/([a-z]{2})/);
      if (match && SUPPORTED_LANGS.includes(match[1])) {
        updateButtonsUI(match[1]);
      }
    }
  };

  // 7. Carrega o script oficial do Google Translate
  const gtScript = document.createElement("script");
  gtScript.src = "https://google.com";
  gtScript.async = true;
  document.body.appendChild(gtScript);

  // 8. Conecta os cliques nos botões PT / EN / ES / FR
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetLang = btn.getAttribute("data-lang");
      triggerTranslation(targetLang);
    });
  });
})();
