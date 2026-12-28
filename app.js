/**
 * HazY-Codes // HazY.Ecosystem progressive enhancement controller.
 * - 3-mode theme switching (system | light | dark) + Dynamic Color bridge
 * - Native Popover API Appearance menu with fallback toggle
 * - Sticky desktop rail progressive scrollspy (scroll-target-group + IntersectionObserver fallback)
 * - Auto-reveal quick module jumps when target cards are hidden by filters/search
 * - Composed #modules category filter + instant '/' keyword search + 'Escape' clear
 * - Hardened one-click git clone copy controls (HTTPS Clipboard API + HTTP/mobile fallback + selection assist)
 * - Progressive GitHub REST API telemetry hydrator strictly scoped to the
 *   5 approved public HazY-Codes repositories with 15-minute sessionStorage TTL
 */
(function (global) {
  "use strict";

  var STORAGE_MODE_KEY = "hazy_theme_mode";
  var STORAGE_DYNAMIC_KEY = "hazy_dynamic_color";
  var CACHE_KEY = "hazy_gh_telemetry_v1";
  var CACHE_TTL_MS = 15 * 60 * 1000;
  var FETCH_TIMEOUT_MS = 8000;
  var COPY_RESET_MS = 2000;

  var MODES = ["system", "light", "dark"];
  var MODE_LABELS = {
    system: "Follow System",
    light: "Light",
    dark: "Dark"
  };

  var CATEGORY_LABELS = {
    "all": "All",
    "root-mount": "Root & Mount",
    "hooking-privilege": "Hooking & Privilege",
    "audio-dsp": "Audio DSP"
  };
  var VALID_CATEGORIES = Object.keys(CATEGORY_LABELS);

  var GITHUB_ORG = "HazY-Codes";
  var ALLOWED_REPOS = [
    "UmamiRoot",
    "Unimount",
    "Vector-SRX",
    "HazyFX",
    "RebootNya"
  ];
  var GITHUB_API_BASE = "https://api.github.com/repos/" + GITHUB_ORG + "/";

  var SYNC_LABELS = {
    live: "Live GitHub API",
    cache: "Cached GitHub Snapshot",
    static: "Static Verified Snapshot"
  };

  var root = document.documentElement;
  var themeMediaQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;

  var resetModuleFiltersFn = null;
  var copyTimers = typeof WeakMap === "function" ? new WeakMap() : null;

  /* --- Safe Web Storage Helpers --- */
  function safeGet(storage, key) {
    try {
      return storage ? storage.getItem(key) : null;
    } catch (err) {
      return null;
    }
  }

  function safeSet(storage, key, value) {
    try {
      if (storage) {
        storage.setItem(key, value);
      }
    } catch (err) {
      /* Ignore storage quota or privacy-mode errors. */
    }
  }

  function getLocalStorage() {
    try {
      return window.localStorage;
    } catch (err) {
      return null;
    }
  }

  function getSessionStorage() {
    try {
      return window.sessionStorage;
    } catch (err) {
      return null;
    }
  }

  function bindMediaChange(mq, handler) {
    if (!mq) {
      return;
    }
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", handler);
    } else if (typeof mq.addListener === "function") {
      mq.addListener(handler);
    }
  }

  /* --- Cross-Browser Hidden Attribute Helper (SVGElement Safe) --- */
  function setElementHidden(el, isHidden) {
    if (!el) {
      return;
    }
    if (isHidden) {
      el.setAttribute("hidden", "");
    } else {
      el.removeAttribute("hidden");
    }
  }

  /* --- Theme Mode & Dynamic Color State --- */
  function readMode() {
    var saved = safeGet(getLocalStorage(), STORAGE_MODE_KEY);
    return MODES.indexOf(saved) !== -1 ? saved : "system";
  }

  function readDynamicColor() {
    var saved = safeGet(getLocalStorage(), STORAGE_DYNAMIC_KEY);
    return saved === null ? true : saved === "true";
  }

  function resolveEffectiveTheme(mode) {
    if (mode === "light" || mode === "dark") {
      return mode;
    }
    return themeMediaQuery && themeMediaQuery.matches ? "dark" : "light";
  }

  function getNextMode(mode) {
    var idx = MODES.indexOf(mode);
    return MODES[(idx + 1) % MODES.length];
  }

  function formatThemeStatus(mode, effective) {
    if (mode === "system") {
      return "System (" + (effective === "dark" ? "Dark" : "Light") + ")";
    }
    return MODE_LABELS[mode];
  }

  function applyThemeState(mode, dynamicColor) {
    var effective = resolveEffectiveTheme(mode);
    var next = getNextMode(mode);

    root.setAttribute("data-theme", mode);
    root.setAttribute("data-effective-theme", effective);
    root.setAttribute("data-dynamic-color", dynamicColor ? "true" : "false");

    var themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", effective === "dark" ? "#1B1D24" : "#F6F8FC");
    }

    document.querySelectorAll("[data-theme-cycle]").forEach(function (btn) {
      btn.setAttribute("data-current-mode", mode);
      btn.setAttribute(
        "aria-label",
        "Theme: " + MODE_LABELS[mode] + ". Tap to switch to " + MODE_LABELS[next] + "."
      );
      btn.setAttribute("title", "Theme: " + MODE_LABELS[mode]);
      btn.querySelectorAll("[data-mode-icon]").forEach(function (icon) {
        setElementHidden(icon, icon.getAttribute("data-mode-icon") !== mode);
      });
    });

    document.querySelectorAll("[data-theme-option]").forEach(function (btn) {
      var opt = btn.getAttribute("data-theme-option");
      btn.setAttribute("aria-pressed", opt === mode ? "true" : "false");
    });

    document.querySelectorAll("[data-dynamic-color-toggle]").forEach(function (el) {
      el.setAttribute("aria-checked", dynamicColor ? "true" : "false");
    });

    document.querySelectorAll("[data-theme-status]").forEach(function (el) {
      el.textContent = formatThemeStatus(mode, effective);
    });
  }

  var currentMode = readMode();
  var currentDynamic = readDynamicColor();
  applyThemeState(currentMode, currentDynamic);

  var themeController = {
    getMode: function () {
      return currentMode;
    },
    getEffectiveTheme: function () {
      return resolveEffectiveTheme(currentMode);
    },
    isDynamicColorEnabled: function () {
      return currentDynamic;
    },
    setMode: function (mode) {
      if (MODES.indexOf(mode) === -1) {
        return;
      }
      currentMode = mode;
      safeSet(getLocalStorage(), STORAGE_MODE_KEY, mode);
      applyThemeState(currentMode, currentDynamic);
    },
    cycleMode: function () {
      var next = getNextMode(currentMode);
      this.setMode(next);
      return next;
    },
    setDynamicColor: function (enabled) {
      currentDynamic = Boolean(enabled);
      safeSet(getLocalStorage(), STORAGE_DYNAMIC_KEY, String(currentDynamic));
      applyThemeState(currentMode, currentDynamic);
    },
    bindControls: function () {
      var self = this;
      document.querySelectorAll("[data-theme-cycle]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          self.cycleMode();
        });
      });
      document.querySelectorAll("[data-theme-option]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var opt = btn.getAttribute("data-theme-option");
          if (opt) {
            self.setMode(opt);
          }
        });
      });
      document.querySelectorAll("[data-dynamic-color-toggle]").forEach(function (el) {
        el.addEventListener("click", function () {
          self.setDynamicColor(!currentDynamic);
        });
      });
      applyThemeState(currentMode, currentDynamic);
    }
  };

  bindMediaChange(themeMediaQuery, function () {
    if (currentMode === "system") {
      applyThemeState(currentMode, currentDynamic);
    }
  });

  /* --- Appearance Popover (Native API + Fallback) --- */
  function initAppearancePopover() {
    var trigger = document.getElementById("appearance-trigger");
    var popover = document.getElementById("appearance-popover");
    if (!trigger || !popover) {
      return;
    }

    var closeButtons = popover.querySelectorAll("[data-popover-close]");
    var supportsNative = typeof popover.showPopover === "function";

    if (supportsNative) {
      popover.addEventListener("toggle", function (event) {
        var isOpen = event.newState === "open";
        trigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
      closeButtons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (popover.matches(":popover-open")) {
            popover.hidePopover();
          }
        });
      });
      return;
    }

    function setFallbackOpen(open) {
      popover.classList.toggle("is-open", open);
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        var firstFocusable = popover.querySelector("button");
        if (firstFocusable) {
          firstFocusable.focus();
        }
      }
    }

    trigger.addEventListener("click", function (event) {
      event.preventDefault();
      setFallbackOpen(!popover.classList.contains("is-open"));
    });

    closeButtons.forEach(function (btn) {
      btn.addEventListener("click", function (event) {
        event.preventDefault();
        setFallbackOpen(false);
        trigger.focus();
      });
    });

    document.addEventListener("click", function (event) {
      if (!popover.classList.contains("is-open")) {
        return;
      }
      if (!popover.contains(event.target) && !trigger.contains(event.target)) {
        setFallbackOpen(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && popover.classList.contains("is-open")) {
        setFallbackOpen(false);
        trigger.focus();
      }
    });
  }

  /* --- Mobile Header Navigation Toggle --- */
  function initMobileNav() {
    var toggle = document.getElementById("nav-menu-toggle");
    var nav = document.getElementById("primary-nav");
    if (!toggle || !nav) {
      return;
    }

    var openIcon = toggle.querySelector(".menu-icon-open");
    var closeIcon = toggle.querySelector(".menu-icon-close");

    function setOpen(open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      setElementHidden(openIcon, open);
      setElementHidden(closeIcon, !open);
    }

    toggle.addEventListener("click", function () {
      setOpen(!nav.classList.contains("is-open"));
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setOpen(false);
      });
    });

    document.addEventListener("click", function (event) {
      if (!nav.classList.contains("is-open")) {
        return;
      }
      if (!nav.contains(event.target) && !toggle.contains(event.target)) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 780 && nav.classList.contains("is-open")) {
        setOpen(false);
      }
    });
  }

  /* --- Desktop Rail Progressive Scrollspy --- */
  function initScrollspy() {
    var links = Array.prototype.slice.call(
      document.querySelectorAll('.rail-scrollspy .rail-link[href^="#"]')
    );
    if (!links.length) {
      return;
    }

    var targets = [];
    links.forEach(function (link) {
      var hash = link.getAttribute("href");
      if (!hash || hash.length < 2) {
        return;
      }
      var section = document.getElementById(hash.slice(1));
      if (section) {
        targets.push({ id: section.id, link: link, section: section });
      }
    });
    if (!targets.length) {
      return;
    }

    var supportsNative =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("scroll-target-group: auto");

    function setActive(activeId) {
      targets.forEach(function (item) {
        var isActive = item.id === activeId;
        if (!supportsNative) {
          item.link.classList.toggle("target-current", isActive);
        }
        if (isActive) {
          item.link.setAttribute("aria-current", "true");
        } else {
          item.link.removeAttribute("aria-current");
        }
      });
    }

    function computeCurrentSectionId() {
      var threshold = 140;
      var activeId = targets[0].id;
      for (var i = 0; i < targets.length; i += 1) {
        var rect = targets[i].section.getBoundingClientRect();
        if (rect.top <= threshold) {
          activeId = targets[i].id;
        }
      }
      return activeId;
    }

    links.forEach(function (link) {
      link.addEventListener("click", function () {
        var hash = link.getAttribute("href");
        if (hash && hash.length > 1) {
          setActive(hash.slice(1));
        }
      });
    });

    if (supportsNative) {
      targets.forEach(function (item) {
        item.link.classList.remove("target-current");
      });
      setActive(computeCurrentSectionId());
      window.addEventListener("scrollend", function () {
        setActive(computeCurrentSectionId());
      });
      return;
    }

    if (typeof IntersectionObserver !== "function") {
      setActive(targets[0].id);
      return;
    }

    var visibleIds = {};
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            visibleIds[entry.target.id] = true;
          } else {
            delete visibleIds[entry.target.id];
          }
        });
        var nextActive = null;
        for (var i = 0; i < targets.length; i += 1) {
          if (visibleIds[targets[i].id]) {
            nextActive = targets[i].id;
            break;
          }
        }
        setActive(nextActive || computeCurrentSectionId());
      },
      {
        rootMargin: "-96px 0px -55% 0px",
        threshold: [0, 0.25, 0.5]
      }
    );

    targets.forEach(function (item) {
      observer.observe(item.section);
    });
    setActive(computeCurrentSectionId());
  }

  /* --- Desktop Rail Module Quick-Jump with Auto-Reveal --- */
  function initRailModuleJumps() {
    var jumpLinks = document.querySelectorAll('.rail-module-link[href^="#card-"]');
    jumpLinks.forEach(function (link) {
      link.addEventListener("click", function (event) {
        var hash = link.getAttribute("href");
        if (!hash || hash.length < 2) {
          return;
        }
        var target = document.getElementById(hash.slice(1));
        if (!target) {
          return;
        }
        if (target.hasAttribute("hidden") && typeof resetModuleFiltersFn === "function") {
          event.preventDefault();
          resetModuleFiltersFn();
          target.scrollIntoView({ behavior: "auto", block: "start" });
          try {
            window.history.replaceState(null, "", window.location.pathname + window.location.search + hash);
          } catch (err) {
            /* Ignore replaceState restrictions on non-HTTP origins. */
          }
        }
      });
    });
  }

  /* --- #modules Interactive Category Filter & Instant Keyword Search --- */
  function parseCategoryList(raw) {
    if (!raw) {
      return [];
    }
    return raw.trim().toLowerCase().split(/\s+/).filter(Boolean);
  }

  function normalizeCategory(raw) {
    if (!raw) {
      return "all";
    }
    var candidate = raw.trim().toLowerCase();
    return VALID_CATEGORIES.indexOf(candidate) !== -1 ? candidate : "all";
  }

  function readInitialCategory() {
    try {
      var params = new URLSearchParams(window.location.search);
      return normalizeCategory(params.get("category"));
    } catch (err) {
      return "all";
    }
  }

  function updateCategoryQueryParam(category) {
    if (!window.history || typeof window.history.replaceState !== "function") {
      return;
    }
    try {
      var url = new URL(window.location.href);
      if (category === "all") {
        url.searchParams.delete("category");
      } else {
        url.searchParams.set("category", category);
      }
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (err) {
      /* Ignore replaceState restrictions on non-HTTP origins. */
    }
  }

  function isEditableTarget(el) {
    if (!el || el.nodeType !== 1) {
      return false;
    }
    var tag = el.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
      return true;
    }
    return Boolean(el.isContentEditable);
  }

  function initModuleFilter() {
    var buttons = Array.prototype.slice.call(
      document.querySelectorAll("[data-filter-category]")
    );
    var cards = Array.prototype.slice.call(
      document.querySelectorAll(".module-card[data-categories]")
    );
    var searchInput = document.getElementById("module-search");
    var searchClear = document.getElementById("module-search-clear");
    var searchKbd = document.querySelector(".search-kbd");
    var countEl = document.querySelector("[data-filter-count]");
    var emptyEl = document.getElementById("empty-filter-state");
    var resetBtn = document.getElementById("reset-filters-btn");
    var total = cards.length;

    if (!buttons.length || !cards.length) {
      return;
    }

    var searchableMap = cards.map(function (card) {
      var parts = [
        card.getAttribute("data-repo") || "",
        card.getAttribute("data-categories") || ""
      ];
      var selectors = [
        ".card-category-badge",
        "[data-gh-version]",
        ".card-title",
        ".card-slug",
        ".card-desc",
        ".tag-chip"
      ];
      selectors.forEach(function (selector) {
        card.querySelectorAll(selector).forEach(function (el) {
          if (el.textContent) {
            parts.push(el.textContent);
          }
        });
      });
      return {
        card: card,
        categories: parseCategoryList(card.getAttribute("data-categories")),
        haystack: parts.join(" ").toLowerCase()
      };
    });

    var activeCategory = readInitialCategory();

    function syncSearchChrome() {
      var hasQuery = Boolean(searchInput && searchInput.value.length > 0);
      setElementHidden(searchClear, !hasQuery);
      setElementHidden(searchKbd, hasQuery);
    }

    function applyFilter(rawCategory, syncUrl) {
      activeCategory = normalizeCategory(rawCategory);
      var rawQuery = searchInput ? searchInput.value.trim() : "";
      var query = rawQuery.toLowerCase();
      var visible = 0;

      buttons.forEach(function (btn) {
        var btnCat = normalizeCategory(btn.getAttribute("data-filter-category"));
        btn.setAttribute("aria-pressed", btnCat === activeCategory ? "true" : "false");
      });

      searchableMap.forEach(function (entry) {
        var catMatch =
          activeCategory === "all" || entry.categories.indexOf(activeCategory) !== -1;
        var textMatch = query.length === 0 || entry.haystack.indexOf(query) !== -1;
        var matches = catMatch && textMatch;
        setElementHidden(entry.card, !matches);
        if (matches) {
          visible += 1;
        }
      });

      if (countEl) {
        var message = "Showing " + visible + " of " + total + " public modules";
        if (activeCategory !== "all") {
          message += " in " + CATEGORY_LABELS[activeCategory];
        }
        if (rawQuery.length > 0) {
          message += ' matching "' + rawQuery + '"';
        }
        countEl.textContent = message;
      }

      setElementHidden(emptyEl, visible !== 0);

      syncSearchChrome();

      if (syncUrl) {
        updateCategoryQueryParam(activeCategory);
      }
    }

    resetModuleFiltersFn = function () {
      if (searchInput) {
        searchInput.value = "";
      }
      applyFilter("all", true);
    };

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyFilter(btn.getAttribute("data-filter-category"), true);
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        applyFilter(activeCategory, false);
      });
      searchInput.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
          if (searchInput.value.length > 0) {
            event.preventDefault();
            searchInput.value = "";
            applyFilter(activeCategory, false);
          } else {
            searchInput.blur();
          }
        }
      });
    }

    if (searchClear && searchInput) {
      searchClear.addEventListener("click", function () {
        searchInput.value = "";
        applyFilter(activeCategory, false);
        searchInput.focus();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        resetModuleFiltersFn();
      });
    }

    document.addEventListener("keydown", function (event) {
      if (!searchInput) {
        return;
      }
      if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
    });

    applyFilter(activeCategory, false);
  }

  /* --- Hardened One-Click git clone Copy Buttons --- */
  function fallbackCopyText(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "0";
    area.style.top = "0";
    area.style.width = "1px";
    area.style.height = "1px";
    area.style.padding = "0";
    area.style.border = "0";
    area.style.fontSize = "16px";
    area.style.opacity = "0";
    area.style.pointerEvents = "none";
    document.body.appendChild(area);
    var ok = false;
    try {
      try {
        area.focus({ preventScroll: true });
      } catch (focusErr) {
        area.focus();
      }
      area.select();
      area.setSelectionRange(0, text.length);
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    } finally {
      document.body.removeChild(area);
    }
    return ok;
  }

  function selectCloneElement(codeEl) {
    if (!codeEl || typeof window.getSelection !== "function") {
      return;
    }
    try {
      var range = document.createRange();
      range.selectNodeContents(codeEl);
      var selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
    } catch (err) {
      /* Ignore selection errors in restricted environments. */
    }
  }

  function copyTextToClipboard(text) {
    if (
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function" &&
      window.isSecureContext !== false
    ) {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return fallbackCopyText(text);
        }
      );
    }
    return Promise.resolve(fallbackCopyText(text));
  }

  function announceClipboard(message) {
    var live = document.getElementById("clipboard-status");
    if (!live) {
      return;
    }
    live.textContent = "";
    window.setTimeout(function () {
      live.textContent = message;
    }, 10);
  }

  function initCloneCopyButtons() {
    var buttons = document.querySelectorAll(".btn-copy-clone[data-copy-clone]");
    buttons.forEach(function (btn) {
      var copyIcon = btn.querySelector(".copy-icon");
      var copiedIcon = btn.querySelector(".copied-icon");
      setElementHidden(copyIcon, false);
      setElementHidden(copiedIcon, true);

      btn.addEventListener("click", function () {
        var command = btn.getAttribute("data-copy-clone") || "";
        var repoLabel = btn.getAttribute("data-repo-label") || "repository";
        var labelEl = btn.querySelector("[data-copy-label]");
        if (!command) {
          return;
        }
        copyTextToClipboard(command).then(function (copied) {
          if (!copied) {
            var cloneBar = btn.closest(".clone-bar");
            selectCloneElement(cloneBar ? cloneBar.querySelector(".clone-cmd") : null);
            announceClipboard("Select and copy git clone command for " + repoLabel);
            return;
          }
          btn.setAttribute("data-copied", "true");
          setElementHidden(copyIcon, true);
          setElementHidden(copiedIcon, false);
          if (labelEl) {
            labelEl.textContent = "Copied!";
          }
          announceClipboard("Copied git clone command for " + repoLabel);

          if (copyTimers) {
            var prevTimer = copyTimers.get(btn);
            if (prevTimer) {
              window.clearTimeout(prevTimer);
            }
          }
          var timerId = window.setTimeout(function () {
            btn.setAttribute("data-copied", "false");
            setElementHidden(copyIcon, false);
            setElementHidden(copiedIcon, true);
            if (labelEl) {
              labelEl.textContent = "Copy";
            }
          }, COPY_RESET_MS);
          if (copyTimers) {
            copyTimers.set(btn, timerId);
          }
        });
      });
    });
  }

  /* --- Progressive Live GitHub Metadata Hydrator --- */
  function formatIsoDate(value) {
    if (typeof value !== "string") {
      return null;
    }
    var match = /^(\d{4}-\d{2}-\d{2})/.exec(value);
    return match ? match[1] : null;
  }

  function selectReleaseTag(releases) {
    if (!Array.isArray(releases) || releases.length === 0) {
      return null;
    }
    var published = releases.filter(function (item) {
      return (
        item &&
        item.draft !== true &&
        typeof item.tag_name === "string" &&
        item.tag_name.trim().length > 0
      );
    });
    if (published.length === 0) {
      return null;
    }
    var latest = published[0];
    var stable = null;
    for (var i = 0; i < published.length; i += 1) {
      if (published[i].prerelease !== true) {
        stable = published[i];
        break;
      }
    }
    if (stable && latest.tag_name !== stable.tag_name) {
      var combined = stable.tag_name.trim() + " \u00b7 " + latest.tag_name.trim();
      return combined.length <= 32 ? combined : stable.tag_name.trim();
    }
    if (stable) {
      return stable.tag_name.trim();
    }
    return latest.tag_name.trim() + " (pre)";
  }

  function readTelemetryCache() {
    var raw = safeGet(getSessionStorage(), CACHE_KEY);
    if (!raw) {
      return null;
    }
    try {
      var parsed = JSON.parse(raw);
      if (
        !parsed ||
        typeof parsed.fetchedAt !== "number" ||
        typeof parsed.repos !== "object" ||
        parsed.repos === null
      ) {
        return null;
      }
      if (Date.now() - parsed.fetchedAt > CACHE_TTL_MS) {
        return null;
      }
      return parsed;
    } catch (err) {
      return null;
    }
  }

  function writeTelemetryCache(reposMap) {
    var payload = {
      fetchedAt: Date.now(),
      repos: reposMap
    };
    safeSet(getSessionStorage(), CACHE_KEY, JSON.stringify(payload));
  }

  function updateSyncStatus(state) {
    var safeState = SYNC_LABELS[state] ? state : "static";
    document.querySelectorAll("[data-sync-status]").forEach(function (el) {
      el.textContent = SYNC_LABELS[safeState];
    });
    document.querySelectorAll("[data-sync-chip]").forEach(function (el) {
      el.setAttribute("data-sync-state", safeState);
      el.querySelectorAll("[data-sync-icon]").forEach(function (icon) {
        setElementHidden(icon, icon.getAttribute("data-sync-icon") !== safeState);
      });
    });
  }

  function hydrateCard(repoName, record, sourceLabel) {
    if (!record || ALLOWED_REPOS.indexOf(repoName) === -1) {
      return;
    }
    var card = document.querySelector('.module-card[data-repo="' + repoName + '"]');
    if (!card) {
      return;
    }

    var versionEl = card.querySelector("[data-gh-version]");
    if (versionEl && typeof record.releaseTag === "string" && record.releaseTag.length > 0) {
      versionEl.textContent = record.releaseTag;
    }

    var railVerEl = document.querySelector('[data-rail-version="' + repoName + '"]');
    if (railVerEl && typeof record.releaseTag === "string" && record.releaseTag.length > 0) {
      railVerEl.textContent = record.releaseTag.split(" \u00b7 ")[0];
    }

    var starsEl = card.querySelector("[data-gh-stars]");
    var starsLabelEl = card.querySelector("[data-gh-stars-label]");
    if (
      starsEl &&
      typeof record.stars === "number" &&
      Number.isFinite(record.stars) &&
      record.stars >= 0
    ) {
      var starCount = Math.floor(record.stars);
      starsEl.textContent = String(starCount);
      if (starsLabelEl) {
        starsLabelEl.textContent = starCount === 1 ? "star" : "stars";
      }
    }

    var updatedEl = card.querySelector("[data-gh-updated]");
    var cleanDate = formatIsoDate(record.pushedDate);
    if (updatedEl && cleanDate) {
      updatedEl.textContent = cleanDate;
      updatedEl.setAttribute("datetime", cleanDate);
    }

    card.setAttribute("data-telemetry-source", sourceLabel);
  }

  function fetchJsonWithTimeout(url) {
    var controller =
      typeof AbortController === "function" ? new AbortController() : null;
    var timerId = null;

    if (controller) {
      timerId = window.setTimeout(function () {
        controller.abort();
      }, FETCH_TIMEOUT_MS);
    }

    var options = {
      headers: {
        Accept: "application/vnd.github+json"
      }
    };
    if (controller) {
      options.signal = controller.signal;
    }

    return fetch(url, options)
      .then(function (response) {
        if (!response.ok) {
          var err = new Error("HTTP " + response.status);
          err.status = response.status;
          throw err;
        }
        return response.json();
      })
      .finally(function () {
        if (timerId !== null) {
          window.clearTimeout(timerId);
        }
      });
  }

  function fetchRepoTelemetry(repoName) {
    if (ALLOWED_REPOS.indexOf(repoName) === -1) {
      return Promise.resolve(null);
    }
    var repoUrl = GITHUB_API_BASE + encodeURIComponent(repoName);
    var releasesUrl = repoUrl + "/releases?per_page=15";

    return Promise.allSettled([
      fetchJsonWithTimeout(repoUrl),
      fetchJsonWithTimeout(releasesUrl)
    ]).then(function (results) {
      var repoRes = results[0];
      var relRes = results[1];
      var hasRepo = repoRes.status === "fulfilled" && repoRes.value;
      var hasRel = relRes.status === "fulfilled" && Array.isArray(relRes.value);

      if (!hasRepo && !hasRel) {
        return null;
      }

      var record = {
        stars: hasRepo && typeof repoRes.value.stargazers_count === "number"
          ? repoRes.value.stargazers_count
          : null,
        pushedDate: hasRepo ? formatIsoDate(repoRes.value.pushed_at) : null,
        releaseTag: hasRel ? selectReleaseTag(relRes.value) : null
      };

      if (record.stars === null && record.pushedDate === null && record.releaseTag === null) {
        return null;
      }
      return record;
    });
  }

  function hydrateGitHubTelemetry() {
    var cached = readTelemetryCache();
    if (cached) {
      var hydratedFromCache = 0;
      ALLOWED_REPOS.forEach(function (repoName) {
        if (cached.repos[repoName]) {
          hydrateCard(repoName, cached.repos[repoName], "cache");
          hydratedFromCache += 1;
        }
      });
      if (hydratedFromCache > 0) {
        updateSyncStatus("cache");
        return;
      }
    }

    if (typeof window.fetch !== "function") {
      updateSyncStatus("static");
      return;
    }

    Promise.allSettled(
      ALLOWED_REPOS.map(function (repoName) {
        return fetchRepoTelemetry(repoName).then(function (record) {
          return { repo: repoName, record: record };
        });
      })
    )
      .then(function (results) {
        var collected = {};
        var count = 0;
        results.forEach(function (item) {
          if (item.status === "fulfilled" && item.value && item.value.record) {
            collected[item.value.repo] = item.value.record;
            hydrateCard(item.value.repo, item.value.record, "live");
            count += 1;
          }
        });
        if (count > 0) {
          writeTelemetryCache(collected);
          updateSyncStatus("live");
        } else {
          updateSyncStatus("static");
        }
      })
      .catch(function () {
        updateSyncStatus("static");
      });
  }

  function init() {
    themeController.bindControls();
    initAppearancePopover();
    initMobileNav();
    initScrollspy();
    initRailModuleJumps();
    initModuleFilter();
    initCloneCopyButtons();
    hydrateGitHubTelemetry();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  global.HazyThemeController = themeController;
})(window);
