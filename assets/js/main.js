/* nguyenduckhanh.cv — v2
   Nội dung đọc từ /content/*.json (chỉnh qua CMS tại /admin). Không dùng thư viện ngoài. */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pad = (n, l = 2) => String(n).padStart(l, "0");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------------- i18n ---------------- */
  const UI = {
    vi: {
      "nav.about": "Giới thiệu", "nav.experience": "Kinh nghiệm", "nav.work": "Dự án", "nav.contact": "Liên hệ",
      "hero.tag": "Hồ sơ năng lực",
      "cta.work": "Xem dự án", "cta.cv": "Tải CV",
      "about.title": "Giới thiệu", "about.strengths": "Thế mạnh", "skills.title": "Kỹ năng & Công cụ",
      "exp.title": "Kinh nghiệm", "exp.live": "Hiện tại",
      "work.title": "Dự án", "work.design": "Thiết kế", "work.video": "Video", "work.profile": "Hồ sơ năng lực",
      "work.hint": "Bấm vào album để mở không gian trưng bày — kéo để khám phá, bấm ảnh để phóng to.", "work.more": "Xem thêm", "work.less": "Thu gọn", "work.loadingVideo": "Đang tải video từ Drive…",
      "work.images": "ảnh", "work.noVideo": "Video đang được cập nhật — quay lại sau nhé.",
      "work.noAlbum": "Album đang được cập nhật.", "work.noProfile": "Hồ sơ đang được cập nhật.",
      "play.tag": "(04) — Playground", "play.big1": "Di chuột để", "play.big2": "khám phá.",
      "play.sub": "Một phần nhỏ trong gần 8 năm làm hình ảnh.",
      "contact.title": "Liên hệ", "contact.big1": "Cùng nhau tạo nên", "contact.big2": "điều đáng nhớ.",
      "contact.email": "Email", "contact.phone": "Điện thoại", "contact.zalo": "Zalo", "contact.facebook": "Facebook",
      "contact.copied": "Đã sao chép email",
      "footer.built": "Thiết kế & phát triển tại Hà Nội", "footer.top": "Lên đầu trang ↑",
      "space.hint": "Kéo để khám phá · Bấm ảnh để phóng to", "space.shuffle": "Xáo trộn",
      "space.prev": "Trước", "space.next": "Sau", "space.back": "← Quay lại",
      "cur.open": "Mở", "cur.drag": "Kéo", "cur.zoom": "Phóng to", "cur.play": "Phát", "cur.view": "Xem",
    },
    en: {
      "nav.about": "About", "nav.experience": "Experience", "nav.work": "Work", "nav.contact": "Contact",
      "hero.tag": "Portfolio",
      "cta.work": "View work", "cta.cv": "Download CV",
      "about.title": "About", "about.strengths": "Strengths", "skills.title": "Skills & Tools",
      "exp.title": "Experience", "exp.live": "Now",
      "work.title": "Work", "work.design": "Design", "work.video": "Video", "work.profile": "Company profiles",
      "work.hint": "Click an album to enter the showcase space — drag to explore, click an image to zoom.", "work.more": "Show more", "work.less": "Show less", "work.loadingVideo": "Loading videos from Drive…",
      "work.images": "images", "work.noVideo": "Videos are on the way — check back soon.",
      "work.noAlbum": "Albums coming soon.", "work.noProfile": "Profiles coming soon.",
      "play.tag": "(04) — Playground", "play.big1": "Move to", "play.big2": "explore.",
      "play.sub": "A small slice of nearly 8 years of visuals.",
      "contact.title": "Contact", "contact.big1": "Let's create", "contact.big2": "something memorable.",
      "contact.email": "Email", "contact.phone": "Phone", "contact.zalo": "Zalo", "contact.facebook": "Facebook",
      "contact.copied": "Email copied",
      "footer.built": "Designed & built in Hanoi", "footer.top": "Back to top ↑",
      "space.hint": "Drag to explore · Click an image to zoom", "space.shuffle": "Shuffle",
      "space.prev": "Prev", "space.next": "Next", "space.back": "← Back",
      "cur.open": "Open", "cur.drag": "Drag", "cur.zoom": "Zoom", "cur.play": "Play", "cur.view": "View",
    },
  };
  const params = new URLSearchParams(location.search);
  let lang = params.get("lang") || localStorage.getItem("lang") || "vi";
  if (!UI[lang]) lang = "vi";
  const t = (k) => UI[lang][k] ?? k;
  const L = (o, base) => {
    if (!o) return "";
    if (base == null) return o[lang] || o.vi || o.en || "";
    return o[`${base}_${lang}`] || o[`${base}_vi`] || o[`${base}_en`] || o[base] || "";
  };

  /* ---------------- Data ---------------- */
  const FILES = ["site", "skills", "experience", "albums", "videos", "profiles"];
  const data = {};
  async function loadData() {
    await Promise.all(FILES.map(async (f) => {
      try { const r = await fetch(`/content/${f}.json`, { cache: "no-cache" }); data[f] = r.ok ? await r.json() : {}; }
      catch { data[f] = {}; }
    }));
  }
  const imgsOf = (a) => (Array.isArray(a.images) ? a.images : a.images ? [a.images] : [])
    .map((x) => (typeof x === "string" ? x : x?.image || x?.src)).filter(Boolean);
  let ALBUMS = [], VIDEOS = [], ALL_IMAGES = [];

  /* ---------------- Text helpers ---------------- */
  const chars = (s) => (window.Intl?.Segmenter ? [...new Intl.Segmenter().segment(s)].map((x) => x.segment) : Array.from(s));
  const GLYPHS = "!<>-_/[]{}=+*^?#01ABCDEFXYZ";
  function scramble(el, text, speed = 1) {
    if (reduced || !el) { if (el) el.textContent = text; return; }
    const from = el.textContent, len = Math.max(from.length, text.length), q = [];
    for (let i = 0; i < len; i++) { const s = Math.floor(Math.random() * 12 / speed); q.push({ f: from[i] || "", to: text[i] || "", s, e: s + Math.floor(Math.random() * 12 / speed) + 4 }); }
    let fr = 0; cancelAnimationFrame(el._raf);
    const tick = () => {
      let out = "", done = 0;
      for (const c of q) {
        if (fr >= c.e) { done++; out += esc(c.to); }
        else if (fr >= c.s) out += `<span class="accent">${esc(GLYPHS[(Math.random() * GLYPHS.length) | 0])}</span>`;
        else out += esc(c.f);
      }
      el.innerHTML = out;
      if (done < q.length) { fr++; el._raf = requestAnimationFrame(tick); }
    };
    tick();
  }

  /* ---------------- Render ---------------- */
  function renderAll() {
    const s = data.site || {};
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); el.dataset.text = el.textContent; });
    $$("[data-bind]").forEach((el) => { el.textContent = L(s, el.dataset.bind); });
    setHeroName(s.name);
    const desc = L(s, "seo_description"); if (desc) $('meta[name="description"]').setAttribute("content", desc);
    if (s.avatar && $("#avatar").getAttribute("src") !== s.avatar) { $("#avatar").src = s.avatar; initHalftone(); }
    const cv = $("#cvLink"); cv.hidden = !s.cv_file; if (s.cv_file) cv.href = s.cv_file;

    $("#stats").innerHTML = (s.stats || []).map((st, i) => `
      <div class="stat" data-reveal style="--d:${i * 0.08}s"><dt class="mono">${pad(i + 1)} — ${esc(L(st, "label"))}</dt><dd data-count="${esc(st.value)}">${esc(st.value)}</dd></div>`).join("");

    const mq = (s.marquee || []).map((m) => `<span class="marquee__item">${esc(m)}</span>`).join("");
    $("#marquee").innerHTML = mq + mq + mq;

    renderFill($("#aboutText"), L(s, "about"));
    $("#strengths").innerHTML = (s.strengths || []).map((x, i) => `<li data-reveal style="--d:${i * 0.08}s">${esc(L(x))}</li>`).join("");

    const sk = data.skills || {};
    $("#tools").innerHTML = (sk.tools || []).map((x, i) => `
      <div class="tool" style="--c:${esc(x.color || "#ee5a2b")}" data-reveal data-cursor="${esc(x.name)}">
        <span class="tool__i mono">${pad(i + 1)}</span>
        <span class="tool__code">${esc(x.code || (x.name || "").slice(0, 2))}</span>
        <span class="tool__name">${esc(x.name)}</span>
      </div>`).join("");
    $("#services").innerHTML = (sk.services || []).map((x, i) => `<li data-reveal style="--d:${i * 0.04}s">${esc(L(x))}</li>`).join("");

    $("#timeline").innerHTML = (data.experience?.items || []).map((x, i) => {
      const live = i === 0 && /nay|present/i.test(`${x.period} ${x.period_en || ""}`);
      return `<article class="row" role="listitem" data-reveal>
        <span class="row__year">${esc(lang === "en" ? (x.period_en || x.period) : x.period)}${live ? `<span class="row__live mono">● ${t("exp.live")}</span>` : ""}</span>
        <h3 class="row__co">${esc(L(x, "company"))}${L(x, "details") ? `<span class="row__det">${esc(L(x, "details"))}</span>` : ""}</h3>
        <span class="row__role">${esc(L(x, "role"))}</span>
        <span class="row__arr" aria-hidden="true">→</span>
      </article>`;
    }).join("");

    renderAlbums(); renderVideos(); renderProfiles(); renderContact();
    updateCounts();
    observe();
  }
  function updateCounts() {
    $("#cntDesign").textContent = ALBUMS.length ? pad(ALBUMS.length) : "";
    $("#cntVideo").textContent = VIDEOS.length ? pad(VIDEOS.length) : "";
    $("#cntProfile").textContent = (data.profiles?.items || []).length ? pad(data.profiles.items.length) : "";
  }

  function renderFill(el, text) {
    let html = "";
    String(text || "").split(/(\*[^*]+\*)/g).forEach((p) => {
      const hl = /^\*.*\*$/.test(p);
      (hl ? p.slice(1, -1) : p).split(/(\s+)/).forEach((w) => {
        if (!w) return;
        html += /^\s+$/.test(w) ? w : `<span class="w${hl ? " hl" : ""}">${esc(w)}</span>`;
      });
    });
    el.innerHTML = html; updateFill();
  }

  function renderAlbums() {
    ALBUMS = (data.albums?.items || []).map((a) => ({ ...a, _imgs: imgsOf(a) })).filter((a) => a._imgs.length);
    ALL_IMAGES = ALBUMS.flatMap((a) => a._imgs);
    const box = $("#albums");
    if (!ALBUMS.length) { box.innerHTML = `<li class="empty">${t("work.noAlbum")}</li>`; return; }
    box.innerHTML = ALBUMS.map((a, i) => `
      <li data-reveal style="--d:${(i % 3) * 0.08}s">
        <button class="acard" type="button" data-album="${i}" data-cursor="${t("cur.open")}">
          <span class="acard__media">
            <img src="${esc(a.cover || a._imgs[0])}" alt="${esc(L(a, "title"))}" loading="lazy">
            <span class="acard__scan" aria-hidden="true"></span>
            <span class="acard__tag mono">${pad(a._imgs.length)} ${t("work.images")}</span>
            <span class="acard__go" aria-hidden="true">↗</span>
          </span>
          <span class="acard__meta mono"><span>(${pad(i + 1)})</span><span>${esc(L(a, "subtitle"))}</span></span>
          <span class="acard__t">${esc(L(a, "title"))}</span>
        </button>
      </li>`).join("");
    // Xếp gạch: mỗi ô cao đúng theo tỷ lệ ảnh bìa, tự lấp khoảng trống
    const masonry = () => $$("li", box).forEach((li) => { li.style.gridRowEnd = `span ${Math.ceil(li.firstElementChild.getBoundingClientRect().height / 4) + 12}`; });
    $$("img", box).forEach((im) => { if (im.complete) masonry(); else im.addEventListener("load", masonry); });
    masonry();
    if (!box._ro && "ResizeObserver" in window) { box._ro = new ResizeObserver(() => masonry()); box._ro.observe(box); }
    $$(".acard", box).forEach((b) => {
      const a = ALBUMS[+b.dataset.album];
      b.addEventListener("click", () => openSpace(a));
      if (fine && !reduced) {   // nghiêng nhẹ theo chuột
        const m = b.querySelector(".acard__media");
        b.addEventListener("pointermove", (e) => {
          const r = m.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          m.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
          m.style.setProperty("--mx", `${(x + 0.5) * 100}%`); m.style.setProperty("--my", `${(y + 0.5) * 100}%`);
        });
        b.addEventListener("pointerleave", () => { m.style.transform = ""; });
      }
    });
  }

  function parseVideo(url) {
    url = String(url || "").trim(); if (!url) return null;
    // File video trực tiếp (.mp4/.webm/.mov) — phát ngay trên website, không qua YouTube/Drive
    if (/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url) || url.startsWith("/uploads/")) return { file: url, thumb: "" };
    let m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
    if (m) return { embed: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0&modestbranding=1`, thumb: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` };
    m = url.match(/drive\.google\.com\/file\/d\/([^/?#]+)/);
    if (m) return { embed: `https://drive.google.com/file/d/${m[1]}/preview`, thumb: `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1000` };
    m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (m) return { embed: `https://player.vimeo.com/video/${m[1]}?autoplay=1`, thumb: "" };
    return { embed: url, thumb: "" };
  }
  // ----- Video từ thư mục Google Drive (tự cập nhật khi thêm / đổi tên trên Drive) -----
  const driveFolderId = (v) => { v = String(v || "").trim(); const m = v.match(/folders\/([\w-]+)/) || v.match(/[?&]id=([\w-]+)/); return m ? m[1] : (/^[\w-]{15,}$/.test(v) ? v : ""); };
  const fmtDur = (ms) => { if (!ms) return ""; const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  async function loadDriveVideos() {
    const cfg = data.videos || {}, id = driveFolderId(cfg.drive_folder), key = String(cfg.drive_api_key || "").trim();
    if (!id || !key) return null;
    const order = { new: "createdTime desc", old: "createdTime", name: "name_natural" }[cfg.drive_sort] || "createdTime desc";
    const q = `'${id}' in parents and trashed = false and (mimeType contains 'video/' or mimeType contains 'image/')`;
    const fields = "nextPageToken,files(id,name,mimeType,thumbnailLink,videoMediaMetadata(width,height,durationMillis))";
    let files = [], token = "";
    try {
      do {
        const u = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent(fields)}&orderBy=${encodeURIComponent(order)}&pageSize=200&supportsAllDrives=true&includeItemsFromAllDrives=true&key=${encodeURIComponent(key)}${token ? `&pageToken=${token}` : ""}`;
        const r = await fetch(u); if (!r.ok) { console.warn("Drive API", r.status, await r.text()); return null; }
        const j = await r.json(); files = files.concat(j.files || []); token = j.nextPageToken || "";
      } while (token && files.length < 1000);
    } catch (e) { console.warn("Drive API", e); return null; }
    // Thumbnail riêng: (1) ảnh trùng tên trong cùng thư mục Drive, (2) ảnh gán trong CMS
    const base = (n) => String(n || "").replace(/\.[a-z0-9]{2,5}$/i, "").trim();
    const norm = (n) => base(n).normalize("NFC").toLowerCase().replace(/\s+/g, " ");
    const imgByName = {};
    files.filter((f) => f.mimeType.startsWith("image/")).forEach((f) => { imgByName[norm(f.name)] = `https://lh3.googleusercontent.com/d/${f.id}=w1000`; });
    const cmsThumb = {};
    (cfg.thumbs || []).forEach((x) => { if (x && x.name && x.thumb) cmsThumb[norm(x.name)] = x.thumb; });
    return files.filter((f) => f.mimeType.startsWith("video/")).map((f) => {
      const md = f.videoMediaMetadata || {}, name = base(f.name).replace(/_+/g, " ").trim(), k = norm(f.name);
      const auto = `https://drive.google.com/thumbnail?id=${f.id}&sz=w800`;
      return {
        title_vi: name, title_en: name, dur: fmtDur(+md.durationMillis),
        vertical: md.height && md.width ? +md.height > +md.width : false,
        custom: !!(cmsThumb[k] || imgByName[k]),
        _v: {
          embed: `https://drive.google.com/file/d/${f.id}/preview`,
          thumb: cmsThumb[k] || imgByName[k] || (f.thumbnailLink ? f.thumbnailLink.replace(/=s\d+$/, "=w800") : auto),
          thumb2: auto,
        },
      };
    });
  }
  const VSTEP = 9;
  let vShown = VSTEP;
  function renderVideos() {
    const box = $("#videos");
    if (!VIDEOS.length) { box.innerHTML = `<p class="empty">${t(videosLoading ? "work.loadingVideo" : "work.noVideo")}</p>`; return; }
    const list = VIDEOS.slice(0, vShown);
    box.innerHTML = `<div class="vgrid">${list.map((v, i) => {
      const th = v.thumb || v._v.thumb;
      return `
      <button class="vcard${v.custom ? " is-custom" : ""}" type="button" data-video="${i}" data-reveal style="--d:${(i % 3) * 0.06}s" data-cursor="${t("cur.play")}">
        <span class="vcard__media">
          ${th ? `<img src="${esc(th)}" alt="" loading="lazy"${v._v.thumb2 ? ` data-fallback="${esc(v._v.thumb2)}"` : ""}>` : v._v.file ? `<video src="${esc(v._v.file)}#t=0.5" muted playsinline loop preload="metadata"></video>` : ""}
          <span class="vcard__play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg></span>
          ${v.dur ? `<span class="vcard__dur mono">${v.dur}</span>` : ""}
        </span>
        <span class="vcard__meta mono"><span>(${pad(i + 1)})</span>${v.vertical ? "<span>9:16</span>" : ""}</span>
        <span class="vcard__t">${esc(L(v, "title"))}</span>
      </button>`; }).join("")}</div>
      ${VIDEOS.length > VSTEP ? `<div class="vmore"><button class="btn vmore__btn" type="button"><span>${vShown < VIDEOS.length ? `${t("work.more")} (${VIDEOS.length - vShown})` : t("work.less")}</span></button></div>` : ""}`;
    $$("img[data-fallback]", box).forEach((im) => im.addEventListener("error", () => { if (im.src !== im.dataset.fallback) im.src = im.dataset.fallback; else im.remove(); }, { once: false }));
    $$(".vcard", box).forEach((b) => {
      const v = VIDEOS[+b.dataset.video];
      b.addEventListener("click", () => openVideo(v._v, v.vertical));
      const pv = b.querySelector("video");
      if (pv && fine) { b.addEventListener("pointerenter", () => pv.play().catch(() => {})); b.addEventListener("pointerleave", () => pv.pause()); }
    });
    $(".vmore__btn", box)?.addEventListener("click", () => {
      vShown = vShown < VIDEOS.length ? vShown + VSTEP : VSTEP;
      renderVideos(); observe();
      if (vShown === VSTEP) $("#work").scrollIntoView({ behavior: "smooth" });
    });
  }
  let videosLoading = false;
  async function initVideos() {
    const manual = () => (data.videos?.items || []).map((v) => ({ ...v, _v: parseVideo(v.file || v.url) })).filter((v) => v._v);
    const cfg = data.videos || {};
    videosLoading = !!(driveFolderId(cfg.drive_folder) && cfg.drive_api_key);
    if (!videosLoading) { VIDEOS = manual(); return; }
    loadDriveVideos().then((drive) => {
      videosLoading = false;
      VIDEOS = drive || manual();
      renderVideos(); observe(); updateCounts();
    });
  }
  function renderProfiles() {
    const list = (data.profiles?.items || []).filter((p) => p.link || p.cover);
    const box = $("#profiles");
    if (!list.length) { box.innerHTML = `<p class="empty">${t("work.noProfile")}</p>`; return; }
    box.innerHTML = list.map((p, i) => `
      <a class="profile" href="${esc(p.link || p.cover)}" target="_blank" rel="noopener" data-reveal style="--d:${i * 0.06}s" data-cursor="${t("cur.view")} ↗">
        ${p.cover ? `<img src="${esc(p.cover)}" alt="" loading="lazy">` : ""}
        <span class="profile__top mono"><span>(${pad(i + 1)}) ${esc(L(p, "tag") || "PDF")}</span><span>↗</span></span>
        <h4 class="profile__t">${esc(L(p, "title"))}</h4>
      </a>`).join("");
  }
  function renderContact() {
    const s = data.site || {}, items = [];
    if (s.email) items.push({ k: "email", v: s.email, copy: s.email });
    if (s.phone) items.push({ k: "phone", v: s.phone, href: `tel:${s.phone.replace(/[^\d+]/g, "")}` });
    if (s.zalo) items.push({ k: "zalo", v: s.zalo, href: /^https?:/.test(s.zalo) ? s.zalo : `https://zalo.me/${s.zalo.replace(/\D/g, "")}` });
    if (s.facebook) items.push({ k: "facebook", v: s.facebook.replace(/^https?:\/\/(www\.)?/, ""), href: s.facebook });
    const bm = $("#bigMail");
    bm.hidden = !s.email;
    bm.innerHTML = chars(s.email || "").map((c) => `<span class="ch">${esc(c)}</span>`).join("");
    bm.onclick = () => copy(s.email);
    $("#contactGrid").innerHTML = items.map((it, i) => {
      const tag = it.copy ? "button" : "a";
      const attrs = it.copy ? `type="button" data-copy="${esc(it.copy)}" data-cursor="COPY"` : `href="${esc(it.href)}" target="_blank" rel="noopener" data-cursor="↗"`;
      return `<${tag} class="citem" data-reveal style="--d:${i * 0.06}s" ${attrs}>
        <span class="citem__top mono"><span>(${pad(i + 1)}) ${t("contact." + it.k)}</span><span>${it.copy ? "⧉" : "↗"}</span></span>
        <span class="citem__v">${esc(it.v)}</span></${tag}>`;
    }).join("");
    $$("[data-copy]").forEach((b) => b.addEventListener("click", () => copy(b.dataset.copy)));
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast(t("contact.copied")); }
    catch { location.href = `mailto:${text}`; }
  }

  /* ---------------- Reveal + scramble + count ---------------- */
  let io;
  function observe() {
    if (reduced || !("IntersectionObserver" in window)) { $$("[data-reveal], .shead").forEach((e) => e.classList.add("in")); return; }
    io ||= new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target; el.classList.add("in"); io.unobserve(el);
      const sc = el.querySelector?.("[data-scramble]"); if (sc) scramble(sc, sc.dataset.text || sc.textContent, 0.8);
      const cnt = el.querySelector?.("[data-count]"); if (cnt) countUp(cnt);
    }), { threshold: 0.15, rootMargin: "0px 0px -5% 0px" });
    $$("[data-reveal]:not(.in), .shead:not(.in)").forEach((e) => io.observe(e));
  }
  function countUp(el) {
    const raw = el.dataset.count, m = raw.match(/^(\D*)(\d+)(.*)$/);
    if (!m) return;
    const end = +m[2], t0 = performance.now(), dur = 1400;
    const step = (now) => {
      const p = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = m[1] + pad(Math.round(end * e), String(end).length) + m[3];
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------------- Hero: chữ biến thiên theo chuột ---------------- */
  let heroChars = [];
  // Tên lấy từ CMS (ô "Họ tên"). Dùng dấu | để tự chọn chỗ xuống dòng, VD: "KHANH|NGUYEN DUC"
  function setHeroName(name) {
    name = String(name || "Nguyễn Đức Khanh").trim();
    let a, b;
    if (name.includes("|")) [a, b] = name.split("|").map((x) => x.trim());
    else { const w = name.split(/\s+/); a = w.length > 1 ? w[0] : ""; b = w.length > 1 ? w.slice(1).join(" ") : w[0]; }
    const clean = name.replace(/\s*\|\s*/g, " ");
    $("#footName").textContent = clean;
    $("#avatar").alt = clean;
    document.title = `${clean} — Graphic Designer & Media Leader`;
    if ($("#heroName").dataset.name === clean) return;
    $("#heroName").dataset.name = clean;
    $("#heroName").setAttribute("aria-label", clean);
    $("#nameA").textContent = a; $("#nameA").hidden = !a;
    $("#nameB").textContent = b;
    splitHero();
  }
  function splitHero() {
    let i = 0;
    $$("#heroName [data-split]").forEach((el) => {
      const txt = el.textContent;
      el.innerHTML = chars(txt).map((c) => c === " " ? " " :
        `<span class="mask"><span class="ch-in" style="--i:${i++}"><span class="ch">${esc(c)}</span></span></span>`).join("");
    });
    heroChars = $$("#heroName .ch");
  }
  const mouse = { x: -9999, y: -9999, vx: 0, has: false };
  function heroLoop(time) {
    const hero = $("#hero");
    const r = hero.getBoundingClientRect();
    if (r.bottom > 0 && !reduced) {
      heroChars.forEach((c, k) => {
        const b = c.getBoundingClientRect();
        let tt;
        if (mouse.has) {
          const d = Math.hypot(mouse.x - (b.left + b.width / 2), mouse.y - (b.top + b.height / 2));
          tt = clamp(1 - d / 320, 0, 1);
        } else {
          tt = (Math.sin(time / 700 - k * 0.55) + 1) / 2 * 0.55; // sóng tự chạy trên cảm ứng
        }
        const wg = Math.round(lerp(800, 150, tt)), wd = Math.round(lerp(112, 72, tt));
        const v = `"wght" ${wg}, "wdth" ${wd}`;
        if (c._v !== v) { c.style.fontVariationSettings = v; c._v = v; }
      });
    }
    requestAnimationFrame(heroLoop);
  }

  /* ---------------- Halftone portrait ---------------- */
  const ht = { cv: null, ctx: null, img: null, dots: [], w: 0, h: 0, dpr: 1, p: 0, hx: -999, hy: -999, hr: 0, tr: 0, raf: 0 };
  function initHalftone() {
    ht.cv = $("#halftone"); ht.img = $("#avatar");
    if (!ht.cv.getContext) { $(".portrait").classList.add("no-canvas"); return; }
    ht.ctx = ht.cv.getContext("2d");
    const go = () => { buildDots(); ht.p = reduced ? 1 : 0; htKick(); };
    if (ht.img.complete && ht.img.naturalWidth) go(); else ht.img.addEventListener("load", go, { once: true });
    const fig = $(".portrait");
    fig.onpointermove = (e) => { const r = ht.cv.getBoundingClientRect(); ht.hx = e.clientX - r.left; ht.hy = e.clientY - r.top; ht.tr = r.width * 0.28; htKick(); };
    fig.onpointerleave = () => { ht.tr = 0; htKick(); };
    fig.onpointerdown = (e) => { if (e.pointerType !== "mouse") { ht.tr = ht.tr ? 0 : 9999; htKick(); } };
  }
  function buildDots() {
    const r = ht.cv.getBoundingClientRect(); if (!r.width) return;
    ht.dpr = Math.min(devicePixelRatio || 1, 2); ht.w = r.width; ht.h = r.height;
    ht.cv.width = r.width * ht.dpr; ht.cv.height = r.height * ht.dpr;
    const step = r.width < 300 ? 5 : 6, cols = Math.ceil(r.width / step), rows = Math.ceil(r.height / step);
    const off = document.createElement("canvas"); off.width = cols; off.height = rows;
    const o = off.getContext("2d", { willReadFrequently: true });
    drawCover(o, ht.img, cols, rows);
    let px; try { px = o.getImageData(0, 0, cols, rows).data; } catch { $(".portrait").classList.add("no-canvas"); return; }
    ht.dots = [];
    // Tự cân sáng: kéo giãn độ sáng theo chính ảnh (ảnh tối hay sáng đều hiện rõ)
    const lum = new Float32Array(cols * rows);
    for (let i = 0; i < lum.length; i++) lum[i] = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255;
    const sorted = Float32Array.from(lum).sort();
    const lo = sorted[Math.floor(sorted.length * 0.03)], hi = sorted[Math.floor(sorted.length * 0.985)];
    const span = Math.max(0.08, hi - lo);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let l = lum[y * cols + x];
      l = Math.pow(clamp((l - lo) / span, 0, 1), 0.9);
      if (l > 0.04) ht.dots.push(x * step + step / 2, y * step + step / 2, l * step * 0.56, y / rows);
    }
  }
  function drawCover(c, img, w, h) {
    const ir = img.naturalWidth / img.naturalHeight, r = w / h;
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
    if (ir > r) { sw = sh * r; sx = (img.naturalWidth - sw) / 2; } else { sh = sw / r; sy = (img.naturalHeight - sh) / 2; }
    c.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  }
  function htKick() { if (!ht.raf) ht.raf = requestAnimationFrame(htDraw); }
  function htDraw() {
    ht.raf = 0; const c = ht.ctx; if (!c) return;
    ht.p = Math.min(1, ht.p + 0.018);
    ht.hr = lerp(ht.hr, ht.tr, 0.14);
    c.setTransform(ht.dpr, 0, 0, ht.dpr, 0, 0);
    c.clearRect(0, 0, ht.w, ht.h);
    c.fillStyle = "#e9e5dc";
    const d = ht.dots;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > ht.p * 1.15) continue;
      c.beginPath(); c.arc(d[i], d[i + 1], d[i + 2], 0, 6.283); c.fill();
    }
    if (ht.p < 1) { c.fillStyle = "#ee5a2b"; c.fillRect(0, ht.p * 1.15 * ht.h, ht.w, 2); }
    if (ht.hr > 1) {
      c.save(); c.beginPath(); c.arc(ht.hx, ht.hy, Math.min(ht.hr, 4000), 0, 6.283); c.clip();
      drawCover(c, ht.img, ht.w, ht.h); c.restore();
      if (ht.hr < 2000) { c.strokeStyle = "#ee5a2b"; c.lineWidth = 1; c.beginPath(); c.arc(ht.hx, ht.hy, ht.hr, 0, 6.283); c.stroke(); }
    }
    if (ht.p < 1 || Math.abs(ht.hr - ht.tr) > 0.5) htKick();
  }

  /* ---------------- Marquee theo vận tốc cuộn ---------------- */
  const mq = { x: 0, v: 0, dir: -1, last: scrollY };
  function marqueeLoop() {
    const track = $("#marquee");
    if (track && !reduced) {
      const sv = scrollY - mq.last; mq.last = scrollY;
      if (sv !== 0) mq.dir = sv > 0 ? -1 : 1;
      mq.v = lerp(mq.v, clamp(Math.abs(sv), 0, 60), 0.1);
      mq.x += mq.dir * (0.6 + mq.v * 0.35);
      const w = track.scrollWidth / 3;
      if (mq.x <= -w) mq.x += w; if (mq.x > 0) mq.x -= w;
      track.style.transform = `translate3d(${mq.x}px,0,0) skewX(${(-mq.dir * mq.v * 0.3).toFixed(2)}deg)`;
    }
    requestAnimationFrame(marqueeLoop);
  }

  /* ---------------- Scroll: fill text, HUD ---------------- */
  function updateFill() {
    const el = $("#aboutText"); if (!el) return;
    const r = el.getBoundingClientRect();
    const p = clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.3), 0, 1);
    const ws = el.querySelectorAll(".w"), n = reduced ? ws.length : Math.round(p * ws.length);
    ws.forEach((w, i) => w.classList.toggle("on", i < n));
  }
  function onScroll() {
    const h = document.documentElement, p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    $("#progressBar").style.setProperty("--p", p.toFixed(4));
    $("#scrollPct").textContent = `${pad(Math.round(p * 100), 3)}%`;
    updateFill();
    let cur = "";
    $$("main section[id]").forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) cur = s.id; });
    $$(".menu a").forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + cur));
  }
  function clock() {
    const s = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour12: false });
    $("#clock").textContent = `HAN ${s}`;
  }

  /* ---------------- Cursor ---------------- */
  const cur = { x: 0, y: 0, cx: 0, cy: 0 };
  function initCursor() {
    addEventListener("pointermove", (e) => {
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.has = e.pointerType === "mouse";
      $("#coords").textContent = `X ${pad(Math.round(e.clientX), 4)} · Y ${pad(Math.round(e.clientY), 4)}`;
      cur.x = e.clientX; cur.y = e.clientY;
      if (!fine) return;
      const el = e.target.closest?.("[data-cursor], a, button, .tile, .space__stage");
      const c = $(".cursor");
      c.classList.toggle("is-hover", !!el);
      let label = el?.dataset?.cursor || "";
      if (!label && el?.classList?.contains("tile")) label = t("cur.zoom");
      if (!label && el?.classList?.contains("space__stage")) label = t("cur.drag");
      $("#cursorLabel").textContent = label;
      c.classList.toggle("has-label", !!label);
    }, { passive: true });
    addEventListener("pointerleave", () => { mouse.has = false; });
    document.addEventListener("mouseleave", () => { mouse.has = false; });
    if (!fine || reduced) return;
    document.body.classList.add("has-cursor");
    const c = $(".cursor");
    (function loop() {
      cur.cx = lerp(cur.cx, cur.x, 0.25); cur.cy = lerp(cur.cy, cur.y, 0.25);
      c.style.transform = `translate3d(${cur.cx}px,${cur.cy}px,0)`;
      requestAnimationFrame(loop);
    })();
  }

  /* ---------------- Album preview (bám chuột) ---------------- */
  const pv = { el: null, img: null, x: 0, y: 0, tx: 0, ty: 0, timer: 0, on: false };
  function previewStart(a, idx) {
    if (!fine) return;
    pv.on = true; pv.el.classList.add("is-on");
    let k = 0;
    const show = () => { pv.img.src = a._imgs[k % a._imgs.length]; $(".preview__n").textContent = `(${pad(idx + 1)}) ${pad(k % a._imgs.length + 1)}/${pad(a._imgs.length)}`; k++; };
    show(); clearInterval(pv.timer); pv.timer = setInterval(show, 650);
  }
  function previewStop() { pv.on = false; pv.el.classList.remove("is-on"); clearInterval(pv.timer); }
  function previewLoop() {
    const w = pv.el.offsetWidth, h = pv.el.offsetHeight;
    pv.tx = mouse.x + 40; pv.ty = mouse.y - h / 2;
    if (pv.tx + w > innerWidth - 20) pv.tx = mouse.x - w - 40;
    const px = pv.x; pv.x = lerp(pv.x, pv.tx, 0.12); pv.y = lerp(pv.y, pv.ty, 0.12);
    const rot = clamp((pv.x - px) * 0.25, -8, 8);
    pv.el.style.transform = `translate3d(${pv.x}px,${pv.y}px,0) rotate(${rot}deg)`;
    requestAnimationFrame(previewLoop);
  }

  /* ---------------- Album space: canvas kéo thả ---------------- */
  const sp = { el: null, stage: null, plane: null, album: null, tiles: [], x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, w: 0, h: 0, drag: null, raf: 0, focusI: -1 };
  function layoutTiles(shuffle) {
    const n = sp.album._imgs.length, vw = innerWidth, vh = innerHeight;
    const W = clamp(vw * 0.2, 150, 320), cols = clamp(Math.ceil(Math.sqrt(n * 1.5)), 2, 6), gap = W * 0.45;
    const rows = Math.ceil(n / cols), sizes = [1, 0.78, 1.18, 0.9, 1.05];
    let order = [...Array(n).keys()];
    if (shuffle) order.sort(() => Math.random() - 0.5);
    const cellW = W + gap, cellH = W * 1.25 + gap;
    sp.w = Math.max(cols * cellW + gap, vw); sp.h = Math.max(rows * cellH + gap * 2, vh);
    const ox = (sp.w - cols * cellW) / 2, oy = (sp.h - rows * cellH) / 2;
    sp.tiles.forEach((tile, k) => {
      const i = order.indexOf(k), c = i % cols, r = Math.floor(i / cols);
      const s = sizes[(k + (shuffle ? (Math.random() * 5) | 0 : 0)) % sizes.length];
      const tw = W * s, th = tw * 1.25;
      const jx = (Math.random() - 0.5) * gap * 0.9, jy = (Math.random() - 0.5) * gap * 0.9 + (c % 2 ? cellH * 0.25 : 0);
      tile.style.width = `${tw}px`;
      tile._x = ox + c * cellW + (cellW - tw) / 2 + jx; tile._y = oy + r * cellH + jy;
      tile._r = (Math.random() - 0.5) * 6;
    });
    sp.plane.style.width = `${sp.w}px`; sp.plane.style.height = `${sp.h}px`;
  }
  function placeTiles(fromCenter) {
    sp.tiles.forEach((tile, k) => {
      if (fromCenter) {
        tile.style.transition = "none";
        tile.style.opacity = "0";
        tile.style.transform = `translate(${sp.w / 2 - 60}px,${sp.h / 2 - 75}px) scale(.3) rotate(${(Math.random() - 0.5) * 60}deg)`;
      }
    });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      sp.tiles.forEach((tile, k) => {
        tile.style.transition = "";
        tile.style.transitionDelay = reduced ? "0s" : `${k * 45}ms`;
        tile.style.opacity = "1";
        tile.style.transform = `translate(${tile._x}px,${tile._y}px) rotate(${tile._r}deg)`;
      });
    }));
  }
  function openSpace(a) {
    previewStop();
    sp.album = a;
    $("#spaceTitle").textContent = L(a, "title");
    $("#spaceCount").textContent = `${pad(a._imgs.length)} ${t("work.images")}`;
    sp.plane.innerHTML = a._imgs.map((src, i) => `<button class="tile" type="button" data-i="${i}" aria-label="${i + 1}"><span class="tile__n">${pad(i + 1)}</span><img src="${esc(src)}" alt="" draggable="false"></button>`).join("");
    sp.tiles = $$(".tile", sp.plane);
    layoutTiles(false);
    sp.x = sp.tx = (innerWidth - sp.w) / 2; sp.y = sp.ty = (innerHeight - sp.h) / 2;
    applyPan();
    sp.el.classList.add("is-open"); sp.el.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    placeTiles(true);
    $("#spaceClose").focus({ preventScroll: true });
    history.pushState({ space: 1 }, "");
  }
  function closeSpace(fromPop) {
    if (!sp.el.classList.contains("is-open")) return;
    closeFocus(true);
    sp.el.classList.remove("is-open"); sp.el.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
    if (!fromPop && history.state?.space) history.back();
  }
  function bounds() {
    const m = 160;
    const minX = Math.min(innerWidth - sp.w - m, (innerWidth - sp.w) / 2), maxX = Math.max(m, (innerWidth - sp.w) / 2);
    const minY = Math.min(innerHeight - sp.h - m, (innerHeight - sp.h) / 2), maxY = Math.max(m, (innerHeight - sp.h) / 2);
    return { minX, maxX, minY, maxY };
  }
  function applyPan() { sp.plane.style.transform = `translate3d(${sp.x}px,${sp.y}px,0)`; }
  function panLoop() {
    sp.raf = 0;
    if (!sp.drag) {
      sp.tx += sp.vx; sp.ty += sp.vy; sp.vx *= 0.93; sp.vy *= 0.93;
      const b = bounds();
      if (sp.tx < b.minX) sp.tx = lerp(sp.tx, b.minX, 0.15); if (sp.tx > b.maxX) sp.tx = lerp(sp.tx, b.maxX, 0.15);
      if (sp.ty < b.minY) sp.ty = lerp(sp.ty, b.minY, 0.15); if (sp.ty > b.maxY) sp.ty = lerp(sp.ty, b.maxY, 0.15);
    }
    sp.x = lerp(sp.x, sp.tx, 0.2); sp.y = lerp(sp.y, sp.ty, 0.2);
    applyPan();
    if (sp.drag || Math.abs(sp.vx) + Math.abs(sp.vy) > 0.05 || Math.abs(sp.x - sp.tx) + Math.abs(sp.y - sp.ty) > 0.3) sp.raf = requestAnimationFrame(panLoop);
  }
  const kickPan = () => { if (!sp.raf) sp.raf = requestAnimationFrame(panLoop); };
  function initSpace() {
    sp.el = $("#space"); sp.stage = $("#spaceStage"); sp.plane = $("#spacePlane");
    sp.stage.addEventListener("pointerdown", (e) => {
      sp.drag = { x: e.clientX, y: e.clientY, sx: sp.tx, sy: sp.ty, lx: e.clientX, ly: e.clientY, moved: 0, id: e.pointerId, tile: e.target.closest(".tile") };
      sp.vx = sp.vy = 0; sp.stage.setPointerCapture(e.pointerId); kickPan();
    });
    sp.stage.addEventListener("pointermove", (e) => {
      const d = sp.drag; if (!d) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.moved = Math.max(d.moved, Math.hypot(dx, dy));
      if (d.moved > 6) { sp.stage.classList.add("is-drag"); sp.plane.classList.add("is-dim"); }
      sp.tx = d.sx + dx; sp.ty = d.sy + dy;
      sp.vx = (e.clientX - d.lx) * 0.9; sp.vy = (e.clientY - d.ly) * 0.9; d.lx = e.clientX; d.ly = e.clientY;
      kickPan();
    });
    const up = () => {
      const d = sp.drag; if (!d) return; sp.drag = null;
      sp.stage.classList.remove("is-drag"); sp.plane.classList.remove("is-dim");
      if (d.moved <= 6 && d.tile) { sp.vx = sp.vy = 0; openFocus(+d.tile.dataset.i, d.tile); }
      kickPan();
    };
    sp.stage.addEventListener("pointerup", up); sp.stage.addEventListener("pointercancel", up);
    sp.stage.addEventListener("wheel", (e) => { e.preventDefault(); sp.tx -= e.deltaX; sp.ty -= e.deltaY; kickPan(); }, { passive: false });
    sp.stage.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList.contains("tile")) openFocus(+e.target.dataset.i, e.target); });
    $("#spaceClose").addEventListener("click", () => closeSpace());
    $("#spaceShuffle").addEventListener("click", () => { layoutTiles(true); placeTiles(false); });
    $("#focusClose").addEventListener("click", () => closeFocus());
    $("#focusPrev").addEventListener("click", () => showFocus(sp.focusI - 1));
    $("#focusNext").addEventListener("click", () => showFocus(sp.focusI + 1));
    $("#focus").addEventListener("click", (e) => { if (e.target.id === "focus") closeFocus(); });
    let sx = 0;
    $("#focus").addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
    $("#focus").addEventListener("touchend", (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) showFocus(sp.focusI + (dx < 0 ? 1 : -1)); });
    addEventListener("popstate", () => closeSpace(true));
    addEventListener("resize", () => { if (sp.el.classList.contains("is-open")) { layoutTiles(false); placeTiles(false); kickPan(); } });
  }
  function openFocus(i, tile) {
    const f = $("#focus"), img = $("#focusImg");
    showFocus(i);
    if (tile && !reduced) {
      // FLIP: ảnh bay từ vị trí ô ra giữa màn hình
      const r = tile.getBoundingClientRect(), fly = document.createElement("img");
      fly.className = "fly"; fly.src = sp.album._imgs[i];
      Object.assign(fly.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      document.body.appendChild(fly);
      img.style.opacity = "0"; f.classList.add("is-open");
      const go = () => {
        const ir = img.getBoundingClientRect();
        requestAnimationFrame(() => Object.assign(fly.style, { left: `${ir.left}px`, top: `${ir.top}px`, width: `${ir.width}px`, height: `${ir.height}px` }));
        setTimeout(() => { img.style.opacity = "1"; fly.remove(); }, 720);
      };
      if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
    } else f.classList.add("is-open");
    f.setAttribute("aria-hidden", "false");
  }
  function showFocus(i) {
    const n = sp.album._imgs.length; sp.focusI = (i + n) % n;
    const img = $("#focusImg"); img.src = sp.album._imgs[sp.focusI];
    $("#focusCount").textContent = `${pad(sp.focusI + 1)} / ${pad(n)}`;
  }
  function closeFocus(silent) {
    const f = $("#focus"); if (!f.classList.contains("is-open")) return;
    f.classList.remove("is-open"); f.setAttribute("aria-hidden", "true"); sp.focusI = -1;
    if (!silent) $("#spaceClose").focus({ preventScroll: true });
  }

  /* ---------------- Playground: vệt ảnh ---------------- */
  function initTrail() {
    const box = $("#play"); let lx = 0, ly = 0, k = 0, visible = false, lastMove = 0, auto = 0;
    const spawn = (x, y) => {
      if (!ALL_IMAGES.length) return;
      const im = document.createElement("img");
      im.className = "trail"; im.alt = ""; im.src = ALL_IMAGES[k++ % ALL_IMAGES.length];
      im.style.left = `${x}px`; im.style.top = `${y}px`; im.style.zIndex = String(k);
      box.appendChild(im);
      requestAnimationFrame(() => im.classList.add("is-in"));
      setTimeout(() => im.classList.add("is-out"), 650);
      setTimeout(() => im.remove(), 1600);
    };
    box.addEventListener("pointermove", (e) => {
      const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      lastMove = performance.now();
      if (Math.hypot(x - lx, y - ly) > 90) { spawn(x, y); lx = x; ly = y; }
    });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.3 }).observe(box);
    if (reduced) return;
    // Tự chạy khi người xem không di chuột (đặc biệt trên điện thoại)
    setInterval(() => {
      if (!visible || performance.now() - lastMove < 1500) return;
      auto += 0.55;
      const w = box.clientWidth, h = box.clientHeight;
      spawn(w / 2 + Math.sin(auto) * w * 0.32, h / 2 + Math.sin(auto * 2) * h * 0.22);
    }, 260);
  }

  /* ---------------- Video modal ---------------- */
  function openVideo(v, vertical) {
    $("#videoModal").classList.toggle("is-vertical", !!vertical);
    $("#vmFrame").innerHTML = v.file
      ? `<video src="${esc(v.file)}" controls autoplay playsinline controlsList="nodownload"></video>`
      : `<iframe src="${esc(v.embed)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video"></iframe>${/drive\.google\.com/.test(v.embed) ? `<span class="vm__shield" aria-hidden="true"></span>` : ""}`;
    const vm = $("#videoModal"); vm.classList.add("is-open"); vm.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked"); $(".vm__close").focus({ preventScroll: true });
  }
  function closeVideo() {
    document.activeElement?.blur();
    const vm = $("#videoModal"); vm.classList.remove("is-open"); vm.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked"); setTimeout(() => { $("#vmFrame").innerHTML = ""; }, 300);
  }

  /* ---------------- Misc ---------------- */
  let toastT;
  function toast(m) { const el = $("#toast"); el.textContent = m; el.classList.add("is-show"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("is-show"), 2000); }

  let roleTimer, roleIdx = 0;
  function startRoles() {
    const roles = (data.site?.roles || []).map((r) => L(r)).filter(Boolean), el = $("#roleText");
    clearInterval(roleTimer); if (!roles.length) return;
    roleIdx = 0; el.textContent = roles[0];
    if (roles.length > 1) roleTimer = setInterval(() => { roleIdx++; scramble(el, roles[roleIdx % roles.length]); }, 2600);
  }
  function setLang(l) {
    lang = l; localStorage.setItem("lang", l);
    $$(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === l)));
    renderAll(); startRoles();
  }
  function initNav() {
    const burger = $(".burger"), m = $(".mnav");
    const toggle = (open) => {
      burger.setAttribute("aria-expanded", String(open)); m.classList.toggle("is-open", open); m.setAttribute("aria-hidden", String(!open));
      document.body.classList.toggle("is-locked", open); document.body.classList.toggle("menu-open", open);
    };
    burger.addEventListener("click", () => toggle(burger.getAttribute("aria-expanded") !== "true"));
    $$("a", m).forEach((a) => a.addEventListener("click", () => toggle(false)));
    $$(".lang button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
    $$(".tab").forEach((tab) => tab.addEventListener("click", () => {
      $$(".tab").forEach((x) => { x.classList.toggle("is-active", x === tab); x.setAttribute("aria-selected", String(x === tab)); });
      $$(".panel").forEach((p) => p.classList.toggle("is-active", p.dataset.panel === tab.dataset.tab));
      observe();
    }));
    $(".vm__close").addEventListener("click", closeVideo);
    $("#videoModal").addEventListener("click", (e) => { if (e.target.id === "videoModal") closeVideo(); });
    addEventListener("keydown", (e) => {
      if ($("#videoModal").classList.contains("is-open")) { if (e.key === "Escape") closeVideo(); return; }
      if ($("#focus").classList.contains("is-open")) {
        if (e.key === "Escape") closeFocus();
        if (e.key === "ArrowRight") showFocus(sp.focusI + 1);
        if (e.key === "ArrowLeft") showFocus(sp.focusI - 1);
        return;
      }
      if (sp.el.classList.contains("is-open") && e.key === "Escape") closeSpace();
    });
  }
  function loader() {
    return new Promise((res) => {
      if (reduced) { res(); return; }
      const t0 = performance.now(), dur = 1100, num = $("#loadNum"), bar = $(".loader__bar");
      const step = (now) => {
        const p = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 3);
        num.textContent = pad(Math.round(e * 100), 3); bar.style.setProperty("--lp", `${e * 100}%`);
        if (p < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------------- Boot ---------------- */
  async function boot() {
    $("#year").textContent = new Date().getFullYear();
    $$(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    initNav(); initCursor(); initSpace();
    pv.el = $("#preview"); pv.img = $("#preview img");
    const [_, __] = await Promise.all([loadData(), loader()]);
    initVideos(); renderAll(); startRoles(); initHalftone(); initTrail();
    clock(); setInterval(clock, 1000);
    addEventListener("scroll", () => requestAnimationFrame(onScroll), { passive: true });
    addEventListener("resize", () => { buildDots(); htKick(); });
    onScroll();
    document.body.classList.add("is-ready");
    requestAnimationFrame(heroLoop); requestAnimationFrame(marqueeLoop); requestAnimationFrame(previewLoop);
  }
  setTimeout(() => document.body.classList.add("is-ready"), 4000);
  boot();
})();
