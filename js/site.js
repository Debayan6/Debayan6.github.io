/*
  Site scripts.

  PROJECTS (below) drives both the hexagon slideshow at the top of the home page
  and the honeycomb of projects under it. Newest first: the slideshow starts at the top of the list.
  To add a project, copy one entry, edit the text, and put its figure in images/projects/.
  Leave image as "" if there is no figure yet.

  Folders that fill themselves (upload a file on GitHub and it appears; the file name becomes the title):
    notes/           -> Notes page (PDFs)
    images/gallery/  -> Gallery page
*/
const PROJECTS = [
  {
    name: "Proto-PAH with JWST",
    tag: "PhD, ongoing. Stay tuned for updates.",
    short: "How carbon stars build complex molecules as they turn into planetary nebulae.",
    summary: "JWST NIRSpec and MIRI spectra of seven carbon-rich objects in the Magellanic Clouds, caught between the AGB and planetary nebula stages. I model the molecular layers around these objects to understand their chemistry and geometry.",
    image: "images/projects/protopah-nirspec.jpg",
    link: "https://users.physics.unc.edu/~gcsloan/library/2026/protopah_over/protopah_over.pdf",
    linkText: "Program overview paper",
  },
  {
    name: "Methyl radical in SMP LMC 011",
    tag: "ApJ Letters, 2026",
    short: "First detection of CH<sub>3</sub> around a highly evolved carbon star, with JWST MIRI.",
    summary: "The first detection of the neutral methyl radical, CH<sub>3</sub>, in a highly evolved carbon-rich object, using the JWST MIRI Medium-Resolution Spectrometer. CH<sub>3</sub> may drive the growth of aromatic molecules around evolved stars.",
    image: "images/projects/ch3-smplmc011.jpg",
    link: "https://arxiv.org/abs/2609.15905",
    linkText: "Read the paper",
  },
  {
    name: "XODIAC photochemistry",
    tag: "ApJ, 2026",
    short: "A fast, GPU-accelerated photochemical model for exoplanet atmospheres.",
    summary: "A fast, parallelized, GPU-accelerated photochemical model with built-in equilibrium chemistry. It runs large chemical networks, including the new XODIAC-2025 network of 594 species and 7,720 reactions.",
    image: "images/projects/xodiac-schematic.jpg",
    link: "https://doi.org/10.3847/1538-4357/ae2d18",
    linkText: "Read the paper",
  },
  {
    name: "NEXOTRANS and NEXOCHEM",
    tag: "ApJ, 2025",
    short: "Retrieval and equilibrium-chemistry models, applied to JWST spectra of WASP&#8209;39&nbsp;b and WASP&#8209;69&nbsp;b.",
    summary: "NEXOTRANS retrieves exoplanet atmospheres from JWST transmission and emission spectra using Bayesian inference and machine learning. Its chemistry module, NEXOCHEM, which I developed, computes the equilibrium molecular abundances. We applied it to WASP-39 b and WASP-69 b.",
    image: "images/projects/nexotrans-wasp39b.jpg",
    link: "https://arxiv.org/abs/2504.18815",
    linkText: "Read the paper",
  },
  {
    name: "Lithium in the ISM",
    tag: "MITACS, 2024",
    short: "Lithium isotope ratios in interstellar gas from EDIBLES VLT/UVES spectra.",
    summary: "Using very high signal-to-noise VLT/UVES spectra from the EDIBLES survey, we fit Voigt profiles to faint interstellar Li, CH<sup>+</sup> and CN lines to measure isotope ratios along several sightlines.",
    image: "images/projects/edibles-lithium-fits.jpg",
    link: "https://github.com/jancami/AstroVoigtFit",
    linkText: "AstroVoigtFit on GitHub",
  },
];
const SLIDE_SECONDS = 4;

const REPO = "debayan6/debayan6.github.io";
const IMAGE = /\.(png|jpe?g|webp|gif|svg)$/i;
const PDF = /\.pdf$/i;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function plain(html) { const d = document.createElement("div"); d.innerHTML = html; return d.textContent; }
function captionOf(name) {
  return name.replace(/\.[^.]+$/, "").replace(/^\d+[_-]\s*/, "").replace(/[_]+/g, " ").trim();
}
function sortKey(name) { const m = name.match(/^(\d+)/); return m ? [parseInt(m[1], 10), name] : [Infinity, name]; }
function bySortKey(a, b) { const ka = sortKey(a), kb = sortKey(b); return ka[0] - kb[0] || ka[1].localeCompare(kb[1]); }
function urlOf(folder, name) { return folder + "/" + encodeURIComponent(name); }

async function listFolder(folder, pattern) {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${folder}`, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error(res.status);
    const items = await res.json();
    return items.filter((f) => f.type === "file" && pattern.test(f.name)).map((f) => f.name).sort(bySortKey);
  } catch (e) {
    return [];
  }
}

/* ---------- Hexagon slideshow + honeycomb ---------- */
let showSlide = null;

function initShowcase() {
  const box = document.querySelector("[data-showcase]");
  if (!box) return;
  const lens = box.querySelector(".lens");
  const nameEl = box.querySelector(".slide-name");
  const tagEl = box.querySelector(".slide-tag");
  const sumEl = box.querySelector(".slide-summary");
  const linkEl = box.querySelector(".slide-link");
  const dots = box.querySelector(".dots");
  const pauseBtn = box.querySelector(".pause");

  const layers = PROJECTS.map((p, i) => {
    let el;
    if (p.image) {
      el = document.createElement("img");
      el.src = p.image;
      el.alt = "Figure: " + plain(p.name);
      el.loading = i === 0 ? "eager" : "lazy";
    } else {
      el = document.createElement("span");
      el.className = "no-figure";
      el.innerHTML = "<strong></strong><em></em>";
      el.querySelector("strong").innerHTML = p.name;
      el.querySelector("em").textContent = p.figNote ? "Add: " + p.figNote : "Figure coming soon";
    }
    el.classList.add("layer");
    lens.appendChild(el);
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", "Show " + plain(p.name));
    dot.addEventListener("click", () => show(i));
    dots.appendChild(dot);
    return el;
  });

  let current = 0, timer = null, hovering = false, paused = reduceMotion;
  if (paused) { pauseBtn.textContent = "Play"; pauseBtn.setAttribute("aria-pressed", "true"); }

  function show(i) {
    current = (i + PROJECTS.length) % PROJECTS.length;
    const p = PROJECTS[current];
    layers.forEach((el, k) => el.classList.toggle("on", k === current));
    [...dots.children].forEach((d, k) => d.classList.toggle("on", k === current));
    lens.classList.toggle("has-figure", Boolean(p.image));
    lens.parentElement.classList.toggle("zoomable", Boolean(p.image));
    nameEl.innerHTML = p.name;
    tagEl.textContent = plain(p.tag);
    sumEl.innerHTML = p.summary;
    linkEl.href = p.link;
    linkEl.textContent = p.linkText;
    document.querySelectorAll("[data-honeycomb] .hex").forEach((h, k) => h.classList.toggle("current", k === current));
    restart();
  }
  function restart() {
    if (timer) clearInterval(timer);
    timer = setInterval(() => { if (!hovering && !paused) show(current + 1); }, SLIDE_SECONDS * 1000);
  }
  showSlide = show;

  box.addEventListener("mouseenter", () => { hovering = true; });
  box.addEventListener("mouseleave", () => { hovering = false; });
  box.addEventListener("focusin", () => { hovering = true; });
  box.addEventListener("focusout", () => { hovering = false; });
  pauseBtn.addEventListener("click", () => {
    paused = !paused;
    pauseBtn.textContent = paused ? "Play" : "Pause";
    pauseBtn.setAttribute("aria-pressed", String(paused));
  });
  function enlarge() {
    const p = PROJECTS[current];
    if (p.image) openLightbox(p.image, plain(p.name));
  }
  lens.addEventListener("click", enlarge);
  lens.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); enlarge(); } });

  show(0);
}

function initHoneycomb() {
  const comb = document.querySelector("[data-honeycomb]");
  if (!comb) return;
  const perRow = [3, 2, 3, 2, 3];
  let i = 0, r = 0;
  while (i < PROJECTS.length) {
    const row = document.createElement("div");
    row.className = "hex-row";
    PROJECTS.slice(i, i + perRow[r % perRow.length]).forEach((p, k) => {
      const idx = i + k;
      const a = document.createElement("a");
      a.className = "hex" + (idx === 0 ? " main" : "");
      a.href = p.link;
      a.innerHTML = '<span class="in"><span class="name"></span><span class="line"></span><span class="tag"></span></span>';
      a.querySelector(".name").innerHTML = p.name;
      a.querySelector(".line").innerHTML = p.short;
      a.querySelector(".tag").textContent = plain(p.tag);
      a.addEventListener("click", (e) => {
        if (!showSlide) return;
        e.preventDefault();
        showSlide(idx);
        document.querySelector("[data-showcase]").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      });
      row.appendChild(a);
    });
    comb.appendChild(row);
    i += perRow[r % perRow.length];
    r++;
  }
}

/* ---------- Lightbox ---------- */
function openLightbox(src, text) {
  const lb = document.querySelector(".lightbox");
  if (!lb) return;
  lb.querySelector("img").src = src;
  lb.querySelector("img").alt = text;
  lb.querySelector("figcaption").textContent = text;
  lb.classList.add("open");
  lb.querySelector("button").focus();
}
function initLightbox() {
  const lb = document.querySelector(".lightbox");
  if (!lb) return;
  const close = () => lb.classList.remove("open");
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target.closest("button")) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
}

/* ---------- Notes ---------- */
async function initNotes() {
  const list = document.querySelector("[data-notes]");
  if (!list) return;
  const names = await listFolder("notes", PDF);
  if (!names.length) { document.querySelector("[data-notes-empty]").hidden = false; return; }
  names.forEach((n) => {
    const a = document.createElement("a");
    a.className = "card glass";
    a.href = urlOf("notes", n);
    a.innerHTML = '<p class="role">PDF</p><h3></h3><span class="go">Open</span>';
    a.querySelector("h3").textContent = captionOf(n);
    list.appendChild(a);
  });
}

/* ---------- Gallery ---------- */
async function initGallery() {
  const grid = document.querySelector("[data-gallery]");
  if (!grid) return;
  const names = await listFolder("images/gallery", IMAGE);
  if (!names.length) { document.querySelector("[data-gallery-empty]").hidden = false; return; }
  names.forEach((n) => {
    const img = document.createElement("img");
    img.src = urlOf("images/gallery", n);
    img.alt = captionOf(n);
    img.loading = "lazy";
    img.tabIndex = 0;
    img.style.cursor = "zoom-in";
    img.addEventListener("click", () => openLightbox(img.src, img.alt));
    grid.appendChild(img);
  });
}

/* ---------- CV button: show only when the PDF exists ---------- */
async function initCV() {
  const items = document.querySelectorAll("[data-cv]");
  if (!items.length) return;
  for (const el of items) {
    const href = el.querySelector("a").getAttribute("href");
    try {
      let res = await fetch(href, { method: "HEAD" });
      if (!res.ok) res = await fetch(href, { method: "GET" });
      if (res.ok) el.style.display = "";
    } catch (e) { /* leave hidden */ }
  }
}

initCV();
initLightbox();
initHoneycomb();
initShowcase();
initNotes();
initGallery();
