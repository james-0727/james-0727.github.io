(() => {
  const projects = window.PROJECTS || [];

  const escapeHtml = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const thumbFor = (p) => p.image || `https://i.ytimg.com/vi/${p.video}/mqdefault.jpg`;

  const PLAY_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11-6.86a1 1 0 0 0 0-1.7l-11-6.86A1 1 0 0 0 8 5.14Z"/></svg>';

  const PLATFORM_LABEL = { pc: "PC", mobile: "Mobile", browser: "Browser", vr: "VR", web3: "Web3", prototype: "Prototype" };

  // Shipped titles
  const featuredGrid = document.getElementById("featuredGrid");
  featuredGrid.innerHTML = projects
    .filter((p) => p.featured)
    .map(
      (p) => `
      <a class="feature reveal${p.highlight ? " feature--highlight" : ""}" href="${escapeHtml(p.link)}" target="_blank" rel="noopener">
        <span class="badge">${escapeHtml(p.tags[0])}</span>
        <div class="feature__media">
          <img src="${escapeHtml(thumbFor(p))}" alt="${escapeHtml(p.title)}" loading="lazy" />
        </div>
        <div class="feature__body">
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.blurb)}</p>
          <span class="feature__link">${escapeHtml(p.linkLabel || "View project")}</span>
        </div>
      </a>`
    )
    .join("");

  // All projects grid
  const grid = document.getElementById("projectGrid");

  const cardHtml = (p, i) => {
    const thumb = escapeHtml(thumbFor(p));
    const mediaClass = p.portrait ? "card__media card__media--portrait" : "card__media";
    const mediaStyle = p.portrait ? ` style="background-image:url('${thumb}')"` : "";
    const clickable = p.video || p.link;
    const linkText = p.video ? "Watch video" : p.link ? p.linkLabel || "View project" : "";
    return `
      <article class="card${clickable ? " is-clickable" : ""}" data-index="${i}" style="animation-delay:${(i % 8) * 40}ms"
        ${clickable ? 'tabindex="0" role="button"' : ""} aria-label="${escapeHtml(p.title)}">
        <div class="${mediaClass}"${mediaStyle}>
          ${
            p.clip
              ? `<video src="${escapeHtml(p.clip)}" poster="${thumb}" muted loop playsinline preload="none" aria-label="${escapeHtml(p.title)} gameplay"></video>`
              : `<img src="${thumb}" alt="${escapeHtml(p.title)} gameplay" loading="lazy" />`
          }
          ${p.video ? `<div class="card__play"><span>${PLAY_ICON}</span></div>` : ""}
          <span class="badge">${PLATFORM_LABEL[p.category] || ""}</span>
        </div>
        <div class="card__body">
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.blurb)}</p>
          <ul class="tags">${p.tags.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
          ${linkText ? `<span class="card__link">${escapeHtml(linkText)} →</span>` : ""}
        </div>
      </article>`;
  };

  const render = (filter) => {
    grid.innerHTML = projects
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => filter === "all" || p.category === filter)
      .map(({ p, i }) => cardHtml(p, i))
      .join("");
    grid.querySelectorAll("video").forEach((v) => clipObserver.observe(v));
  };

  // Gameplay clips only download and play while on screen
  const clipObserver = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) target.play().catch(() => {});
        else target.pause();
      }),
    { rootMargin: "100px" }
  );

  // Filters with counts
  const filterButtons = document.querySelectorAll(".filter");
  filterButtons.forEach((btn) => {
    const f = btn.dataset.filter;
    const n = f === "all" ? projects.length : projects.filter((p) => p.category === f).length;
    if (n === 0) {
      btn.remove();
      return;
    }
    btn.insertAdjacentHTML("beforeend", `<span class="count">${n}</span>`);
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
      render(f);
    });
  });

  render("all");

  // Missing image: show a styled placeholder instead of a broken icon
  document.addEventListener(
    "error",
    (e) => {
      const img = e.target;
      if (img.tagName !== "IMG") return;
      const media = img.closest(".card__media, .feature__media");
      if (!media) return;
      media.classList.add("is-missing");
      media.style.backgroundImage = "";
      media.dataset.initials = (img.alt || "")
        .split(/\s+/)
        .filter((w) => /^[A-Za-z]/.test(w) && w !== "gameplay")
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join("");
      img.remove();
    },
    true
  );

  // Card click: open video or external link
  const modal = document.getElementById("videoModal");
  const modalVideo = document.getElementById("modalVideo");

  const openVideo = (id) => {
    modalVideo.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0"
      title="Project video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  const closeVideo = () => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    modalVideo.innerHTML = "";
    document.body.style.overflow = "";
  };

  const activateCard = (card) => {
    const p = projects[Number(card.dataset.index)];
    if (p.video) openVideo(p.video);
    else if (p.link) window.open(p.link, "_blank", "noopener");
  };

  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".card.is-clickable");
    if (card) activateCard(card);
  });

  grid.addEventListener("keydown", (e) => {
    const card = e.target.closest(".card.is-clickable");
    if (card && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      activateCard(card);
    }
  });

  modal.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) closeVideo();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("is-open")) closeVideo();
  });

  // Nav: background on scroll + mobile menu
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 20);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const toggle = document.getElementById("navToggle");
  const links = document.getElementById("navLinks");
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  links.addEventListener("click", (e) => {
    if (e.target.closest("a")) {
      links.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });

  // Reveal on scroll
  document.querySelectorAll(".section__head, .about__text, .skill-card, .contact__card").forEach((el) => el.classList.add("reveal"));
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      }),
    { threshold: 0.12 }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  document.getElementById("year").textContent = new Date().getFullYear();
})();
