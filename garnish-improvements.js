/* The Garnish — menu functionality and accessibility improvements */
(() => {
  "use strict";

  function init() {
    const search = document.getElementById("q");
    const nav = document.getElementById("nav");
    const main = document.querySelector("main");
    const categories = [...document.querySelectorAll(".cat")];
    const empty = document.getElementById("empty");

    if (!search || !nav || !main || !categories.length) return;

    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    // Styles override both the original design and optional redesign.
    const style = document.createElement("style");
    style.textContent = `
      :root {
        --menu-nav-offset: 76px;
      }

      html {
        scroll-padding-top: var(--menu-nav-offset);
      }

      .cat {
        scroll-margin-top: 0;
        min-width: 0;
      }

      .skip-link {
        position: fixed;
        top: 10px;
        left: 10px;
        z-index: 100;
        padding: 12px 18px;
        background: #101b50;
        color: #fff;
        border-radius: 6px;
        transform: translateY(-160%);
        text-decoration: none;
      }

      .skip-link:focus {
        transform: translateY(0);
      }

      a:focus-visible,
      button:focus-visible,
      input:focus-visible {
        outline: 3px solid #315fa8 !important;
        outline-offset: 4px;
      }

      .search input {
        padding-right: 88px;
      }

      .search input::placeholder {
        color: #626c80;
        opacity: 1;
      }

      .search {
        position: relative;
      }

      .clear-search {
        position: absolute;
        right: 10px;
        top: 50%;
        transform: translateY(-50%);
        border: 1px solid var(--line, #c9d3ea);
        border-radius: 6px;
        padding: 7px 10px;
        min-height: 36px;
        background: var(--paper, #fff);
        color: var(--ink, #101b50);
        font: inherit;
        font-size: 12px;
        cursor: pointer;
      }

      .clear-search[hidden] {
        display: none;
      }

      .search-status {
        margin: 0 0 18px;
        color: #545f75;
        font-size: 13px;
        grid-column: 1 / -1;
      }

      .item {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: baseline;
        gap: 4px 12px;
      }

      .nm {
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .dots {
        display: none;
      }

      .pr {
        white-space: nowrap;
      }

      .pr:not(.mrp)::before {
        content: none;
      }

      .desc {
        grid-column: 1 / -1;
        padding-right: 0;
      }

      .cat h3 {
        color: #765b36;
      }

      .cat ul[hidden],
      .cat h3[hidden],
      .cat[hidden],
      .item[hidden],
      .empty[hidden] {
        display: none !important;
      }

      .empty:not([hidden]) {
        display: block;
      }

      @media (max-width: 600px) {
        .hero::before {
          max-width: calc(100% - 28px);
          white-space: normal;
          text-align: center;
          font-size: 9px;
          letter-spacing: .15em;
        }

        nav a {
          min-height: 44px;
          display: inline-flex;
          align-items: center;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        html {
          scroll-behavior: auto !important;
        }

        *, *::before, *::after {
          transition-duration: 0s !important;
        }
      }
    `;
    document.head.appendChild(style);

    // Keyboard shortcut to bypass category navigation.
    main.id = "menu-content";
    main.tabIndex = -1;

    const skip = document.createElement("a");
    skip.href = "#menu-content";
    skip.className = "skip-link";
    skip.textContent = "Skip to menu";
    document.body.prepend(skip);

    skip.addEventListener("click", () => {
      main.focus({ preventScroll: true });
    });

    nav.setAttribute("aria-label", "Menu categories");

    // Search controls.
    search.autocomplete = "off";
    search.spellcheck = false;
    search.placeholder = "Search dishes or categories";

    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "clear-search";
    clear.textContent = "Clear";
    clear.setAttribute("aria-label", "Clear menu search");
    clear.hidden = true;
    search.parentElement.appendChild(clear);

    const status = document.createElement("p");
    status.id = "search-status";
    status.className = "search-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.setAttribute("aria-atomic", "true");
    search.parentElement.after(status);
    search.setAttribute("aria-describedby", status.id);

    if (empty) {
      empty.style.removeProperty("display");
      empty.hidden = true;
    }

    // Make currency part of the content.
    // Assumes the supplied prices are in Indian rupees.
    document.querySelectorAll(".pr:not(.mrp)").forEach(price => {
      const text = price.textContent.trim();
      if (/^\\d/.test(text)) return;
      if (/^\d+(?:\.\d+)?$/.test(text)) {
        price.textContent = `₹${text}`;
      }
    });

    // Resolve the duplicate price using the Breakfast listing.
    // Confirm the final price with the restaurant before publishing.
    document.querySelectorAll(".item").forEach(item => {
      const name = item.querySelector(".nm");
      const price = item.querySelector(".pr");

      if (
        name?.textContent.trim() === "Chinese Bread Roll" &&
        price
      ) {
        price.textContent = "₹155";
      }
    });

    // Add a clear price-currency note.
    const taxNote = [...document.querySelectorAll(".note p")].find(
      paragraph => /exclusive of applicable GST/i.test(
        paragraph.textContent
      )
    );

    if (taxNote) {
      taxNote.textContent =
        "All prices are in Indian rupees (INR), exclusive of applicable GST.";
    }

    const normalize = value =>
      value
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();

    // Cache searchable data once rather than reading the DOM on every input.
    // Prices are intentionally excluded from text search.
    const data = categories.map(category => {
      const title = category.querySelector("h2")?.textContent || "";

      const groups = [...category.querySelectorAll("ul.items")].map(list => {
        const previous = list.previousElementSibling;
        const heading = previous?.matches("h3") ? previous : null;
        const subgroup = heading?.textContent || "";

        const items = [...list.querySelectorAll(".item")].map(item => {
          const name = item.querySelector(".nm")?.textContent || "";
          const description = item.querySelector(".desc")?.textContent || "";

          return {
            element: item,
            text: normalize(`${title} ${subgroup} ${name} ${description}`)
          };
        });

        return { list, heading, items };
      });

      return { category, groups };
    });

    let announcementTimer;
    let activeId = "";

    function applySearch(announce = true) {
      const terms = normalize(search.value).split(/\s+/).filter(Boolean);
      let matches = 0;

      data.forEach(({ category, groups }) => {
        let categoryMatches = 0;

        groups.forEach(({ list, heading, items }) => {
          let groupMatches = 0;

          items.forEach(({ element, text }) => {
            const visible = terms.every(term => text.includes(term));
            element.hidden = !visible;

            if (visible) groupMatches++;
          });

          list.hidden = groupMatches === 0;
          if (heading) heading.hidden = groupMatches === 0;
          categoryMatches += groupMatches;
        });

        category.hidden = categoryMatches === 0;
        matches += categoryMatches;
      });

      clear.hidden = search.value.length === 0;

      if (empty) {
        empty.hidden = matches !== 0;
      }

      clearTimeout(announcementTimer);

      const message = terms.length
        ? matches
          ? `${matches} matching menu ${matches === 1 ? "item" : "items"} found.`
          : "No matching menu items found."
        : "";

      if (announce) {
        announcementTimer = setTimeout(() => {
          status.textContent = message;
        }, 200);
      } else {
        status.textContent = message;
      }

      updateActiveCategory();
    }

    search.addEventListener("input", () => applySearch());

    clear.addEventListener("click", () => {
      search.value = "";
      applySearch();
      search.focus();
    });

    // Deterministic category selection, including side-by-side desktop cards.
    function setActiveCategory(id) {
      if (id === activeId) return;
      activeId = id;

      links.forEach(link => {
        const active = link.hash === `#${id}`;
        link.classList.toggle("on", active);

        if (active) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });

      const selected = links.find(link => link.hash === `#${id}`);
      if (!selected) return;

      const navRect = nav.getBoundingClientRect();
      const linkRect = selected.getBoundingClientRect();

      if (
        linkRect.left < navRect.left + 12 ||
        linkRect.right > navRect.right - 12
      ) {
        const delta =
          linkRect.left - navRect.left -
          (nav.clientWidth - linkRect.width) / 2;

        // Scroll only the navigation, not its ancestors.
        nav.scrollTo({
          left: nav.scrollLeft + delta,
          behavior: reducedMotion.matches ? "auto" : "smooth"
        });
      }
    }

    function updateActiveCategory() {
      const threshold = nav.getBoundingClientRect().bottom + 16;

      const visible = categories
        .filter(category => !category.hidden)
        .map((category, index) => ({
          category,
          index,
          rect: category.getBoundingClientRect()
        }))
        .filter(entry =>
          entry.rect.bottom > threshold &&
          entry.rect.top < window.innerHeight
        );

      if (!visible.length) {
        setActiveCategory("");
        return;
      }

      const crossing = visible.filter(
        entry => entry.rect.top <= threshold
      );

      const candidates = crossing.length ? crossing : visible;

      candidates.sort((a, b) => {
        const difference = crossing.length
          ? b.rect.top - a.rect.top
          : a.rect.top - b.rect.top;

        return difference || a.index - b.index;
      });

      setActiveCategory(candidates[0].category.id);
    }

    let framePending = false;

    function scheduleUpdate() {
      if (framePending) return;
      framePending = true;

      requestAnimationFrame(() => {
        framePending = false;
        updateActiveCategory();
      });
    }

    function updateNavOffset() {
      document.documentElement.style.setProperty(
        "--menu-nav-offset",
        `${Math.ceil(nav.getBoundingClientRect().height) + 16}px`
      );
      scheduleUpdate();
    }

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", updateNavOffset);

    if ("ResizeObserver" in window) {
      new ResizeObserver(updateNavOffset).observe(nav);
    }

    // Restore all categories before navigating to a search-hidden section.
    links.forEach(link => {
      link.addEventListener("click", event => {
        const target = document.getElementById(link.hash.slice(1));
        if (!target) return;

        event.preventDefault();

        if (search.value) {
          search.value = "";
          applySearch(false);
          status.textContent = "Search cleared. All menu items are shown.";
        }

        setActiveCategory(target.id);
        history.pushState(null, "", link.hash);

        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.scrollIntoView({
          block: "start",
          behavior: reducedMotion.matches ? "auto" : "smooth"
        });
      });
    });

    // Footer logo can load lazily; retain eager loading for the hero logo.
    const footerLogo = document.querySelector("footer img");
    if (footerLogo) {
      footerLogo.loading = "lazy";
      footerLogo.decoding = "async";
    }

    applySearch(false);
    updateNavOffset();

    window.addEventListener("load", updateNavOffset, { once: true });
    document.fonts?.ready.then(updateNavOffset);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
