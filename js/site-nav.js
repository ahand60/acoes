/* =========================================================
   site-nav.js
   Controla as interações da página sem precisar de servidor:
   1. Menu principal que se adapta ao tamanho da tela
   2. Abas de moradia e regiões
   3. Acordeão de documentos e dúvidas frequentes
   4. Jornada documental passo a passo (sem cookies/servidor)
   5. Seletor de rotas de transporte público com Google Maps
   ========================================================= */

(function () {
  // Carrega suporte ao atributo popover só em navegadores antigos que ainda não têm
  if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
    import("https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js").catch(() => {});
  }

  // Carrega polyfill de focusgroup para navegação por setas nas abas quando não houver suporte nativo
  if (!Object.hasOwn(HTMLElement.prototype, "focusGroup")) {
    import("https://unpkg.com/@microsoft/focusgroup-polyfill@latest/dist/index.js")
      .then((mod) => {
        if (typeof mod.polyfill === "function") mod.polyfill();
      })
      .catch(() => {});
  }

  // =========================================================
  // 1. MENU DE NAVEGAÇÃO ADAPTATIVO
  // =========================================================
  const header = document.querySelector(".site-header");
  const inner = header?.querySelector(".header-inner");
  const menu = document.getElementById("site-menu");

  if (header && inner && menu) {
    const dropdownItems = Array.from(menu.querySelectorAll(".nav-dropdown"));
    let lastCollapsedWidth = 0;

    // Posiciona o submenu via coordenadas quando o navegador ainda não suporta anchor positioning
    function positionFallbackSubmenu(trigger, submenu) {
      if (CSS.supports("position-area", "block-end")) return;
      const tRect = trigger.getBoundingClientRect();
      const sRect = submenu.getBoundingClientRect();
      let top = tRect.bottom + 8;
      if (top + sRect.height > window.innerHeight && tRect.top - sRect.height - 8 >= 0) {
        top = tRect.top - sRect.height - 8;
      }
      const maxLeft = Math.max(0, window.innerWidth - sRect.width - 8);
      const left = Math.min(Math.max(8, tRect.left), maxLeft);
      submenu.style.top = `${top}px`;
      submenu.style.left = `${left}px`;
    }

    // Mede se todos os links cabem em uma linha; se não couberem, recolhe para o botão Menu
    function syncNavLayout() {
      const currentWidth = header.getBoundingClientRect().width;
      const wasWide = header.classList.contains("is-wide");

      // Enquanto estiver recolhido, só tenta medir de novo se a barra tiver crescido
      if (!wasWide && lastCollapsedWidth > 0 && currentWidth <= lastCollapsedWidth) {
        return;
      }

      const wasMenuOpen = !wasWide && menu.matches(":popover-open");
      header.classList.add("is-measuring", "is-wide");
      menu.removeAttribute("popover");

      for (const item of dropdownItems) {
        const sub = item.querySelector(".dropdown-list");
        if (sub) {
          sub.removeAttribute("popover");
          sub.hidden = true;
        }
      }

      const wide = inner.scrollWidth <= inner.clientWidth;
      header.classList.toggle("is-wide", wide);

      if (wide) {
        lastCollapsedWidth = 0;
        menu.removeAttribute("popover");
        for (const item of dropdownItems) {
          const trigger = item.querySelector(".dropdown-trigger");
          const sub = item.querySelector(".dropdown-list");
          if (trigger && sub) {
            sub.setAttribute("popover", "auto");
            sub.hidden = false;
            trigger.setAttribute("aria-expanded", "false");
          }
        }
      } else {
        lastCollapsedWidth = currentWidth;
        menu.setAttribute("popover", "auto");
        for (const item of dropdownItems) {
          const trigger = item.querySelector(".dropdown-trigger");
          const sub = item.querySelector(".dropdown-list");
          if (trigger && sub) {
            sub.removeAttribute("popover");
            sub.hidden = true;
            trigger.setAttribute("aria-expanded", "false");
          }
        }
        if (wasMenuOpen && typeof menu.showPopover === "function") {
          try {
            menu.showPopover();
          } catch (_) {}
        }
      }

      requestAnimationFrame(() => header.classList.remove("is-measuring"));
    }

    for (const item of dropdownItems) {
      const trigger = item.querySelector(".dropdown-trigger");
      const submenu = item.querySelector(".dropdown-list");
      if (!trigger || !submenu) continue;

      let hoverPreview = false;

      trigger.addEventListener("click", (event) => {
        if (header.classList.contains("is-wide")) {
          if (hoverPreview) {
            hoverPreview = false;
            event.preventDefault();
          }
          return;
        }
        const willOpen = submenu.hidden;
        submenu.hidden = !willOpen;
        trigger.setAttribute("aria-expanded", String(willOpen));
      });

      submenu.addEventListener("toggle", (event) => {
        if (!header.classList.contains("is-wide")) return;
        const isOpen = event.newState === "open";
        trigger.setAttribute("aria-expanded", String(isOpen));
        if (!isOpen) hoverPreview = false;
        if (isOpen) positionFallbackSubmenu(trigger, submenu);
      });

      item.addEventListener("pointerenter", (event) => {
        if (
          !header.classList.contains("is-wide") ||
          !window.matchMedia("(hover: hover)").matches ||
          event.pointerType === "touch"
        ) {
          return;
        }
        if (!submenu.matches(":popover-open") && typeof submenu.showPopover === "function") {
          try {
            hoverPreview = true;
            submenu.showPopover({ source: trigger });
          } catch (_) {
            hoverPreview = false;
          }
        }
      });

      item.addEventListener("pointerleave", () => {
        if (hoverPreview && submenu.matches(":popover-open") && typeof submenu.hidePopover === "function") {
          hoverPreview = false;
          try {
            submenu.hidePopover();
          } catch (_) {}
        }
      });

      item.addEventListener("focusout", (event) => {
        if (
          header.classList.contains("is-wide") &&
          event.relatedTarget &&
          !item.contains(event.relatedTarget) &&
          submenu.matches(":popover-open") &&
          typeof submenu.hidePopover === "function"
        ) {
          hoverPreview = false;
          try {
            submenu.hidePopover();
          } catch (_) {}
        }
      });

      submenu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          if (!header.classList.contains("is-wide") && menu.matches(":popover-open")) {
            try {
              menu.hidePopover();
            } catch (_) {}
          }
        });
      });
    }

    menu.querySelectorAll(":scope > li > a").forEach((link) => {
      link.addEventListener("click", () => {
        if (!header.classList.contains("is-wide") && menu.matches(":popover-open")) {
          try {
            menu.hidePopover();
          } catch (_) {}
        }
      });
    });

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(syncNavLayout);
      ro.observe(header);
      ro.observe(menu);
    }

    // Permite recalcular o menu quando o usuário troca o idioma da página
    window.syncSiteNavLayout = function () {
      lastCollapsedWidth = 0;
      syncNavLayout();
    };
    syncNavLayout();
  }

  // =========================================================
  // 2. ABAS INTERATIVAS (Moradia, Regiões e Custo de Vida)
  // =========================================================
  document.querySelectorAll(".tabs").forEach((tabContainer) => {
    const tablist = tabContainer.querySelector('[role="tablist"], [focusgroup*="tablist"]');
    const scroller = tabContainer.querySelector(".tablist-scroller");
    const tabs = Array.from(tabContainer.querySelectorAll('[role="tab"], .tablist-scroller button'));
    const panels = Array.from(tabContainer.querySelectorAll('[role="tabpanel"]'));

    if (!tablist || tabs.length === 0 || panels.length === 0) return;

    function selectTab(selectedTab, moveFocus = false) {
      tabs.forEach((tab) => {
        const isSelected = tab === selectedTab;
        tab.setAttribute("aria-selected", String(isSelected));
        tab.toggleAttribute("focusgroupstart", isSelected);
        if (!Object.hasOwn(HTMLElement.prototype, "focusGroup")) {
          if (isSelected) tab.removeAttribute("tabindex");
          else tab.tabIndex = -1;
        }
      });

      panels.forEach((panel) => {
        const owns = panel.getAttribute("aria-labelledby") === selectedTab.id;
        if (owns) {
          panel.hidden = false;
          if (!panel.querySelector("a, button, input, details, summary, [tabindex]")) {
            panel.tabIndex = 0;
          }
          // Ao voltar para a aba do Leaflet, força o recálculo do tamanho do mapa
          if (panel.querySelector("#leaflet-campus-map") && typeof window.invalidateLeafletMap === "function") {
            window.requestAnimationFrame(() => window.invalidateLeafletMap());
          }
        } else {
          panel.hidden = "until-found";
          panel.removeAttribute("tabindex");
        }
      });

      selectedTab.scrollIntoView({ block: "nearest", inline: "nearest", container: "nearest" });
      if (moveFocus) selectedTab.focus();
    }

    const initialTab = tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0];
    selectTab(initialTab, false);

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => selectTab(tab, false));
      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;

        if (nextIndex !== null) {
          event.preventDefault();
          selectTab(tabs[nextIndex], true);
        }
      });
    });

    // Se o usuário usar Ctrl+F e achar texto em uma aba fechada, abre a aba automaticamente
    panels.forEach((panel) => {
      panel.addEventListener("beforematch", () => {
        const tabId = panel.getAttribute("aria-labelledby");
        const ownerTab = tabs.find((t) => t.id === tabId);
        if (ownerTab) selectTab(ownerTab, false);
      });
    });

    if (scroller && !CSS.supports("animation-timeline", "scroll()")) {
      const first = scroller.firstElementChild;
      const last = scroller.lastElementChild;
      if (first && last && typeof IntersectionObserver !== "undefined") {
        const io = new IntersectionObserver(
          (entries) => {
            for (const { target, intersectionRatio } of entries) {
              scroller.classList.toggle(target === first ? "more-start" : "more-end", intersectionRatio < 1);
            }
          },
          { root: scroller, threshold: 1, rootMargin: "1px" }
        );
        io.observe(first);
        io.observe(last);
      }
    }
  });

  // =========================================================
  // 3. ACORDEÃO: BOTÃO EXPANDIR / RECOLHER TUDO
  // =========================================================
  function toggleAccordionAll(button, accordion) {
    const expand = button.getAttribute("aria-expanded") !== "true";
    for (const details of accordion.querySelectorAll(":scope > details")) {
      details.open = expand;
    }
  }

  document.addEventListener(
    "command",
    (event) => {
      if (event.command !== "--toggle-all") return;
      toggleAccordionAll(event.source, event.target);
    },
    { capture: true }
  );

  if (!Object.hasOwn(HTMLButtonElement.prototype, "commandForElement")) {
    document.querySelectorAll('[command="--toggle-all"][commandfor]').forEach((button) => {
      button.addEventListener("click", () => {
        const target = document.getElementById(button.getAttribute("commandfor"));
        if (target) toggleAccordionAll(button, target);
      });
    });
  }

  document.addEventListener(
    "toggle",
    (event) => {
      if (!event.target.matches(".accordion > details")) return;
      const accordion = event.target.parentElement;
      const button = accordion.querySelector('[command="--toggle-all"]');
      if (!button) return;
      const items = accordion.querySelectorAll(":scope > details");
      button.setAttribute("aria-expanded", String(Array.prototype.every.call(items, (d) => d.open)));
    },
    { capture: true }
  );

  // =========================================================
  // 4. JORNADA DOCUMENTAL PROGRESSIVA (Checklist + Documentos)
  // Estado mantido apenas em memória durante a apresentação,
  // sem cookies e sem servidor.
  // =========================================================
  const journeyRoot = document.getElementById("checklist-chegada");
  if (journeyRoot) {
    const stepCards = Array.from(journeyRoot.querySelectorAll(".ri-step-card[data-step]"));
    const progressEl = document.getElementById("checklist-progress");
    const statusText = document.getElementById("checklist-status");
    const liveRegion = document.getElementById("checklist-live");
    const unlockAllBtn = document.getElementById("checklist-unlock-all");
    const resetBtn = document.getElementById("checklist-reset");

    let viewAllMode = false;

    const STEP_TEXTS = {
      pt: {
        progress: (d, t) => `${d} de ${t} etapas concluídas`,
        done: "Concluído",
        available: "Liberado",
        locked: "Bloqueado",
        viewAllOn: "Voltar ao modo passo a passo",
        viewAllOff: "Visualizar todas as etapas",
        unlockedNotice: (n) => `Etapa ${n} liberada.`
      },
      en: {
        progress: (d, t) => `${d} of ${t} steps completed`,
        done: "Completed",
        available: "Unlocked",
        locked: "Locked",
        viewAllOn: "Back to step-by-step mode",
        viewAllOff: "Preview all steps",
        unlockedNotice: (n) => `Step ${n} unlocked.`
      },
      es: {
        progress: (d, t) => `${d} de ${t} pasos completados`,
        done: "Completado",
        available: "Disponible",
        locked: "Bloqueado",
        viewAllOn: "Volver al modo paso a paso",
        viewAllOff: "Ver todos los pasos",
        unlockedNotice: (n) => `Paso ${n} desbloqueado.`
      },
      fr: {
        progress: (d, t) => `${d} sur ${t} étapes terminées`,
        done: "Terminé",
        available: "Débloqué",
        locked: "Verrouillé",
        viewAllOn: "Revenir au mode pas à pas",
        viewAllOff: "Voir toutes les étapes",
        unlockedNotice: (n) => `Étape ${n} débloquée.`
      }
    };

    function getLangCode() {
      const code = (document.documentElement.lang || "pt-BR").slice(0, 2).toLowerCase();
      return STEP_TEXTS[code] ? code : "pt";
    }

    function syncJourney() {
      const lang = getLangCode();
      const t = STEP_TEXTS[lang];
      let previousDone = true;
      let completedCount = 0;

      stepCards.forEach((card) => {
        const cb = card.querySelector('input[type="checkbox"]');
        const badge = card.querySelector(".ri-step-badge");
        const content = card.querySelector(".ri-step-conteudo");
        const lockMsg = card.querySelector(".ri-step-aviso-bloqueio");
        if (!cb || !content) return;

        // Se uma etapa anterior foi desmarcada no modo passo a passo, trava as seguintes
        if (!previousDone && cb.checked && !viewAllMode) {
          cb.checked = false;
        }

        const isDone = cb.checked;
        if (isDone) completedCount += 1;

        const isUnlocked = viewAllMode || previousDone;
        cb.disabled = !isUnlocked;

        card.classList.toggle("is-done", isDone);
        card.classList.toggle("is-locked", !isUnlocked);

        if (isUnlocked) {
          content.removeAttribute("inert");
          content.hidden = false;
          if (lockMsg) lockMsg.hidden = true;
        } else {
          content.setAttribute("inert", "");
          content.hidden = true;
          if (lockMsg) lockMsg.hidden = false;
        }

        if (badge) {
          badge.textContent = isDone ? t.done : (isUnlocked ? t.available : t.locked);
        }

        previousDone = isDone;
      });

      if (progressEl) {
        progressEl.max = stepCards.length;
        progressEl.value = completedCount;
      }
      if (statusText) {
        statusText.textContent = t.progress(completedCount, stepCards.length);
      }
      if (unlockAllBtn) {
        unlockAllBtn.setAttribute("aria-pressed", String(viewAllMode));
        unlockAllBtn.textContent = viewAllMode ? t.viewAllOn : t.viewAllOff;
      }
    }

    stepCards.forEach((card, index) => {
      const cb = card.querySelector('input[type="checkbox"]');
      if (!cb) return;
      cb.addEventListener("change", () => {
        const wasChecked = cb.checked;
        syncJourney();
        if (wasChecked && liveRegion && index + 1 < stepCards.length) {
          const t = STEP_TEXTS[getLangCode()];
          liveRegion.textContent = t.unlockedNotice(index + 2);
        }
      });
    });

    if (unlockAllBtn) {
      unlockAllBtn.addEventListener("click", () => {
        viewAllMode = !viewAllMode;
        syncJourney();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        viewAllMode = false;
        stepCards.forEach((card) => {
          const cb = card.querySelector('input[type="checkbox"]');
          if (cb) cb.checked = false;
        });
        if (liveRegion) liveRegion.textContent = "";
        syncJourney();
      });
    }

    window.updateChecklistProgressText = syncJourney;
    syncJourney();
  }

  // =========================================================
  // 5. INTEGRAÇÃO GOOGLE MAPS PARA TRANSPORTE PÚBLICO
  // Permite trocar o ponto de partida e abrir a rota em
  // transporte público direto no Google Maps.
  // =========================================================
  const mapContainer = document.getElementById("mapa-rotas");
  if (mapContainer) {
    const DEST = "IFSP Campus Guarulhos, Av. Salgado Filho, 3501, Guarulhos - SP";
    const routeButtons = Array.from(mapContainer.querySelectorAll(".ri-rota-btn[data-route]"));
    const routeTitleEl = document.getElementById("rota-titulo");
    const routeDescEl = document.getElementById("rota-descricao");
    const routeCardEl = document.getElementById("rota-cartao");
    const routeLinkEl = document.getElementById("rota-google-maps-link");
    const mapIframe = document.getElementById("mapa-google-iframe");

    const ROUTES = {
      gru: {
        origin: "Aeroporto Internacional de Guarulhos, Guarulhos - SP",
        embedQuery: "IFSP Campus Guarulhos, Av. Salgado Filho, 3501, Guarulhos - SP",
        pt: {
          title: "Aeroporto Internacional de Guarulhos (GRU) -> Campus",
          desc: "Desembarque dentro de Guarulhos. Use táxi oficial Guarucoop, Uber nos Terminais 1, 2 ou 3, ou consulte no Google Maps a combinação de ônibus municipais até a Av. Salgado Filho.",
          card: "Cartão recomendado após matrícula: Bilhete Único Guarulhos (Guarupass)."
        },
        en: {
          title: "Guarulhos International Airport (GRU) -> Campus",
          desc: "You land inside Guarulhos. Use official Guarucoop taxis, Uber at Terminals 1–3, or check Google Maps transit for municipal buses toward Av. Salgado Filho.",
          card: "Recommended transit card after enrollment: Guarupass Student Card."
        },
        es: {
          title: "Aeropuerto Internacional de Guarulhos (GRU) -> Campus",
          desc: "El aeropuerto está en Guarulhos. Usa taxis Guarucoop, Uber en Terminales 1–3 o consulta en Google Maps las líneas municipales hacia Av. Salgado Filho.",
          card: "Tarjeta recomendada tras matricularte: Guarupass Escolar."
        },
        fr: {
          title: "Aéroport International de Guarulhos (GRU) -> Campus",
          desc: "Vous atterrissez à Guarulhos. Utilisez Guarucoop, Uber aux Terminaux 1–3 ou consultez Google Maps pour les bus municipaux vers Av. Salgado Filho.",
          card: "Carte recommandée après inscription : Guarupass Étudiant."
        }
      },
      centro: {
        origin: "Avenida Paulo Faccini, Centro, Guarulhos - SP",
        embedQuery: "Avenida Paulo Faccini, Guarulhos - SP to Av. Salgado Filho, 3501, Guarulhos - SP",
        pt: {
          title: "Centro / Av. Paulo Faccini -> IFSP Guarulhos",
          desc: "Ligação direta pela própria Av. Salgado Filho com ônibus municipais frequentes (como a linha 210 — Vila Rio / Jardim Angélica), descendo em frente ou próximo ao campus.",
          card: "Meio de pagamento: Bilhete Único Guarulhos (Guarupass)."
        },
        en: {
          title: "Downtown / Av. Paulo Faccini -> IFSP Guarulhos",
          desc: "Direct ride up Av. Salgado Filho via frequent municipal buses (such as line 210) stopping near the campus entrance.",
          card: "Transit card: Guarulhos Municipal Bilhete Único (Guarupass)."
        },
        es: {
          title: "Centro / Av. Paulo Faccini -> IFSP Guarulhos",
          desc: "Conexión directa por Av. Salgado Filho con líneas municipales frecuentes (como la línea 210) hasta la entrada del campus.",
          card: "Tarjeta: Bilhete Único Guarulhos (Guarupass)."
        },
        fr: {
          title: "Centre-ville / Av. Paulo Faccini -> IFSP Guarulhos",
          desc: "Liaison directe via Av. Salgado Filho par les bus municipaux (comme la ligne 210) jusqu'au campus.",
          card: "Titre de transport : Bilhete Único Guarulhos (Guarupass)."
        }
      },
      armenia: {
        origin: "Estação Armênia do Metrô, São Paulo - SP",
        embedQuery: "Metrô Armênia, São Paulo - SP",
        pt: {
          title: "Metrô Armênia (Linha 1-Azul) -> IFSP Guarulhos",
          desc: "Integração metropolitana via ônibus EMTU linha 555 (São Paulo Metrô Armênia -> Guarulhos), com parada na Av. Salgado Filho / Av. Benjamin Harris Hunnicutt.",
          card: "Cartões integrados: Cartão TOP Escolar (EMTU / Metrô / CPTM) + Bilhete Único SPTrans se usar ônibus na capital."
        },
        en: {
          title: "Armênia Metro Station (Blue Line 1) -> IFSP Guarulhos",
          desc: "Intercity metropolitan bus EMTU line 555 connects Armênia Metro Station to Av. Salgado Filho / Av. Benjamin Harris Hunnicutt near campus.",
          card: "Transit cards: TOP Student Card (EMTU / Metro / CPTM) + SPTrans if taking city buses in São Paulo."
        },
        es: {
          title: "Metro Armênia (Línea 1-Azul) -> IFSP Guarulhos",
          desc: "La línea metropolitana EMTU 555 conecta la estación Armênia con Av. Salgado Filho / Av. Benjamin Harris Hunnicutt junto al campus.",
          card: "Tarjetas: Cartão TOP Escolar (EMTU / Metro / CPTM) + SPTrans en la capital."
        },
        fr: {
          title: "Métro Armênia (Ligne 1-Bleue) -> IFSP Guarulhos",
          desc: "La ligne métropolitaine EMTU 555 relie le métro Armênia à l'Av. Salgado Filho / Av. Benjamin Harris Hunnicutt près du campus.",
          card: "Cartes : Cartão TOP Étudiant (EMTU / Métro / CPTM) + SPTrans à São Paulo."
        }
      },
      penha: {
        origin: "Estação Penha do Metrô, São Paulo - SP",
        embedQuery: "Metrô Penha, São Paulo - SP",
        pt: {
          title: "Metrô Penha (Linha 3-Vermelha) -> IFSP Guarulhos",
          desc: "Acesso pela linha metropolitana EMTU 443 (Metrô Penha / Cocaia), prática para quem vem da Zona Leste ou utiliza a Linha 3-Vermelha do Metrô.",
          card: "Cartões integrados: Cartão TOP (EMTU + Metrô)."
        },
        en: {
          title: "Penha Metro Station (Red Line 3) -> IFSP Guarulhos",
          desc: "Served by metropolitan bus EMTU 443 (Metrô Penha / Cocaia), ideal when arriving on Metro Red Line 3.",
          card: "Transit card: TOP Card (EMTU + Metro)."
        },
        es: {
          title: "Metro Penha (Línea 3-Roja) -> IFSP Guarulhos",
          desc: "Atendido por la línea metropolitana EMTU 443 (Metrô Penha / Cocaia), práctica desde la Línea 3-Roja del Metro.",
          card: "Tarjeta: Cartão TOP (EMTU + Metro)."
        },
        fr: {
          title: "Métro Penha (Ligne 3-Rouge) -> IFSP Guarulhos",
          desc: "Desservie par la ligne métropolitaine EMTU 443 (Metrô Penha / Cocaia) depuis la Ligne 3-Rouge du métro.",
          card: "Carte : Cartão TOP (EMTU + Métro)."
        }
      },
      cecap: {
        origin: "Estação Guarulhos-CECAP CPTM, Guarulhos - SP",
        embedQuery: "Estação Guarulhos-CECAP CPTM, Guarulhos - SP",
        pt: {
          title: "CPTM Linha 13-Jade (Estação Guarulhos-CECAP) -> Campus",
          desc: "Chegando de trem pela Linha 13-Jade da CPTM (que liga Eng. Goulart ao Aeroporto GRU), faça integração com ônibus municipais de Guarulhos rumo à Vila Rio de Janeiro.",
          card: "Cartões: Cartão TOP nos trens da CPTM/Metrô e Guarupass nos ônibus municipais."
        },
        en: {
          title: "CPTM Line 13-Jade (Guarulhos-CECAP Station) -> Campus",
          desc: "Arriving by CPTM Line 13-Jade commuter rail (linking Eng. Goulart to GRU Airport), transfer to municipal Guarulhos buses heading to Vila Rio de Janeiro.",
          card: "Cards: TOP Card on CPTM/Metro rail and Guarupass on city buses."
        },
        es: {
          title: "CPTM Línea 13-Jade (Estación Guarulhos-CECAP) -> Campus",
          desc: "Al llegar por la Línea 13-Jade de CPTM, combina con autobuses municipales de Guarulhos hacia Vila Rio de Janeiro.",
          card: "Tarjetas: Cartão TOP en trenes CPTM/Metro y Guarupass en autobuses municipales."
        },
        fr: {
          title: "CPTM Ligne 13-Jade (Gare Guarulhos-CECAP) -> Campus",
          desc: "En arrivant par le train CPTM Ligne 13-Jade, prenez une correspondance avec les bus municipaux vers Vila Rio de Janeiro.",
          card: "Cartes : Cartão TOP sur CPTM/Métro et Guarupass dans les bus municipaux."
        }
      },
      tucuruvi: {
        origin: "Estação Tucuruvi do Metrô, São Paulo - SP",
        embedQuery: "Metrô Tucuruvi, São Paulo - SP",
        pt: {
          title: "Metrô Tucuruvi (Linha 1-Azul) -> IFSP Guarulhos",
          desc: "Uma das conexões mais usadas da Zona Norte: linhas intermunicipais EMTU (como 003, 110 e 532) ligam o Metrô Tucuruvi a Guarulhos, combinadas com linhas municipais na Av. Salgado Filho (210, 263, 274, 356).",
          card: "Cartões: Cartão TOP (Metrô + EMTU) e Guarupass (ônibus municipais de Guarulhos)."
        },
        en: {
          title: "Tucuruvi Metro Station (Blue Line 1) -> IFSP Guarulhos",
          desc: "Popular northern connection: EMTU intercity buses (003, 110, 532) connect Tucuruvi Metro to Guarulhos, linking with municipal lines on Av. Salgado Filho (210, 263, 274, 356).",
          card: "Cards: TOP Card (Metro + EMTU) and Guarupass (Guarulhos municipal buses)."
        },
        es: {
          title: "Metro Tucuruvi (Línea 1-Azul) -> IFSP Guarulhos",
          desc: "Conexión frecuente desde Zona Norte: líneas EMTU (003, 110, 532) conectan con Guarulhos, junto con líneas municipales en Av. Salgado Filho (210, 263, 274, 356).",
          card: "Tarjetas: Cartão TOP (Metro + EMTU) y Guarupass (autobuses municipales)."
        },
        fr: {
          title: "Métro Tucuruvi (Ligne 1-Bleue) -> IFSP Guarulhos",
          desc: "Liaison fréquente au nord : les bus EMTU (003, 110, 532) relient Tucuruvi à Guarulhos, en correspondance avec les lignes municipales sur l'Av. Salgado Filho (210, 263, 274, 356).",
          card: "Cartes : Cartão TOP (Métro + EMTU) et Guarupass (bus municipaux)."
        }
      },
      tiete: {
        origin: "Terminal Rodoviário Tietê, São Paulo - SP",
        embedQuery: "Terminal Rodoviário Tietê, São Paulo - SP",
        pt: {
          title: "Terminal Rodoviário Tietê -> IFSP Guarulhos",
          desc: "Ao chegar de viagem rodoviária no Terminal Tietê (Linha 1-Azul do Metrô), siga uma estação até o Metrô Armênia para pegar a linha EMTU 555 ou utilize o ônibus direto até Guarulhos.",
          card: "Cartões: Cartão TOP (Metrô + EMTU) ou bilhete unitário QR Code."
        },
        en: {
          title: "Tietê Bus Terminal -> IFSP Guarulhos",
          desc: "From Tietê Bus Terminal (Metro Line 1), ride one stop to Armênia Station to board EMTU bus 555 or take a direct intercity bus to Guarulhos.",
          card: "Cards: TOP Card (Metro + EMTU) or single QR ticket."
        },
        es: {
          title: "Terminal de Autobuses Tietê -> IFSP Guarulhos",
          desc: "Desde la Terminal Tietê (Línea 1-Azul del Metro), avanza una estación hasta Armênia para tomar la línea EMTU 555 hacia Guarulhos.",
          card: "Tarjetas: Cartão TOP (Metro + EMTU) o billete QR."
        },
        fr: {
          title: "Gare Routière Tietê -> IFSP Guarulhos",
          desc: "Depuis le Terminal Tietê (Métro Ligne 1), allez jusqu'à la station Armênia pour prendre le bus EMTU 555 vers Guarulhos.",
          card: "Cartes : Cartão TOP (Métro + EMTU) ou billet QR."
        }
      }
    };

    let activeRoute = "gru";

    function selectRoute(routeKey, updateIframe = true) {
      const route = ROUTES[routeKey] || ROUTES.gru;
      activeRoute = routeKey;
      const lang = (document.documentElement.lang || "pt-BR").slice(0, 2).toLowerCase();
      const copy = route[lang] || route.pt;

      routeButtons.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.getAttribute("data-route") === routeKey));
      });

      if (routeTitleEl) routeTitleEl.textContent = copy.title;
      if (routeDescEl) routeDescEl.textContent = copy.desc;
      if (routeCardEl) routeCardEl.textContent = copy.card;

      if (routeLinkEl) {
        const transitUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(route.origin)}&destination=${encodeURIComponent(DEST)}&travelmode=transit`;
        routeLinkEl.href = transitUrl;
      }

      if (updateIframe && mapIframe) {
        // Quando o ponto de origem é o aeroporto ou campus, mantém o mapa focado em Guarulhos/campus ou origem
        const q = routeKey === "gru" ? DEST : route.embedQuery;
        mapIframe.src = `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed`;
      }
    }

    routeButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        selectRoute(btn.getAttribute("data-route"), true);
      });
    });

    window.refreshRouteCardI18n = function () {
      selectRoute(activeRoute, false);
    };

    selectRoute("gru", false);
  }

  // =========================================================
  // 6. MAPA INTERATIVO LEAFLET + OPENSTREETMAP (OPÇÃO 3)
  // Renderiza pontos reais ao redor do IFSP Campus Guarulhos
  // sem depender de chave de API, com suporte multilíngue.
  // =========================================================
  const leafletEl = document.getElementById("leaflet-campus-map");
  if (leafletEl) {
    const DEST_MAPS = "IFSP Campus Guarulhos, Av. Salgado Filho, 3501, Guarulhos - SP";
    const focusButtons = Array.from(document.querySelectorAll("[data-leaflet-focus]"));
    const OFFLINE_TEXT = {
      pt: "Não foi possível carregar o mapa OpenStreetMap/Leaflet agora. Use a aba Google Maps ao lado ou os botões diretos de rota abaixo.",
      en: "Could not load the OpenStreetMap/Leaflet map right now. Switch to the Google Maps tab above or use the direct transit buttons below.",
      es: "No se pudo cargar el mapa OpenStreetMap/Leaflet en este momento. Cambia a la pestaña de Google Maps o usa los botones directos abajo.",
      fr: "Impossible de charger la carte OpenStreetMap/Leaflet pour le moment. Passez à l'onglet Google Maps ou utilisez les boutons directs ci-dessous."
    };

    if (typeof window.L === "undefined") {
      const lang = (document.documentElement.lang || "pt-BR").slice(0, 2).toLowerCase();
      const notice = document.createElement("p");
      notice.style.padding = "1.25rem";
      notice.style.margin = "0";
      notice.textContent = OFFLINE_TEXT[lang] || OFFLINE_TEXT.pt;
      leafletEl.appendChild(notice);
    } else {
      const L = window.L;
      const map = L.map(leafletEl, { scrollWheelZoom: false }).setView([-23.4388197, -46.5374605], 15);

      // Usa OpenFreeMap via MapLibre GL (não bloqueia em file:// ou sem Referer) e mantém fallback raster
      let baseLoaded = false;
      if (typeof L.maplibreGL === "function" && typeof window.maplibregl !== "undefined") {
        try {
          L.maplibreGL({
            style: "https://tiles.openfreemap.org/styles/liberty",
            attribution:
              '&copy; <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
          }).addTo(map);
          baseLoaded = true;
        } catch (_) {
          baseLoaded = false;
        }
      }

      if (!baseLoaded) {
        const fallbackLayer = L.tileLayer("https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "&copy; OpenStreetMap France &copy; OpenStreetMap contributors"
        }).addTo(map);

        let switchedSecondary = false;
        fallbackLayer.on("tileerror", () => {
          if (switchedSecondary) return;
          switchedSecondary = true;
          fallbackLayer.setUrl("https://tile.openstreetmap.de/{z}/{x}/{y}.png");
        });
      }

      const POINTS = [
        {
          id: "ifsp",
          coords: [-23.4388197, -46.5374605],
          group: "campus",
          color: "#006633",
          radius: 10,
          href: "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(DEST_MAPS) + "&travelmode=transit",
          pt: {
            tag: "Campus IFSP",
            title: "IFSP Campus Guarulhos",
            desc: "Av. Salgado Filho, 3501 — Vila Rio de Janeiro. Entrada principal e acesso aos setores acadêmicos e CRI.",
            cta: "Traçar rota até aqui (GPS)"
          },
          en: {
            tag: "IFSP Campus",
            title: "IFSP Guarulhos Campus",
            desc: "Av. Salgado Filho, 3501 — Vila Rio de Janeiro. Main entrance for academic buildings and CRI.",
            cta: "Get transit directions here"
          },
          es: {
            tag: "Campus IFSP",
            title: "IFSP Campus Guarulhos",
            desc: "Av. Salgado Filho, 3501 — Vila Rio de Janeiro. Entrada principal y acceso académico / CRI.",
            cta: "Trazar ruta hasta aquí"
          },
          fr: {
            tag: "Campus IFSP",
            title: "IFSP Campus Guarulhos",
            desc: "Av. Salgado Filho, 3501 — Vila Rio de Janeiro. Entrée principale du campus et CRI.",
            cta: "Itinéraire vers le campus"
          }
        },
        {
          id: "bus",
          coords: [-23.4394, -46.5377],
          group: "campus",
          color: "#0077be",
          radius: 7,
          href: "https://www.google.com/maps/dir/?api=1&origin=-23.4394,-46.5377&destination=" + encodeURIComponent(DEST_MAPS) + "&travelmode=transit",
          pt: {
            tag: "Ponto de Ônibus",
            title: "Parada Av. Salgado Filho (entorno do campus)",
            desc: "Atendida por linhas municipais (como 210, 263, 274 e 356) ligando ao Centro, CECAP e terminais.",
            cta: "Ver linhas nesta parada"
          },
          en: {
            tag: "Bus Stop",
            title: "Av. Salgado Filho Stop (Campus vicinity)",
            desc: "Served by Guarulhos municipal bus lines (210, 263, 274, 356) toward Downtown and CECAP.",
            cta: "Check lines at this stop"
          },
          es: {
            tag: "Parada de Autobús",
            title: "Parada Av. Salgado Filho (entorno del campus)",
            desc: "Atendida por líneas municipales (210, 263, 274, 356) hacia el Centro y CECAP.",
            cta: "Ver líneas en esta parada"
          },
          fr: {
            tag: "Arrêt de Bus",
            title: "Arrêt Av. Salgado Filho (abords du campus)",
            desc: "Desservi par les bus municipaux (210, 263, 274, 356) vers le Centre-ville et CECAP.",
            cta: "Voir les lignes à cet arrêt"
          }
        },
        {
          id: "cecap",
          coords: [-23.4479, -46.4946],
          group: "stations",
          color: "#003366",
          radius: 8,
          href: "https://www.google.com/maps/dir/?api=1&origin=" + encodeURIComponent("Estação Guarulhos-CECAP CPTM, Guarulhos - SP") + "&destination=" + encodeURIComponent(DEST_MAPS) + "&travelmode=transit",
          pt: {
            tag: "Estação CPTM",
            title: "CPTM Guarulhos-CECAP (Linha 13-Jade)",
            desc: "Conexão ferroviária com Eng. Goulart e Aeroporto GRU; integração via ônibus municipais até a Vila Rio.",
            cta: "Rota CPTM CECAP -> IFSP"
          },
          en: {
            tag: "CPTM Station",
            title: "Guarulhos-CECAP Station (Line 13-Jade)",
            desc: "Commuter rail hub linking Eng. Goulart and GRU Airport; transfer by bus to Vila Rio.",
            cta: "Transit route CECAP -> IFSP"
          },
          es: {
            tag: "Estación CPTM",
            title: "CPTM Guarulhos-CECAP (Línea 13-Jade)",
            desc: "Conexión ferroviaria entre Eng. Goulart y el Aeropuerto GRU; trasbordo en autobús hacia el campus.",
            cta: "Ruta CECAP -> IFSP"
          },
          fr: {
            tag: "Gare CPTM",
            title: "Gare Guarulhos-CECAP (Ligne 13-Jade)",
            desc: "Desserte ferroviaire vers Eng. Goulart et Aéroport GRU ; correspondance en bus vers le campus.",
            cta: "Trajet CECAP -> IFSP"
          }
        },
        {
          id: "tucuruvi",
          coords: [-23.4801, -46.6032],
          group: "stations",
          color: "#003366",
          radius: 8,
          href: "https://www.google.com/maps/dir/?api=1&origin=" + encodeURIComponent("Estação Tucuruvi do Metrô, São Paulo - SP") + "&destination=" + encodeURIComponent(DEST_MAPS) + "&travelmode=transit",
          pt: {
            tag: "Metrô SP",
            title: "Estação Metrô Tucuruvi (Linha 1-Azul)",
            desc: "Principal ligação da Zona Norte com linhas intermunicipais EMTU (003, 110, 532) rumo a Guarulhos.",
            cta: "Rota Tucuruvi -> IFSP"
          },
          en: {
            tag: "SP Metro",
            title: "Tucuruvi Metro Station (Blue Line 1)",
            desc: "Key northern gateway with EMTU intercity buses (003, 110, 532) toward Guarulhos.",
            cta: "Transit route Tucuruvi -> IFSP"
          },
          es: {
            tag: "Metro SP",
            title: "Estación Metro Tucuruvi (Línea 1-Azul)",
            desc: "Acceso clave en Zona Norte con líneas intermunicipales EMTU (003, 110, 532) hacia Guarulhos.",
            cta: "Ruta Tucuruvi -> IFSP"
          },
          fr: {
            tag: "Métro SP",
            title: "Station Métro Tucuruvi (Ligne 1-Bleue)",
            desc: "Accès majeur au nord avec les bus EMTU (003, 110, 532) vers Guarulhos.",
            cta: "Trajet Tucuruvi -> IFSP"
          }
        },
        {
          id: "guarupass",
          coords: [-23.4730388, -46.5346366],
          group: "guarupass",
          color: "#b45309",
          radius: 8,
          href: "https://www.guarupass.com.br/",
          pt: {
            tag: "Cartão Escolar",
            title: "Posto Central Guarupass",
            desc: "Rua Silvestre Vasconcelos Calmon, 136 — Vila Pedro Moreira. Atendimento para Bilhete Único Escolar de Guarulhos.",
            cta: "Abrir portal Guarupass"
          },
          en: {
            tag: "Transit Card",
            title: "Guarupass Central Office",
            desc: "Rua Silvestre Vasconcelos Calmon, 136 — Vila Pedro Moreira. Student bus pass issuance.",
            cta: "Open Guarupass portal"
          },
          es: {
            tag: "Tarjeta Escolar",
            title: "Puesto Central Guarupass",
            desc: "Rua Silvestre Vasconcelos Calmon, 136. Emisión del Bilhete Único Escolar municipal.",
            cta: "Abrir portal Guarupass"
          },
          fr: {
            tag: "Carte Étudiant",
            title: "Guichet Central Guarupass",
            desc: "Rua Silvestre Vasconcelos Calmon, 136. Délivrance du pass bus étudiant.",
            cta: "Ouvrir le portail Guarupass"
          }
        },
        {
          id: "gru",
          coords: [-23.4378590, -46.4805562],
          group: "guarupass",
          color: "#b45309",
          radius: 8,
          href: "https://www.google.com/maps/dir/?api=1&origin=" + encodeURIComponent("Aeroporto Internacional de Guarulhos, Guarulhos - SP") + "&destination=" + encodeURIComponent(DEST_MAPS) + "&travelmode=transit",
          pt: {
            tag: "Chegada Internacional",
            title: "Aeroporto Internacional de Guarulhos (GRU)",
            desc: "Localizado no próprio município de Guarulhos. Integração por ônibus, CPTM Linha 13-Jade ou Guarucoop.",
            cta: "Rota Aeroporto GRU -> IFSP"
          },
          en: {
            tag: "Airport Arrival",
            title: "Guarulhos International Airport (GRU)",
            desc: "Located within Guarulhos municipality. Connect via municipal buses, CPTM Line 13-Jade, or Guarucoop.",
            cta: "Transit route GRU -> IFSP"
          },
          es: {
            tag: "Llegada Internacional",
            title: "Aeropuerto Internacional de Guarulhos (GRU)",
            desc: "Ubicado en Guarulhos. Conexión por autobús, tren CPTM Línea 13-Jade o Guarucoop.",
            cta: "Ruta GRU -> IFSP"
          },
          fr: {
            tag: "Arrivée Internationale",
            title: "Aéroport International de Guarulhos (GRU)",
            desc: "Situé à Guarulhos. Correspondances en bus, train CPTM Ligne 13-Jade ou Guarucoop.",
            cta: "Trajet GRU -> IFSP"
          }
        }
      ];

      function buildPopupNode(point, lang) {
        const copy = point[lang] || point.pt;
        const wrap = document.createElement("div");

        const tag = document.createElement("small");
        tag.style.display = "block";
        tag.style.fontWeight = "700";
        tag.style.color = point.color;
        tag.textContent = copy.tag;

        const title = document.createElement("strong");
        title.textContent = copy.title;

        const desc = document.createElement("p");
        desc.textContent = copy.desc;

        const link = document.createElement("a");
        link.href = point.href;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = copy.cta;

        wrap.appendChild(tag);
        wrap.appendChild(title);
        wrap.appendChild(desc);
        wrap.appendChild(link);
        return wrap;
      }

      const markerRecords = POINTS.map((point) => {
        const marker = L.circleMarker(point.coords, {
          radius: point.radius,
          color: "#ffffff",
          weight: 2,
          fillColor: point.color,
          fillOpacity: 0.94
        }).addTo(map);
        marker.bindPopup(buildPopupNode(point, (document.documentElement.lang || "pt-BR").slice(0, 2).toLowerCase()), {
          maxWidth: 250,
          autoPanPadding: [24, 24]
        });
        return { point, marker };
      });

      function focusLeafletGroup(groupName) {
        focusButtons.forEach((btn) => {
          btn.setAttribute("aria-pressed", String(btn.getAttribute("data-leaflet-focus") === groupName));
        });

        if (groupName === "campus") {
          const campusGroup = L.featureGroup(
            markerRecords.filter((r) => r.point.group === "campus").map((r) => r.marker)
          );
          map.fitBounds(campusGroup.getBounds(), { padding: [45, 45], maxZoom: 16 });
          return;
        }

        if (groupName === "stations" || groupName === "guarupass") {
          // Inclui o marcador do IFSP junto ao grupo selecionado para mostrar a referência até o campus
          const selectedMarkers = markerRecords
            .filter((r) => r.point.group === groupName || r.point.id === "ifsp")
            .map((r) => r.marker);
          const group = L.featureGroup(selectedMarkers);
          map.fitBounds(group.getBounds(), { padding: [40, 40], maxZoom: 14 });
          return;
        }

        const allGroup = L.featureGroup(markerRecords.map((r) => r.marker));
        map.fitBounds(allGroup.getBounds(), { padding: [36, 36], maxZoom: 14 });
      }

      focusButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          focusLeafletGroup(btn.getAttribute("data-leaflet-focus") || "all");
        });
      });

      window.invalidateLeafletMap = function () {
        map.invalidateSize();
      };

      window.refreshLeafletMapI18n = function () {
        const lang = (document.documentElement.lang || "pt-BR").slice(0, 2).toLowerCase();
        markerRecords.forEach(({ point, marker }) => {
          marker.setPopupContent(buildPopupNode(point, lang));
        });
      };

      // Enquadramento inicial mostrando toda a região entre campus, estações e GRU
      focusLeafletGroup("all");
    }
  }
})();
