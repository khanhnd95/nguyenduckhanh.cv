/* nguyenduckhanh.cv — main script
   Nội dung được đọc từ /content/*.json (chỉnh qua CMS tại /admin). */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------------- i18n ---------------- */
  const UI = {
    vi: {
      "nav.about": "Giới thiệu", "nav.experience": "Kinh nghiệm", "nav.work": "Dự án", "nav.contact": "Liên hệ",
      "cta.work": "Xem dự án", "cta.cv": "Tải CV",
      "about.title": "Giới thiệu", "about.strengths": "// Thế mạnh",
      "skills.title": "Kỹ năng & Công cụ",
      "exp.title": "Kinh nghiệm làm việc",
      "work.title": "Dự án tiêu biểu", "work.design": "Thiết kế", "work.video": "Video", "work.profile": "Hồ sơ năng lực",
      "work.images": "ảnh", "work.view": "Xem",
      "work.noVideo": "Video đang được cập nhật — quay lại sau nhé!",
      "work.noAlbum": "Album đang được cập nhật.",
      "work.noProfile": "Hồ sơ đang được cập nhật.",
      "contact.title": "Liên hệ", "contact.big1": "Cùng nhau tạo nên", "contact.big2": "điều đáng nhớ.",
      "contact.email": "Email", "contact.phone": "Điện thoại", "contact.zalo": "Zalo", "contact.facebook": "Facebook",
      "contact.copied": "Đã sao chép email ✓",
      "footer.top": "Lên đầu trang ↑",
    },
    en: {
      "nav.about": "About", "nav.experience": "Experience", "nav.work": "Work", "nav.contact": "Contact",
      "cta.work": "View work", "cta.cv": "Download CV",
      "about.title": "About", "about.strengths": "// Strengths",
      "skills.title": "Skills & Tools",
      "exp.title": "Experience",
      "work.title": "Selected work", "work.design": "Design", "work.video": "Video", "work.profile": "Company profiles",
      "work.images": "images", "work.view": "View",
      "work.noVideo": "Videos are on the way — check back soon!",
      "work.noAlbum": "Albums coming soon.",
      "work.noProfile": "Profiles coming soon.",
      "contact.title": "Contact", "contact.big1": "Let's create", "contact.big2": "something memorable.",
      "contact.email": "Email", "contact.phone": "Phone", "contact.zalo": "Zalo", "contact.facebook": "Facebook",
      "contact.copied": "Email copied ✓",
      "footer.top": "Back to top ↑",
    },
  };

  const params = new URLSearchParams(location.search);
  let lang = params.get("lang") || localStorage.getItem("lang") || "vi";
  if (!UI[lang]) lang = "vi";
  const t = (k) => UI[lang][k] ?? k;
  // Lấy trường theo ngôn ngữ: obj.title_vi / obj.title_en (hoặc obj.vi / obj.en)
  const L = (obj, base) => {
    if (!obj) return "";
    if (base == null) return obj[lang] || obj.vi || obj.en || "";
    return obj[`${base}_${lang}`] || obj[`${base}_vi`] || obj[`${base}_en`] || obj[base] || "";
  };

  /* ---------------- Data ---------------- */
  const FILES = ["site", "skills", "experience", "albums", "videos", "profiles"];
  const data = {};

  async function loadData() {
    await Promise.all(FILES.map(async (f) => {
      try {
        const r = await fetch(`/content/${f}.json`, { cache: "no-cache" });
        data[f] = r.ok ? await r.json() : {};
      } catch { data[f] = {}; }
    }));
  }

  /* ---------------- Render ---------------- */
  function renderAll() {
    const s = data.site || {};
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$("[data-bind]").forEach((el) => { el.textContent = L(s, el.dataset.bind); });

    const desc = L(s, "seo_description");
    if (desc) $('meta[name="description"]').setAttribute("content", desc);
    if (s.avatar) $("#avatar").src = s.avatar;
    if (s.name) $("#avatar").alt = s.name;

    const cv = $("#cvLink");
    if (s.cv_file) { cv.href = s.cv_file; cv.hidden = false; } else cv.hidden = true;

    // Stats
    $("#stats").innerHTML = (s.stats || []).map((st) => `
      <div class="stat" data-reveal>
        <span class="stat__value" data-count="${esc(st.value)}">${esc(st.value)}</span>
        <span class="stat__label">${esc(L(st, "label"))}</span>
      </div>`).join("");

    // Marquee (nhân đôi để chạy vô tận)
    const mq = (s.marquee || []).map((m) => `<span class="marquee__item">${esc(m)}</span>`).join("");
    $("#marquee").innerHTML = mq + mq;

    // About
    renderFillText($("#aboutText"), L(s, "about"));
    $("#strengths").innerHTML = (s.strengths || []).map((x, i) =>
      `<li data-reveal style="--d:${i * 0.08}s" data-n="0${i + 1}">${esc(L(x))}</li>`).join("");

    // Skills
    const sk = data.skills || {};
    $("#tools").innerHTML = (sk.tools || []).map((x, i) => `
      <div class="tool card-glow" data-reveal style="--d:${i * 0.05}s">
        <span class="tool__icon" style="--c:${esc(x.color || "#e3c48f")}">${esc(x.code || (x.name || "").slice(0, 2))}</span>
        <span class="tool__name">${esc(x.name)}</span>
      </div>`).join("");
    $("#services").innerHTML = (sk.services || []).map((x, i) =>
      `<li data-reveal style="--d:${i * 0.05}s">${esc(L(x))}</li>`).join("");

    // Experience
    const tl = $("#timeline");
    $$(".tl-item", tl).forEach((n) => n.remove());
    (data.experience?.items || []).forEach((x, i) => {
      const el = document.createElement("article");
      el.className = "tl-item card-glow" + (i === 0 && /nay|present/i.test(x.period + (x.period_en || "")) ? " is-current" : "");
      el.setAttribute("data-reveal", "");
      el.innerHTML = `
        <span class="tl-item__dot" aria-hidden="true"></span>
        <div class="tl-item__period">${esc(lang === "en" ? (x.period_en || x.period) : x.period)}</div>
        <div>
          <h3 class="tl-item__company">${esc(L(x, "company"))}</h3>
          ${L(x, "role") ? `<span class="tl-item__role">${esc(L(x, "role"))}</span>` : ""}
          ${L(x, "details") ? `<p class="tl-item__details">${esc(L(x, "details"))}</p>` : ""}
        </div>`;
      tl.appendChild(el);
    });

    renderAlbums();
    renderVideos();
    renderProfiles();
    renderContact();
    observeReveal();
    moveTabsPill();
  }

  function renderFillText(el, text) {
    // *từ khoá* sẽ được tô màu vàng
    const parts = String(text || "").split(/(\*[^*]+\*)/g);
    let html = "";
    parts.forEach((p) => {
      const hl = /^\*.*\*$/.test(p);
      const words = (hl ? p.slice(1, -1) : p).split(/(\s+)/);
      words.forEach((w) => {
        if (!w) return;
        html += /^\s+$/.test(w) ? w : `<span class="w${hl ? " hl" : ""}">${esc(w)}</span>`;
      });
    });
    el.innerHTML = html;
    updateFill();
  }

  const albumImages = (a) => (Array.isArray(a.images) ? a.images : a.images ? [a.images] : [])
    .map((x) => (typeof x === "string" ? x : x?.image || x?.src)).filter(Boolean);

  function renderAlbums() {
    const list = (data.albums?.items || []).map((a) => ({ ...a, _imgs: albumImages(a) })).filter((a) => a._imgs.length);
    const box = $("#albums");
    if (!list.length) { box.innerHTML = `<p class="empty">${t("work.noAlbum")}</p>`; return; }
    box.innerHTML = list.map((a, i) => `
      <button class="album card-glow" data-reveal style="--d:${(i % 3) * 0.08}s" data-album="${i}" type="button">
        <div class="album__media">
          <img src="${esc(a.cover || a._imgs[0])}" alt="${esc(L(a, "title"))}" loading="lazy">
          <span class="album__stack">▦ ${a._imgs.length} ${t("work.images")}</span>
        </div>
        <div class="album__body">
          <div>
            <h3 class="album__title">${esc(L(a, "title"))}</h3>
            ${L(a, "subtitle") ? `<p class="album__sub">${esc(L(a, "subtitle"))}</p>` : ""}
          </div>
          <span class="album__arrow" aria-hidden="true">→</span>
        </div>
      </button>`).join("");
    $$(".album", box).forEach((b) => b.addEventListener("click", () => {
      const a = list[+b.dataset.album];
      openLightbox(L(a, "title"), a._imgs, 0);
    }));
  }

  function parseVideo(url) {
    url = String(url || "").trim();
    if (!url) return null;
    let m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
    if (m) return { embed: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0&modestbranding=1`, thumb: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` };
    m = url.match(/drive\.google\.com\/file\/d\/([^/?#]+)/);
    if (m) return { embed: `https://drive.google.com/file/d/${m[1]}/preview`, thumb: `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1000` };
    m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (m) return { embed: `https://player.vimeo.com/video/${m[1]}?autoplay=1`, thumb: "" };
    return { embed: url, thumb: "" };
  }

  function renderVideos() {
    const list = (data.videos?.items || []).map((v) => ({ ...v, _v: parseVideo(v.url) })).filter((v) => v._v);
    const box = $("#videos");
    if (!list.length) { box.innerHTML = `<p class="empty">${t("work.noVideo")}</p>`; return; }
    box.innerHTML = list.map((v, i) => `
      <button class="video card-glow" data-reveal style="--d:${(i % 3) * 0.08}s" data-video="${i}" type="button">
        <div class="video__thumb">
          ${(v.thumb || v._v.thumb) ? `<img src="${esc(v.thumb || v._v.thumb)}" alt="" loading="lazy">` : ""}
          <span class="video__play"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg></span>
        </div>
        <div class="video__body">
          <h3 class="video__title">${esc(L(v, "title"))}</h3>
          <span class="video__idx">${String(i + 1).padStart(2, "0")}</span>
        </div>
      </button>`).join("");
    $$(".video", box).forEach((b) => b.addEventListener("click", () => openVideo(list[+b.dataset.video]._v.embed)));
  }

  function renderProfiles() {
    const list = (data.profiles?.items || []).filter((p) => p.link || p.cover);
    const box = $("#profiles");
    if (!list.length) { box.innerHTML = `<p class="empty">${t("work.noProfile")}</p>`; return; }
    box.innerHTML = list.map((p, i) => `
      <a class="profile card-glow" data-reveal style="--d:${(i % 3) * 0.08}s" href="${esc(p.link || p.cover)}" target="_blank" rel="noopener">
        <div class="profile__cover">
          ${p.cover ? `<img src="${esc(p.cover)}" alt="${esc(L(p, "title"))}" loading="lazy">` : `
            <span class="mono">${esc(L(p, "tag") || "PROFILE")}</span>
            <h4>${esc(L(p, "title"))}</h4>`}
        </div>
        <div class="profile__body"><span>${esc(L(p, "title"))}</span><span class="album__arrow" aria-hidden="true">↗</span></div>
      </a>`).join("");
  }

  const ICONS = {
    email: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    zalo: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z"/><path d="M9 10h5l-5 4h5"/></svg>',
    facebook: '<svg viewBox="0 0 24 24"><path d="M15 3h-2a4 4 0 0 0-4 4v3H7v4h2v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h2z"/></svg>',
  };

  function renderContact() {
    const s = data.site || {};
    const items = [];
    if (s.email) items.push({ k: "email", v: s.email, copy: s.email });
    if (s.phone) items.push({ k: "phone", v: s.phone, href: `tel:${s.phone.replace(/[^\d+]/g, "")}` });
    if (s.zalo) items.push({ k: "zalo", v: s.zalo, href: /^https?:/.test(s.zalo) ? s.zalo : `https://zalo.me/${s.zalo.replace(/\D/g, "")}` });
    if (s.facebook) items.push({ k: "facebook", v: s.facebook.replace(/^https?:\/\/(www\.)?/, ""), href: s.facebook });
    $("#contactGrid").innerHTML = items.map((it, i) => {
      const tag = it.copy ? "button" : "a";
      const attrs = it.copy ? `type="button" data-copy="${esc(it.copy)}"` : `href="${esc(it.href)}" target="_blank" rel="noopener"`;
      return `<${tag} class="ccard card-glow" data-reveal style="--d:${i * 0.07}s" ${attrs}>
        <span class="ccard__top"><span class="ccard__icon">${ICONS[it.k]}</span><span class="ccard__go">${it.copy ? "⧉" : "↗"}</span></span>
        <span><span class="ccard__label">${t("contact." + it.k)}</span><span class="ccard__value">${esc(it.v)}</span></span>
      </${tag}>`;
    }).join("");
    $$("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); toast(t("contact.copied")); }
      catch { location.href = `mailto:${b.dataset.copy}`; }
    }));
  }

  /* ---------------- Language ---------------- */
  function setLang(l) {
    lang = l;
    localStorage.setItem("lang", l);
    $(".lang").dataset.active = l;
    $$(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === l)));
    renderAll();
    startRoles(true);
  }

  /* ---------------- Role scramble ---------------- */
  let roleTimer, roleIdx = 0;
  function scrambleTo(el, text) {
    if (reduced) { el.textContent = text; return; }
    const chars = "!<>-_\\/[]{}=+*^?#ABCDEFXYZ01";
    const from = el.textContent;
    const len = Math.max(from.length, text.length);
    const q = [];
    for (let i = 0; i < len; i++) {
      const start = Math.floor(Math.random() * 14), end = start + Math.floor(Math.random() * 14) + 6;
      q.push({ from: from[i] || "", to: text[i] || "", start, end });
    }
    let frame = 0;
    cancelAnimationFrame(el._raf);
    const tick = () => {
      let out = "", done = 0;
      q.forEach((c) => {
        if (frame >= c.end) { done++; out += c.to; }
        else if (frame >= c.start) out += `<span style="color:var(--gold);opacity:.7">${esc(chars[Math.floor(Math.random() * chars.length)])}</span>`;
        else out += esc(c.from);
      });
      el.innerHTML = out;
      if (done < q.length) { frame++; el._raf = requestAnimationFrame(tick); }
    };
    tick();
  }
  function startRoles(reset) {
    const roles = (data.site?.roles || []).map((r) => L(r)).filter(Boolean);
    const el = $("#roleText");
    clearInterval(roleTimer);
    if (!roles.length) return;
    if (reset) roleIdx = 0;
    el.textContent = roles[roleIdx % roles.length];
    $(".badge--a strong").textContent = roles[0];
    if (roles.length < 2) return;
    roleTimer = setInterval(() => { roleIdx++; scrambleTo(el, roles[roleIdx % roles.length]); }, 2800);
  }

  /* ---------------- Reveal on scroll ---------------- */
  let io;
  function observeReveal() {
    if (!("IntersectionObserver" in window) || reduced) { $$("[data-reveal]").forEach((e) => e.classList.add("in")); return; }
    io ||= new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    $$("[data-reveal]:not(.in)").forEach((e) => io.observe(e));
  }

  /* ---------------- Scroll effects ---------------- */
  function updateFill() {
    const el = $("#aboutText");
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
    const words = el.querySelectorAll(".w");
    const n = reduced ? words.length : Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle("on", i < n));
  }
  function onScroll() {
    const h = document.documentElement;
    const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    $(".progress").style.setProperty("--p", p.toFixed(4));
    $(".nav").classList.toggle("is-scrolled", h.scrollTop > 30);
    updateFill();
    const tl = $("#timeline");
    if (tl) {
      const r = tl.getBoundingClientRect();
      const tp = Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height));
      tl.style.setProperty("--tp", tp.toFixed(4));
    }
    // active nav link
    let cur = "";
    $$("main section[id]").forEach((sec) => { if (sec.getBoundingClientRect().top < innerHeight * 0.4) cur = sec.id; });
    $$(".nav__links a").forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + cur));
  }

  /* ---------------- Tabs ---------------- */
  function moveTabsPill() {
    const active = $(".tab.is-active"), pill = $(".tabs__pill");
    if (!active || !pill) return;
    pill.style.width = active.offsetWidth + "px";
    pill.style.transform = `translateX(${active.offsetLeft}px)`;
  }
  function initTabs() {
    $$(".tab").forEach((tab) => tab.addEventListener("click", () => {
      $$(".tab").forEach((x) => { x.classList.toggle("is-active", x === tab); x.setAttribute("aria-selected", String(x === tab)); });
      $$(".panel").forEach((p) => p.classList.toggle("is-active", p.dataset.panel === tab.dataset.tab));
      moveTabsPill();
      observeReveal();
    }));
    addEventListener("resize", moveTabsPill);
  }

  /* ---------------- Lightbox ---------------- */
  const lb = { el: null, imgs: [], i: 0 };
  function openLightbox(title, imgs, i) {
    lb.imgs = imgs; lb.i = i;
    $("#lbTitle").textContent = title;
    $("#lbThumbs").innerHTML = imgs.map((src, k) => `<button type="button" data-k="${k}" aria-label="${k + 1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join("");
    $$("#lbThumbs button").forEach((b) => b.addEventListener("click", () => showLb(+b.dataset.k)));
    lb.el.classList.add("is-open"); lb.el.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    showLb(i);
    $(".lb__close", lb.el).focus();
  }
  function showLb(i) {
    const n = lb.imgs.length;
    lb.i = (i + n) % n;
    const img = $("#lbImg");
    img.classList.add("is-loading");
    const src = lb.imgs[lb.i];
    const pre = new Image();
    pre.onload = pre.onerror = () => { img.src = src; img.classList.remove("is-loading"); };
    pre.src = src;
    $("#lbCount").textContent = `${String(lb.i + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`;
    $$("#lbThumbs button").forEach((b, k) => b.classList.toggle("is-active", k === lb.i));
    $$("#lbThumbs button")[lb.i]?.scrollIntoView({ block: "nearest", inline: "center", behavior: reduced ? "auto" : "smooth" });
    [1, -1].forEach((d) => { const p = new Image(); p.src = lb.imgs[(lb.i + d + n) % n]; });
  }
  function closeLb() {
    document.activeElement?.blur();
    lb.el.classList.remove("is-open"); lb.el.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
  }
  function initLightbox() {
    lb.el = $("#lightbox");
    $(".lb__close", lb.el).addEventListener("click", closeLb);
    $(".lb__nav--prev").addEventListener("click", () => showLb(lb.i - 1));
    $(".lb__nav--next").addEventListener("click", () => showLb(lb.i + 1));
    $(".lb__stage").addEventListener("click", (e) => { if (e.target === e.currentTarget) closeLb(); });
    let sx = 0;
    lb.el.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lb.el.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) showLb(lb.i + (dx < 0 ? 1 : -1));
    });
    addEventListener("keydown", (e) => {
      if (lb.el.classList.contains("is-open")) {
        if (e.key === "Escape") closeLb();
        if (e.key === "ArrowRight") showLb(lb.i + 1);
        if (e.key === "ArrowLeft") showLb(lb.i - 1);
      } else if ($("#videoModal").classList.contains("is-open") && e.key === "Escape") closeVideo();
    });
  }

  /* ---------------- Video modal ---------------- */
  function openVideo(src) {
    const vm = $("#videoModal");
    $("#vmFrame").innerHTML = `<iframe src="${esc(src)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video"></iframe>`;
    vm.classList.add("is-open"); vm.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
  }
  function closeVideo() {
    document.activeElement?.blur();
    const vm = $("#videoModal");
    vm.classList.remove("is-open"); vm.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
    setTimeout(() => { $("#vmFrame").innerHTML = ""; }, 300);
  }

  /* ---------------- Toast ---------------- */
  let toastT;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg; el.classList.add("is-show");
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("is-show"), 2200);
  }

  /* ---------------- Pointer effects ---------------- */
  function initPointer() {
    const root = document.documentElement;
    // Card glow theo vị trí chuột
    document.addEventListener("pointermove", (e) => {
      const c = e.target.closest?.(".card-glow");
      if (c) {
        const r = c.getBoundingClientRect();
        c.style.setProperty("--x", `${e.clientX - r.left}px`);
        c.style.setProperty("--y", `${e.clientY - r.top}px`);
      }
    }, { passive: true });

    if (!finePointer || reduced) return;
    document.body.classList.add("has-cursor");
    const dot = $(".cursor__dot"), ring = $(".cursor__ring"), cursor = $(".cursor");
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener("pointermove", (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px)`;
      root.style.setProperty("--mx", `${mx}px`);
      root.style.setProperty("--my", `${my}px`);
      cursor.classList.toggle("is-hover", !!e.target.closest?.("a, button, .album, .video"));
    }, { passive: true });
    (function loop() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(loop);
    })();

    // Nút nam châm
    $$(".magnetic").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      b.addEventListener("pointerleave", () => { b.style.transform = ""; });
    });

    // Ảnh chân dung nghiêng 3D
    const tilt = $(".tilt");
    const hero = $(".hero");
    hero.addEventListener("pointermove", (e) => {
      const r = tilt.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / innerWidth;
      const y = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      tilt.style.transform = `perspective(1000px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`;
    });
    hero.addEventListener("pointerleave", () => { tilt.style.transform = ""; });
  }

  /* ---------------- Mobile nav ---------------- */
  function initNav() {
    const burger = $(".nav__burger"), m = $(".mnav");
    const toggle = (open) => {
      burger.setAttribute("aria-expanded", String(open));
      m.classList.toggle("is-open", open); m.setAttribute("aria-hidden", String(!open));
      document.body.classList.toggle("is-locked", open);
    };
    burger.addEventListener("click", () => toggle(burger.getAttribute("aria-expanded") !== "true"));
    $$("a", m).forEach((a) => a.addEventListener("click", () => toggle(false)));
    $$(".lang button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
    $(".vm .lb__close").addEventListener("click", closeVideo);
    $("#videoModal").addEventListener("click", (e) => { if (e.target.id === "videoModal") closeVideo(); });
  }

  /* ---------------- Boot ---------------- */
  async function boot() {
    $("#year").textContent = new Date().getFullYear();
    $(".lang").dataset.active = lang;
    $$(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    initNav(); initTabs(); initLightbox(); initPointer();
    await loadData();
    renderAll();
    startRoles(true);
    addEventListener("scroll", () => requestAnimationFrame(onScroll), { passive: true });
    onScroll();
    setTimeout(() => document.body.classList.add("is-ready"), reduced ? 0 : 650);
  }
  setTimeout(() => document.body.classList.add("is-ready"), 3000); // dự phòng
  boot();
})();
