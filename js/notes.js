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
  { slug: "observational-carbon-chemistry", title: "Observational carbon chemistry", ready: false },
  { slug: "experimental-carbon-chemistry",  title: "Experimental carbon chemistry",  ready: false },
  { slug: "pulsations-in-agb-stars",      title: "Pulsations in AGB stars",      ready: false },
];
const REPO_EDIT = "https://github.com/debayan6/debayan6.github.io/edit/main/notes/";

const chaptersNav = document.querySelector("[data-chapters]");
const articleEl = document.querySelector("[data-article]");
const onpageNav = document.querySelector("[data-onpage]");

/* Sidebar */
const links = {};
const ul = document.createElement("ul");
const head = document.createElement("h2");
head.textContent = "Topics";
chaptersNav.appendChild(head);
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
chaptersNav.appendChild(ul);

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

function buildOnThisPage() {
  const heads = [...articleEl.querySelectorAll("h2, h3")];
  const list = onpageNav.querySelector("ul");
  list.innerHTML = "";
  if (heads.length < 2) { onpageNav.hidden = true; return; }
  heads.forEach((h) => {
    if (!h.id) h.id = slugifyHeading(h.textContent);
    const a = document.createElement("a");
    a.href = "#" + location.hash.slice(1) + "::" + h.id;
    a.textContent = h.textContent;
    if (h.tagName === "H3") a.className = "sub";
    a.addEventListener("click", (e) => {
      e.preventDefault();
      h.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    const li = document.createElement("li");
    li.appendChild(a);
    list.appendChild(li);
  });
  onpageNav.hidden = false;
}

async function loadChapter(slug) {
  const chapter = CHAPTERS.find((c) => c.slug === slug) || CHAPTERS[0];
  Object.values(links).forEach((a) => a.classList.remove("on"));
  if (links[chapter.slug]) links[chapter.slug].classList.add("on");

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
    const edit = document.createElement("p");
    edit.className = "edit-link";
    edit.innerHTML = '<a href="' + REPO_EDIT + chapter.slug + '.md">Edit this note on GitHub</a>';
    articleEl.appendChild(edit);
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
