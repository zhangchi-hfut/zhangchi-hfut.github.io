(() => {
  "use strict";

  const views = {
    all: () => true,
    lead: (publication) => publication.dataset.role !== "coauthor",
    journal: (publication) => publication.dataset.type === "journal",
    conference: (publication) => publication.dataset.type === "conference",
  };

  function normalize(text) {
    return text.replace(/\s+/g, " ").trim().toLowerCase();
  }

  function keepAuthorNamesTogether() {
    document.querySelectorAll(".pub__authors").forEach((line) => {
      const names = [];
      let current = document.createElement("span");

      function closeName() {
        if (current.childNodes.length) names.push(current);
        current = document.createElement("span");
      }

      Array.from(line.childNodes).forEach((node) => {
        if (node.nodeType !== Node.TEXT_NODE) {
          current.append(node);
          return;
        }
        node.textContent.split(/,\s*/).forEach((piece, index) => {
          if (index > 0) closeName();
          if (piece.trim()) current.append(piece);
        });
      });
      closeName();

      line.replaceChildren(
        ...names.flatMap((name, index) => {
          name.className = "nowrap";
          return index ? [", ", name] : [name];
        }),
      );
    });
  }

  function enhancePublications() {
    const section = document.getElementById("publications");
    if (!section) return;

    const publications = Array.from(section.querySelectorAll(".pub"));
    const years = Array.from(section.querySelectorAll(".year"));
    const viewButtons = Array.from(section.querySelectorAll("[data-view]"));
    const searchInput = document.getElementById("pub-search");
    const status = document.getElementById("pub-status");
    const emptyState = document.getElementById("pub-empty");
    const resetButton = document.getElementById("pub-reset");

    if (!publications.length || !viewButtons.length) return;

    const searchText = new Map(
      publications.map((publication) => [publication, normalize(publication.textContent)]),
    );
    let activeView = "all";
    let statusTimer = 0;

    viewButtons.forEach((button) => {
      const count = button.querySelector(".views__count");
      const matches = views[button.dataset.view];
      if (count && matches) count.textContent = String(publications.filter(matches).length);
    });

    function announce(visibleCount) {
      if (!status) return;
      window.clearTimeout(statusTimer);
      statusTimer = window.setTimeout(() => {
        status.textContent = `${visibleCount} of ${publications.length} publications shown.`;
      }, 400);
    }

    function updateResults({ silent = false } = {}) {
      const query = searchInput ? normalize(searchInput.value) : "";
      const matchesView = views[activeView];
      let visibleCount = 0;

      publications.forEach((publication) => {
        const visible = matchesView(publication) && (!query || searchText.get(publication).includes(query));
        publication.hidden = !visible;
        if (visible) visibleCount += 1;
      });

      years.forEach((year) => {
        year.hidden = !year.querySelector(".pub:not([hidden])");
      });

      viewButtons.forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.view === activeView));
      });

      if (emptyState) emptyState.hidden = visibleCount !== 0;
      if (!silent) announce(visibleCount);
    }

    viewButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const nextView = button.dataset.view;
        if (!views[nextView] || nextView === activeView) return;
        activeView = nextView;
        updateResults();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", updateResults);
      searchInput.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && searchInput.value) {
          event.preventDefault();
          searchInput.value = "";
          updateResults();
        }
      });
    }

    if (resetButton) {
      resetButton.addEventListener("click", () => {
        if (searchInput) searchInput.value = "";
        updateResults();
        if (searchInput) searchInput.focus({ preventScroll: true });
      });
    }

    updateResults({ silent: true });
  }

  function initialize() {
    keepAuthorNamesTogether();
    enhancePublications();
    document.documentElement.classList.add("is-enhanced");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
