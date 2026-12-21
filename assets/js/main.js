/* Portfolio Sarah Böning: Hell/Dunkel, mobiles Menü, sanftes Einblenden.
   Kein Tracking, keine externen Anfragen. */
(function () {
  "use strict";

  var root = document.documentElement;
  var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  /* ---------- Hell / Dunkel ---------- */
  var themeToggle = document.querySelector(".theme-toggle");

  function isDark() {
    if (root.dataset.theme) return root.dataset.theme === "dark";
    return darkQuery.matches;
  }

  function syncThemeButton() {
    if (themeToggle) themeToggle.setAttribute("aria-pressed", String(isDark()));
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = isDark() ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (e) { /* egal */ }
      syncThemeButton();
    });
    darkQuery.addEventListener("change", syncThemeButton);
    syncThemeButton();
  }

  /* Gespeicherte Wahl erneut anwenden: Beim Zurück/Vor-Blättern holt der
     Browser die Seite oft unverändert aus dem Zwischenspeicher (bfcache),
     dann läuft theme-init.js nicht noch einmal und die Seite zeigt den alten
     Modus. Ebenso, wenn in einem anderen Tab umgeschaltet wurde. */
  function applySavedTheme() {
    var saved = null;
    try { saved = localStorage.getItem("theme"); } catch (e) { /* egal */ }
    if (saved === "light" || saved === "dark") root.dataset.theme = saved;
    else delete root.dataset.theme;
    syncThemeButton();
  }
  window.addEventListener("pageshow", function (e) { if (e.persisted) applySavedTheme(); });
  window.addEventListener("storage", function (e) { if (e.key === "theme" || e.key === null) applySavedTheme(); });

  /* ---------- Mobiles Menü ---------- */
  var menuToggle = document.querySelector(".menu-toggle");
  var mobileNav = document.getElementById("mobile-nav");

  function setMenu(open) {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? menuToggle.dataset.labelClose : menuToggle.dataset.labelOpen);
    mobileNav.classList.toggle("is-open", open);
    mobileNav.toggleAttribute("inert", !open);
    document.body.style.overflow = open ? "hidden" : "";
    if (open) {
      var first = mobileNav.querySelector("a");
      if (first) first.focus({ preventScroll: true });
    }
  }

  if (menuToggle && mobileNav) {
    mobileNav.setAttribute("inert", "");
    menuToggle.addEventListener("click", function () {
      setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
    });
    mobileNav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        menuToggle.focus();
      }
    });
    window.matchMedia("(min-width: 1081px)").addEventListener("change", function (e) {
      if (e.matches) setMenu(false);
    });
  }

  /* ---------- Prototyp-Video: spielt stumm, solange es sichtbar ist ----------
     Nicht bei „Bewegung reduzieren“; Steuerung bleibt immer sichtbar. */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var autoVideos = document.querySelectorAll("video[data-autoplay]");
  if (autoVideos.length && "IntersectionObserver" in window && !reduceMotion.matches) {
    var videoObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var video = entry.target;
        if (entry.isIntersecting) {
          if (!video.dataset.userPaused) video.play().catch(function () { /* Autoplay blockiert: egal */ });
        } else if (!video.paused) {
          video.dataset.autoPaused = "1";
          video.pause();
        }
      });
    }, { threshold: 0.5 });
    autoVideos.forEach(function (video) {
      video.addEventListener("pause", function () {
        if (video.dataset.autoPaused) { delete video.dataset.autoPaused; return; }
        video.dataset.userPaused = "1";
      });
      video.addEventListener("play", function () { delete video.dataset.userPaused; });
      videoObserver.observe(video);
    });
  }

  /* ---------- Sprungnavigation in den Case Studies ----------
     Bleibt per CSS unter dem Header stehen. Hier nur: Höhen für scroll-padding messen,
     den aktuellen Abschnitt mit aria-current markieren und seinen Chip in der Zeile sichtbar halten. */
  var toc = document.querySelector(".case-toc");
  if (toc) {
    var header = document.querySelector(".site-header");
    var tocList = toc.querySelector("ul");
    var tocLinks = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
    var linkById = {};
    tocLinks.forEach(function (a) { linkById[a.getAttribute("href").slice(1)] = a; });
    // Alle Abschnitte in Reihenfolge; Abschnitte ohne eigenen Chip zählen zum vorherigen
    var sections = Array.prototype.slice.call(document.querySelectorAll("main section[aria-labelledby]"))
      .filter(function (sec) { return !sec.classList.contains("case-top"); });
    var currentLink = null;
    var headerH = 0;
    var tocH = 0;

    var measure = function () {
      headerH = header ? header.offsetHeight : 0;
      tocH = toc.offsetHeight;
      root.style.setProperty("--header-h", headerH + "px");
      root.style.setProperty("--toc-h", tocH + "px");
    };

    var setCurrent = function (link) {
      if (link === currentLink) return;
      if (currentLink) currentLink.removeAttribute("aria-current");
      currentLink = link;
      if (!link) return;
      link.setAttribute("aria-current", "true");
      // Nur die Chip-Zeile seitlich verschieben, nie die Seite
      var li = link.parentElement;
      var left = li.offsetLeft - tocList.offsetLeft;
      var pad = parseFloat(getComputedStyle(tocList).paddingLeft) || 0;
      if (left - pad < tocList.scrollLeft || left + li.offsetWidth > tocList.scrollLeft + tocList.clientWidth - pad) {
        tocList.scrollTo({ left: Math.max(0, left - pad - 24), behavior: reduceMotion.matches ? "auto" : "smooth" });
      }
    };

    var update = function () {
      var line = headerH + tocH + window.innerHeight * 0.25;
      var found = null;
      sections.forEach(function (sec) {
        if (sec.getBoundingClientRect().top <= line) {
          var id = sec.getAttribute("aria-labelledby");
          if (linkById[id]) found = linkById[id];
        }
      });
      setCurrent(found);
      toc.classList.toggle("is-stuck", toc.getBoundingClientRect().top <= headerH + 1 && window.scrollY > 0);
    };

    // Ausblendung an den Rändern, solange die Chip-Zeile seitlich weitergeht
    var updateEdges = function () {
      var max = tocList.scrollWidth - tocList.clientWidth;
      tocList.classList.toggle("more-start", max > 1 && tocList.scrollLeft > 1);
      tocList.classList.toggle("more-end", max > 1 && tocList.scrollLeft < max - 1);
    };
    tocList.addEventListener("scroll", updateEdges, { passive: true });

    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; update(); });
    };

    measure();
    update();
    updateEdges();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () { measure(); updateEdges(); onScroll(); });
    // Nach dem Laden der Schriften ändern sich Breiten und Höhen
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); updateEdges(); update(); });
  }

  /* ---------- Easter Egg: Konami-Code (↑ ↑ ↓ ↓ ← → ← → B A) lässt die Pixel-Hunde laufen ---------- */
  var konami = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  var konamiPos = 0;
  document.addEventListener("keydown", function (e) {
    var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    konamiPos = key === konami[konamiPos] ? konamiPos + 1 : (key === konami[0] ? 1 : 0);
    if (konamiPos < konami.length) return;
    konamiPos = 0;
    if (document.querySelector(".dog-run")) return;
    ["dog-run", "dog-run dog-run--b"].forEach(function (cls) {
      var dog = document.createElement("div");
      dog.className = cls;
      dog.setAttribute("aria-hidden", "true");
      document.body.appendChild(dog);
      setTimeout(function () { dog.remove(); }, 7000);
    });
  });

  /* ---------- Bild-Overlay (Lightbox) für Links mit data-lightbox ----------
     Natives <dialog>: Esc, Fokusfalle und Fokus-Rückgabe kommen vom Browser.
     Schließt auch per Klick neben das Bild. Ohne JS öffnet der Link einfach die Bilddatei. */
  var lightboxLinks = document.querySelectorAll("a[data-lightbox]");
  if (lightboxLinks.length && typeof HTMLDialogElement === "function") {
    var en = (root.lang || "").indexOf("en") === 0;
    var box = document.createElement("dialog");
    box.className = "lightbox";
    box.setAttribute("aria-label", en ? "Enlarged image" : "Vergrößertes Bild");
    box.innerHTML =
      '<button type="button" class="btn btn--soft lightbox__close" autofocus>' +
        '<svg class="icon icon--20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>' +
        (en ? "Close" : "Schließen") +
      "</button>" +
      '<div class="lightbox__scroll"><img class="lightbox__img" alt=""></div>';
    document.body.appendChild(box);
    var boxImg = box.querySelector(".lightbox__img");
    var opener = null;

    var openLightbox = function (link) {
      var source = link.closest("figure") && link.closest("figure").querySelector("img");
      boxImg.src = link.getAttribute("href");
      boxImg.alt = source ? source.alt : "";
      opener = link;
      box.showModal();
      box.querySelector(".lightbox__scroll").scrollLeft = 0;
    };

    box.querySelector(".lightbox__close").addEventListener("click", function () { box.close(); });
    // Klick auf den Rand (den Dialog selbst, nicht Bild oder Button) schließt
    box.addEventListener("click", function (event) {
      if (event.target === box || event.target.classList.contains("lightbox__scroll")) box.close();
    });
    box.addEventListener("close", function () {
      if (opener && document.activeElement !== opener) opener.focus({ preventScroll: true });
    });

    lightboxLinks.forEach(function (link) {
      link.addEventListener("click", function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1) return; // neuer Tab bleibt möglich
        event.preventDefault();
        openLightbox(link);
      });
      // Das Bild selbst ist zusätzlich klickbar (nur Maus/Touch; per Tastatur ist der Link der Weg)
      var figure = link.closest("figure");
      var img = figure && figure.querySelector("img");
      if (img) {
        img.classList.add("is-zoomable");
        img.addEventListener("click", function () { openLightbox(link); });
      }
    });
  }

  /* ---------- Sichtbarkeit merken: startet die Sprite-Animationen, sobald ein Abschnitt im Bild ist ---------- */
  var revealItems = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    revealItems.forEach(function (el) { el.classList.add("is-visible"); });
    return;
  }
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
  revealItems.forEach(function (el) { observer.observe(el); });
})();
