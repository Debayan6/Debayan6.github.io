/*
  Notes book.

  To edit a note: open its file in the notes/ folder on GitHub and write Markdown.
    - Headings:  # Title (once, at the top), ## Section, ### Sub-section
    - Math:      inline $E = mc^2$   or a display block $$ ... $$
    - Lists, **bold**, _italic_, links, images, tables and code all work.
  Commit the file and the page updates. No other code to touch.

  To add a whole new topic: add a line to CHAPTERS below and create notes/<slug>.md.
  Set ready:false to show a topic in the sidebar as "coming soon" while you write it.
*/
const CHAPTERS = [
  { slug: "stellar-evolution",            title: "Stellar evolution",            ready: true  },
  { slug: "molecular-spectroscopy",       title: "Molecular spectroscopy",       ready: false },
  { slug: "radiative-transfer",           title: "Radiative transfer",           ready: false },
  { slug: "observational-carbon-chemistry", title: "Observational carbon chemistry", ready: false },
  { slug: "experimental-carbon-chemistry",  title: "Experimental carbon chemistry",  ready: false },
  { slug: "pahs",                         title: "PAHs",                         ready: false },
  { slug: "pulsations-in-agb-stars",      title: "Pulsations in AGB stars",      ready: false },
];

const chaptersNav = document.querySelector("[data-chapters]");
const articleEl = document.querySelector("[data-article]");
const onpageNav = document.querySelector("[data-onpage]");

/* Sidebar: a collapsible "Contents" rail - open on wide screens, tap-to-open on phones */
const isWide = () => window.matchMedia("(min-width: 761px)").matches;
const links = {};
const chaptersBox = document.createElement("details");
chaptersBox.className = "chaptersbox";
chaptersBox.open = isWide();
const summary = document.createElement("summary");
summary.innerHTML = '<span class="clabel">Contents</span><span class="ccur"></span>';
chaptersBox.appendChild(summary);
const ul = document.createElement("ul");
CHAPTERS.forEach((c) => {
  const li = document.createElement("li");
  const a = document.createElement("a");
  a.href = "#" + c.slug;
  a.textContent = c.title;
  if (!c.ready) {
    const s = document.createElement("span");
    s.className = "soon";
    s.textContent = "coming soon";
    a.appendChild(s);
  }
  li.appendChild(a);
  ul.appendChild(li);
  links[c.slug] = a;
});
chaptersBox.appendChild(ul);
chaptersNav.appendChild(chaptersBox);
const summaryCurrent = summary.querySelector(".ccur");
function setChapterSummary(t) { summaryCurrent.textContent = t; }
window.addEventListener("resize", () => { if (isWide()) chaptersBox.open = true; });

function slugifyHeading(text) {
  return text.toLowerCase().replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "");
}

function typesetMath(el) {
  if (window.renderMathInElement) {
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false },
          { left: "\\[", right: "\\]", display: true },
          { left: "\\(", right: "\\)", display: false },
        ],
        throwOnError: false,
      });
    } catch (e) { /* leave raw */ }
  }
}

let scrollSpy = null;

function makeJumpLink(h) {
  const a = document.createElement("a");
  a.textContent = h.textContent;
  a.href = "#" + currentSlug();           // real anchor, so it works without JS too
  a.dataset.target = h.id;
  if (h.tagName === "H3") a.className = "sub";
  a.addEventListener("click", (e) => {
    e.preventDefault();
    h.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", "#" + currentSlug());
  });
  return a;
}

function buildOnThisPage() {
  const heads = [...articleEl.querySelectorAll("h2, h3")];
  const railList = onpageNav.querySelector("ul");
  railList.innerHTML = "";
  if (scrollSpy) { window.removeEventListener("scroll", scrollSpy); scrollSpy = null; }
  if (heads.length < 2) { onpageNav.hidden = true; return; }

  heads.forEach((h) => { if (!h.id) h.id = slugifyHeading(h.textContent); });

  // Right-hand rail (wide screens)
  const railLinks = {};
  heads.forEach((h) => {
    const a = makeJumpLink(h);
    railLinks[h.id] = a;
    const li = document.createElement("li");
    li.appendChild(a);
    railList.appendChild(li);
  });
  onpageNav.hidden = false;

  // In-chapter jump menu (narrow screens): a dropdown right under the title
  const inline = document.createElement("details");
  inline.className = "chapter-toc";
  const summary = document.createElement("summary");
  summary.textContent = "Jump to a section";
  inline.appendChild(summary);
  const inlineUl = document.createElement("ul");
  const inlineLinks = {};
  heads.forEach((h) => {
    const a = makeJumpLink(h);
    a.addEventListener("click", () => { inline.open = false; });
    inlineLinks[h.id] = a;
    const li = document.createElement("li");
    li.appendChild(a);
    inlineUl.appendChild(li);
  });
  inline.appendChild(inlineUl);
  const title = articleEl.querySelector("h1");
  if (title && title.nextSibling) articleEl.insertBefore(inline, title.nextSibling);
  else articleEl.appendChild(inline);

  // Highlight the section currently at the top of the viewport
  const allLinks = [...Object.values(railLinks), ...Object.values(inlineLinks)];
  function setActive(id) { allLinks.forEach((a) => a.classList.toggle("on", a.dataset.target === id)); }
  function onScroll() {
    const offset = 100;
    let id = heads[0].id;
    for (const h of heads) {
      if (h.getBoundingClientRect().top - offset <= 0) id = h.id; else break;
    }
    setActive(id);
  }
  scrollSpy = onScroll;
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

async function loadChapter(slug) {
  const chapter = CHAPTERS.find((c) => c.slug === slug) || CHAPTERS[0];
  Object.values(links).forEach((a) => a.classList.remove("on"));
  if (links[chapter.slug]) links[chapter.slug].classList.add("on");
  setChapterSummary(chapter.title);
  if (!isWide()) chaptersBox.open = false;

  let md = null;
  try {
    const res = await fetch("notes/" + chapter.slug + ".md", { cache: "no-cache" });
    if (res.ok) md = await res.text();
  } catch (e) { /* handled below */ }

  if (md && md.trim()) {
    const html = DOMPurify.sanitize(marked.parse(md));
    articleEl.innerHTML = html;
    articleEl.querySelectorAll("img").forEach((im) => { im.loading = "lazy"; });
    typesetMath(articleEl);
    buildOnThisPage();
  } else {
    articleEl.innerHTML = "<h1>" + chapter.title + "</h1>" +
      '<p class="wip">This note is still being written. Check back soon.</p>';
    onpageNav.hidden = true;
  }
  articleEl.scrollIntoView({ block: "start" });
  window.scrollTo({ top: 0 });
}

function currentSlug() {
  const raw = location.hash.replace(/^#/, "").split("::")[0];
  return CHAPTERS.some((c) => c.slug === raw) ? raw : CHAPTERS[0].slug;
}

window.addEventListener("hashchange", () => loadChapter(currentSlug()));
window.addEventListener("load", () => loadChapter(currentSlug()));
// KaTeX is deferred; if it arrives after first paint, re-typeset once.
window.addEventListener("load", () => setTimeout(() => typesetMath(articleEl), 300));
