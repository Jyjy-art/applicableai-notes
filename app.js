(() => {
  const root = document.documentElement;
  const body = document.body;
  const storageKeys = {
    theme: "notes-theme",
    progress: "notes-progress",
    bookmarks: "notes-bookmarks",
  };

  const safeStorage = {
    get(key, fallback = null) {
      try {
        return localStorage.getItem(key) ?? fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch {}
    },
    getJSON(key, fallback) {
      try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
      } catch {
        return fallback;
      }
    },
  };

  const themeButton = document.querySelector(".theme-toggle");
  themeButton?.addEventListener("click", () => {
    const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
    if (nextTheme === "dark") {
      root.dataset.theme = "dark";
    } else {
      delete root.dataset.theme;
    }
    safeStorage.set(storageKeys.theme, nextTheme);
    themeButton.setAttribute("aria-label", nextTheme === "dark" ? "切换浅色模式" : "切换深色模式");
  });

  const menuButton = document.querySelector(".menu-toggle");
  const sidebar = document.querySelector(".sidebar");
  const navBackdrop = document.querySelector("[data-nav-backdrop]");

  function setNavigation(open) {
    sidebar?.classList.toggle("is-open", open);
    navBackdrop?.classList.toggle("is-open", open);
    body.classList.toggle("nav-open", open);
    menuButton?.setAttribute("aria-expanded", String(open));
    menuButton?.setAttribute("aria-label", open ? "关闭导航" : "打开导航");
  }

  menuButton?.addEventListener("click", () => {
    setNavigation(!sidebar?.classList.contains("is-open"));
  });

  navBackdrop?.addEventListener("click", () => setNavigation(false));

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => setNavigation(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setNavigation(false);
    }
  });

  const searchInput = document.querySelector("[data-search-input]");
  const searchStatus = document.querySelector("[data-search-status]");
  const emptyState = document.querySelector("[data-empty-state]");
  const knowledgeContent = document.querySelector("[data-knowledge-content]");
  const filterButtons = [...document.querySelectorAll("[data-filter]")];
  const searchCards = [...document.querySelectorAll(".search-card")];
  const contentSections = [...document.querySelectorAll(".knowledge-content > section")];
  let activeFilter = "all";

  function normalize(value) {
    return value
      .toLocaleLowerCase("zh-CN")
      .replace(/\s+/g, " ")
      .trim();
  }

  function updateSearch() {
    const query = normalize(searchInput?.value || "");
    let visibleCount = 0;

    searchCards.forEach((card) => {
      const cardText = normalize(card.textContent || "");
      const topicMatch = activeFilter === "all" || card.dataset.topic === activeFilter;
      const queryMatch = !query || cardText.includes(query);
      const visible = topicMatch && queryMatch;
      card.classList.toggle("is-filtered-out", !visible);
      if (visible) visibleCount += 1;
    });

    contentSections.forEach((section) => {
      const relatedCards = [...section.querySelectorAll(".search-card")];
      if (!relatedCards.length) return;
      const hasVisibleCard = relatedCards.some((card) => !card.classList.contains("is-filtered-out"));
      section.classList.toggle("is-filtered-out", !hasVisibleCard);
    });

    const isSearching = Boolean(query) || activeFilter !== "all";
    knowledgeContent?.classList.toggle("is-filtered-out", visibleCount === 0);
    emptyState?.toggleAttribute("hidden", visibleCount !== 0);

    if (searchStatus) {
      if (!isSearching) {
        searchStatus.textContent = "按主题筛选，或直接搜索关键词。";
      } else {
        searchStatus.textContent = `找到 ${visibleCount} 条相关笔记`;
      }
    }
  }

  searchInput?.addEventListener("input", updateSearch);

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter || "all";
      filterButtons.forEach((item) => item.classList.toggle("is-active", item === button));
      updateSearch();
    });
  });

  document.querySelectorAll("[data-focus-search]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelector(".search-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
      window.setTimeout(() => searchInput?.focus(), 450);
    });
  });

  document.querySelector("[data-clear-search]")?.addEventListener("click", () => {
    if (searchInput) searchInput.value = "";
    activeFilter = "all";
    filterButtons.forEach((button) => button.classList.toggle("is-active", button.dataset.filter === "all"));
    updateSearch();
    searchInput?.focus();
  });

  document.addEventListener("keydown", (event) => {
    const isShortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
    if (!isShortcut) return;
    event.preventDefault();
    document.querySelector(".search-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => searchInput?.focus(), 350);
  });

  const toast = document.querySelector("[data-toast]");
  let toastTimer;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 1900);
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }

  document.querySelectorAll("[data-copy-target]").forEach((button) => {
    button.addEventListener("click", async () => {
      const target = document.getElementById(button.dataset.copyTarget);
      if (!target) return;
      try {
        await copyText(target.innerText.trim());
        showToast("已复制到剪贴板");
      } catch {
        showToast("复制失败，请手动选择文本");
      }
    });
  });

  const progressState = safeStorage.getJSON(storageKeys.progress, {});
  const allChecks = [...document.querySelectorAll("[data-check]")];
  const checklistChecks = [...document.querySelectorAll("#checklist [data-check]")];
  const progressNumber = document.querySelector("[data-progress-number]");
  const progressBar = document.querySelector("[data-progress-bar]");
  const checklistCount = document.querySelector("[data-checklist-count]");

  function updateProgress() {
    const totalChecked = allChecks.filter((input) => input.checked).length;
    const checklistChecked = checklistChecks.filter((input) => input.checked).length;
    const progress = allChecks.length ? Math.round((totalChecked / allChecks.length) * 100) : 0;

    if (progressNumber) progressNumber.textContent = `${progress}%`;
    if (progressBar) progressBar.style.width = `${progress}%`;
    if (checklistCount) checklistCount.textContent = String(checklistChecked);
  }

  allChecks.forEach((input) => {
    if (progressState[input.dataset.check]) input.checked = true;
    input.addEventListener("change", () => {
      progressState[input.dataset.check] = input.checked;
      safeStorage.set(storageKeys.progress, JSON.stringify(progressState));
      updateProgress();
    });
  });

  document.querySelector("[data-reset-progress]")?.addEventListener("click", () => {
    allChecks.forEach((input) => {
      input.checked = false;
      delete progressState[input.dataset.check];
    });
    safeStorage.set(storageKeys.progress, JSON.stringify(progressState));
    updateProgress();
    showToast("学习进度已重置");
  });

  const bookmarks = new Set(safeStorage.getJSON(storageKeys.bookmarks, []));
  document.querySelectorAll("[data-bookmark]").forEach((button) => {
    const isBookmarked = bookmarks.has(button.dataset.bookmark);
    button.setAttribute("aria-pressed", String(isBookmarked));
    button.setAttribute("aria-label", `${isBookmarked ? "取消收藏" : "收藏"}：Codex 是什么`);

    button.addEventListener("click", () => {
      const key = button.dataset.bookmark;
      if (bookmarks.has(key)) {
        bookmarks.delete(key);
      } else {
        bookmarks.add(key);
      }
      const active = bookmarks.has(key);
      button.setAttribute("aria-pressed", String(active));
      button.setAttribute("aria-label", `${active ? "取消收藏" : "收藏"}：Codex 是什么`);
      safeStorage.set(storageKeys.bookmarks, JSON.stringify([...bookmarks]));
      showToast(active ? "已收藏这条笔记" : "已取消收藏");
    });
  });

  const navLinks = [...document.querySelectorAll(".nav-link")];
  const observedSections = [...document.querySelectorAll("[data-observe]")];

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.08 },
    );

    document.querySelectorAll(".lesson-card, .prompt-card, .workflow-card, .related-card, .glossary-item, .timeline-item").forEach((element) => {
      element.classList.add("reveal-ready");
      revealObserver.observe(element);
    });

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (!visible.length) return;
        const id = visible[0].target.id;
        navLinks.forEach((link) => link.classList.toggle("is-active", link.dataset.section === id));
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: [0, 0.1, 0.25] },
    );

    observedSections.forEach((section) => sectionObserver.observe(section));
  }

  const repoLink = document.querySelector("[data-repo-link]");
  if (repoLink && location.hostname.endsWith(".github.io")) {
    const owner = location.hostname.split(".")[0];
    const pathParts = location.pathname.split("/").filter(Boolean);
    if (pathParts.length && owner) {
      repoLink.href = `https://github.com/${owner}/${pathParts[0]}`;
    }
  }

  if (root.dataset.theme === "dark") {
    themeButton?.setAttribute("aria-label", "切换浅色模式");
  }

  updateProgress();
  updateSearch();
})();
