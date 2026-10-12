/* note.js - render individual note */

const slugCounts = Object.create(null);
function slugify(raw) {
    const str = String(raw || "");
    let base = str
        .toLowerCase()
        .trim()
        .replace(/[\s]+/g, '-')
        .replace(/[^\w\-]/g, '');

    const count = slugCounts[base] || 0;
    slugCounts[base] = count + 1;
    return count ? `${base}-${count}` : base;
}

function parseFrontMatter(md) {
    const re = /^---\r?\n([\s\S]+?)\r?\n---(?:\r?\n|$)/;
    const m = re.exec(md);
    return m
        ? { meta: window.jsyaml.load(m[1]) || {}, body: md.slice(m[0].length) }
        : { meta: {}, body: md };
}

const params = new URLSearchParams(location.search);
const course = params.get("course");
const noteSlug = params.get("note");
if (!course || !noteSlug) {
    location.href = "notes.html";
}

marked.setOptions({
    gfm: true,
    smartLists: true,
    smartypants: false,
    headerIds: true,
    headerPrefix: ''
});

const headingData = [];

/* Math spans are handed to MathJax verbatim; markdown must not touch them first.
   The three rules, and why each is needed, live in js/markdown-math.js — the blog
   renderer has the identical problem and now shares the identical repair. */
MarkdownMath.install(marked);

const artifactStore = [];
marked.use({
  extensions: [{
    name: "artifact",
    level: "block",
    start(src) { const i = src.indexOf("```artifact"); return i === -1 ? undefined : i; },
    tokenizer(src) {
      const m = /^```artifact([^\n]*)\n([\s\S]*?)```(?:\n|$)/.exec(src);
      if (!m) return;
      return { type: "artifact", raw: m[0], info: (m[1] || "").trim(), code: m[2] };
    },
    renderer(token) {
      const parsed = ArtifactUtils.parseArtifactInfo("artifact " + token.info);
      const idx = artifactStore.length;
      artifactStore.push({ src: parsed.src, code: parsed.src ? null : token.code, math: parsed.math });
      // A `static` artifact (a non-interactive diagram) renders bare, no
      // collapsible bar, no "Interactive demo" title, just the mount.
      if (parsed.static) {
        return `<div class="artifact-block artifact-block--static" data-artifact-index="${idx}">` +
          `<div class="artifact-mount" data-artifact-index="${idx}"></div>` +
        `</div>`;
      }
      // Otherwise wrap in a collapsible block: a clickable title bar over the
      // mount. Starts expanded; the bar's title is filled in from the artifact's
      // own title once the frame reports ready (see setupArtifact).
      return `<div class="artifact-block" data-artifact-index="${idx}">` +
        `<button type="button" class="artifact-bar" aria-expanded="true">` +
          `<span class="artifact-bar__chev" aria-hidden="true">▸</span>` +
          `<span class="artifact-bar__title">Interactive demo</span>` +
        `</button>` +
        `<div class="artifact-mount" data-artifact-index="${idx}"></div>` +
      `</div>`;
    }
  }]
});

const container = document.getElementById("note-content");
fetch(`/notes/courses/${course}/${noteSlug}.md`)
    .then(r => {
        if (!r.ok) throw new Error("Note not found");
        return r.text();
    })
    .then(md => {
        const { meta, body } = parseFrontMatter(md);
        const noteTitle = meta.title || noteSlug;
        const pageMeta = {
            title: `${noteTitle} - Robin's Notes`,
            description: `Course notes for ${noteTitle} in ${course}.`
        };
        if (window.updatePageMeta) {
            window.updatePageMeta(pageMeta);
        } else {
            window.pendingPageMeta = pageMeta;
        }

        // Footnotes: `[^label]: text` definitions and `[^label]` references. Labels
        // may be words (`[^stringsize]`); they are numbered in definition order. Only
        // DEFINED labels are replaced, so regex-like `[^...]` inside code is left alone,
        // and a plain link reference definition (`[foo]: url`, no caret) is not taken.
        const footnotes = [];
        const fnIndex = new Map();
        const fnId = (label) => label.replace(/[^\w-]/g, "_");

        const bodyWithoutDefs = body.replace(
            /^[ \t]*\[\^([^\]\s]+)\]:[ \t]*(.+)$/gm,
            (_, label, text) => {
                if (!fnIndex.has(label)) {
                    footnotes.push({ label, num: footnotes.length + 1, text: text.trim() });
                    fnIndex.set(label, footnotes.length);
                }
                return '';
            }
        )

        const bodyWithRefs = bodyWithoutDefs.replace(
            /\[\^([^\]\s]+)\]/g,
            (m, label) => fnIndex.has(label)
                ? `<sup id="fnref-${fnId(label)}"><a href="#fn-${fnId(label)}">${fnIndex.get(label)}</a></sup>`
                : m
        );

        const back = document.querySelectorAll("#back-to-course, .back-link, .top-back-link");
        back.forEach(back => back.href = `course.html?id=${encodeURIComponent(course)}`);

    const h1 = document.createElement("h1");
    h1.textContent = meta.title || noteSlug;
    h1.id = slugify(h1.textContent);
    container.append(h1);

        headingData.length = 0;
        for (let k in slugCounts) delete slugCounts[k];

        const dirty = marked.parse(bodyWithRefs);
        const sanitize = window.DOMPurify?.sanitize || (s => s);
        const contentDiv = document.createElement("div");
        contentDiv.innerHTML = sanitize(dirty);

        const used = new Set();
        contentDiv.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h => {
            if (!h.id) {
                h.id = slugify(h.textContent);
            }
            let base = h.id;
            let i = 1;
            while (used.has(h.id)) {
                h.id = `${base}-${i++}`;
            }
            used.add(h.id);
        });

        contentDiv.querySelectorAll('img').forEach(img => {
            if (!img.alt.trim()) {
                const nearbyText = img.parentElement?.textContent?.trim();
                const filename = decodeURIComponent(img.src.split('/').pop() || "illustration")
                    .replace(/\.[^.]+$/, '')
                    .replace(/[-_]+/g, ' ');
                img.alt = nearbyText || `${noteTitle}: ${filename}`;
            }
            img.style.display = 'block';
            img.style.maxWidth = '100%';
            img.style.height = 'auto';
            img.style.margin = '0 auto';
        });

        const tocEntries = [];
        tocEntries.push({ text: h1.textContent, level: 1, slug: h1.id });
        contentDiv.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach(h => {
            tocEntries.push({
                text: h.textContent,
                level: parseInt(h.tagName.charAt(1), 10),
                slug: h.id
            });
        });

        container.append(contentDiv);
        hydrateArtifacts(contentDiv, course);

        if (tocEntries.length) {
            const tocNav = document.createElement("nav");
            tocNav.className = "table-of-contents";
            const ul = document.createElement("ul");

            tocEntries.forEach(({ text, level, slug }) => {
                const li = document.createElement("li");
                li.style.marginLeft = `${(level - 1) * 16}px`;

                const a = document.createElement("a");
                a.href = `#${slug}`;
                a.textContent = text;
                a.addEventListener("click", e => {
                    e.preventDefault();
                    const target = document.getElementById(slug);
                    if (target) {
                        history.replaceState(null, '', `#${slug}`);
                        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        target.classList.add('toc-highlight');
                        setTimeout(() => target.classList.remove('toc-highlight'), 1200);
                    }
                });

                li.append(a);
                ul.append(li);
            });

            tocNav.append(ul);
            container.insertBefore(tocNav, contentDiv);
        }

        if (footnotes.length) {
            const fnSec = document.createElement("section");
            fnSec.className = "footnotes";
            const hr = document.createElement("hr");
            fnSec.appendChild(hr);

            const ol = document.createElement("ol");
            footnotes.forEach(({ label, text }) => {
                const li = document.createElement("li");
                li.id = `fn-${fnId(label)}`;
                const fnHtml = sanitize(marked.parseInline(text));
                li.innerHTML = fnHtml + ` <a href="#fnref-${fnId(label)}" class="footnote-back" aria-label="Back to text">↩</a>`;
                ol.appendChild(li);
            });
            fnSec.appendChild(ol);
            container.appendChild(fnSec);
        }

        contentDiv.querySelectorAll('table').forEach(table => {
            const wrapper = document.createElement('div');
            wrapper.className = 'table-wrapper';
            table.parentNode.insertBefore(wrapper, table);
            wrapper.appendChild(table);
        });

        function applyHighlight() {
            if (window.hljs) {
                container.querySelectorAll('pre code').forEach(b => hljs.highlightElement(b));
            }
        }

        /* MathJax 3 never line-breaks inline math, so a long inline formula pushed
           #note-content wider than the phone and the whole article scrolled
           sideways. Only the formulas wider than the column get a class that makes
           them scroll on their own; giving every inline formula overflow would move
           its baseline (an inline-block with overflow sets its baseline at the bottom
           edge) and misalign all the ordinary ones. Re-run on resize and rotation. */
        // The width a formula can actually use: the content box of its nearest
        // block ancestor, which inside a list item or blockquote is narrower than
        // the article.
        function blockWidth(el) {
            let a = el.parentElement;
            while (a && a !== container && getComputedStyle(a).display.startsWith('inline')) a = a.parentElement;
            const cs = getComputedStyle(a);
            return a.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        }
        function markWideInlineMath() {
            container.querySelectorAll('mjx-container:not([display="true"])').forEach(m => {
                m.classList.remove('mjx-wide-inline');
                if (m.getBoundingClientRect().width > blockWidth(m) + 0.5) m.classList.add('mjx-wide-inline');
            });
        }
        let wideTimer = null;
        window.addEventListener('resize', () => {
            clearTimeout(wideTimer);
            wideTimer = setTimeout(markWideInlineMath, 150);
        });

        if (window.MathJax && MathJax.typesetPromise) {
            MathJax.typesetPromise([container])
                .then(markWideInlineMath)
                .then(applyHighlight)
                .catch(err => {
                    console.error('MathJax typeset failed:', err);
                    applyHighlight();
                });
        } else {
            applyHighlight();
        }
        back.href = `course.html?id=${encodeURIComponent(course)}`;
    })
    .catch(err => {
        console.error(err);
        container.innerHTML = "<p>Could not load note.</p>";
    });

/* ---- artifact hydration ---- */
function currentArtifactTheme() {
  return document.documentElement.classList.contains("dark-mode") ? "dark" : "light";
}

const liveArtifactFrames = [];
const sharedLayerCache = new Map();
function fetchTextCached(path) {
  if (sharedLayerCache.has(path)) return sharedLayerCache.get(path);
  const p = fetch(path).then(r => (r.ok ? r.text() : null)).catch(() => null);
  sharedLayerCache.set(path, p);
  return p;
}
// Prefer a precompiled `.js` (built by `npm run build:artifacts`) over the raw
// `.jsx`; returns { code, compiled }. compiled=true means Babel can be skipped.
const moduleCache = new Map();
function fetchModuleCached(jsxPath) {
  if (moduleCache.has(jsxPath)) return moduleCache.get(jsxPath);
  const jsPath = jsxPath.replace(/\.jsx$/, ".js");
  const p = fetch(jsPath)
    .then(r => (r.ok ? r.text().then(code => ({ code, compiled: true })) : null))
    .then(res => res || fetch(jsxPath).then(r => (r.ok ? r.text().then(code => ({ code, compiled: false })) : null)))
    .catch(() => null);
  moduleCache.set(jsxPath, p);
  return p;
}
async function gatherSharedLayers(course) {
  const [globalCss, courseCss, globalKit, courseKit, seqOrder, courseLogic] = await Promise.all([
    fetchTextCached("/notes/artifacts/theme.css"),
    fetchTextCached(`/notes/courses/${course}/demos/_shared.css`),
    fetchModuleCached("/notes/artifacts/kit.jsx"),
    fetchModuleCached(`/notes/courses/${course}/demos/_kit.jsx`),
    fetchTextCached("/notes/js/seq-order-logic.mjs"),
    fetchTextCached(`/notes/courses/${course}/demos/_logic.mjs`)
  ]);
  const css = [globalCss, courseCss].filter(Boolean);
  const modules = {};
  let compiled = true;
  if (globalKit) { modules["@kit"] = globalKit.code; compiled = compiled && globalKit.compiled; }
  if (courseKit) { modules["@course"] = courseKit.code; compiled = compiled && courseKit.compiled; }
  // plain-JS shared logic; already "compiled" (no JSX), so it never forces Babel.
  if (seqOrder) { modules["@course/seq-order"] = seqOrder; }
  // Per-course pure logic, same contract: plain ESM, node-testable, no JSX.
  if (courseLogic) { modules["@course/logic"] = courseLogic; }
  return { css, modules, compiled };
}

function renderArtifactError(mount, message) {
  mount.classList.add("ready");
  mount.innerHTML = "";
  const card = document.createElement("div");
  card.className = "artifact-error";
  card.textContent = "Artifact error: " + message;
  mount.appendChild(card);
}

async function setupArtifact(mount, course) {
  const entry = artifactStore[+mount.dataset.artifactIndex];
  let code, codeCompiled = false;
  try {
    if (entry.src) {
      const jsxPath = ArtifactUtils.resolveArtifactSrc(course, entry.src);
      const m = await fetchModuleCached(jsxPath);
      if (!m) throw new Error("Could not load " + jsxPath);
      code = m.code; codeCompiled = m.compiled;
    } else {
      code = entry.code;   // inline blocks are always raw JSX
    }
  } catch (err) { renderArtifactError(mount, err.message); return; }

  code = ArtifactUtils.ensureDefaultExport(code);
  const { css, modules, compiled } = await gatherSharedLayers(course);
  const precompiled = codeCompiled && compiled;   // skip Babel only if every piece is JS

  const specs = new Set(ArtifactUtils.scanBareSpecifiers(code));
  Object.keys(modules).forEach(k => ArtifactUtils.scanBareSpecifiers(modules[k]).forEach(s => specs.add(s)));
  const libImports = ArtifactUtils.buildLibImports(Array.from(specs));

  const id = "art-" + mount.dataset.artifactIndex + "-" + Math.random().toString(36).slice(2);
  const iframe = document.createElement("iframe");
  iframe.className = "artifact-frame";
  iframe.title = "Interactive artifact";
  iframe.setAttribute("sandbox", "allow-scripts");
  iframe.setAttribute("scrolling", "no");
  iframe.src = "/notes/artifact-host.html";

  let mathConfig;
  if (entry.math) {
    mathConfig = await fetchTextCached("/js/mathjax.js");
  }

  const payload = { source: "note", type: "artifact:init", id, code, css, modules, libImports, theme: currentArtifactTheme(), precompiled, math: entry.math, mathConfig };

  window.addEventListener("message", e => {
    const d = e.data || {};
    if (e.source !== iframe.contentWindow) return;
    if (d.type === "artifact:hostready") iframe.contentWindow.postMessage(payload, "*");
    else if (d.id !== id) return;
    else if (d.type === "artifact:ready") {
      mount.classList.add("ready");
      if (d.title) {
        const block = mount.closest(".artifact-block");
        const titleEl = block && block.querySelector(".artifact-bar__title");
        if (titleEl) titleEl.textContent = d.title;
      }
    }
    else if (d.type === "artifact:height") iframe.style.height = d.px + "px";
    else if (d.type === "artifact:error") mount.classList.add("ready");
  });

  mount.appendChild(iframe);
  liveArtifactFrames.push({ id, iframe });
}

/* Warm up the CDN origins the artifact iframes pull from (Babel on jsdelivr,
   React on esm.sh) as soon as we know a note has artifacts — this overlaps the
   DNS/TLS handshake with the rest of the page so the first iframe's downloads
   start sooner. (Resource hints aren't subject to the page CSP.) */
let cdnsWarmed = false;
function warmArtifactCDNs() {
  if (cdnsWarmed) return;
  cdnsWarmed = true;
  const hint = (rel, href, cors) => {
    const l = document.createElement("link");
    l.rel = rel; l.href = href;
    if (cors) l.crossOrigin = "anonymous";
    document.head.appendChild(l);
  };
  hint("dns-prefetch", "https://cdn.jsdelivr.net");
  hint("dns-prefetch", "https://esm.sh");
  hint("preconnect", "https://cdn.jsdelivr.net");   // Babel (classic script)
  hint("preconnect", "https://esm.sh", true);       // React (ES modules → CORS)
}

function hydrateArtifacts(root, course) {
  const mounts = root.querySelectorAll(".artifact-mount");
  mounts.forEach(m => { m.innerHTML = '<div class="artifact-spinner" role="status" aria-label="Loading demo"></div>'; });
  // clicking an artifact's bar folds/unfolds the whole demo (all start expanded)
  root.querySelectorAll(".artifact-bar").forEach(bar => {
    bar.addEventListener("click", () => {
      const block = bar.closest(".artifact-block");
      if (!block) return;
      const collapsed = block.classList.toggle("artifact-block--collapsed");
      bar.setAttribute("aria-expanded", String(!collapsed));
    });
  });
  if (!mounts.length) return;
  warmArtifactCDNs();
  if (!("IntersectionObserver" in window)) { mounts.forEach(m => setupArtifact(m, course)); return; }
  // start loading ~a screen early so demos are ready by the time they scroll in
  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach(en => { if (en.isIntersecting) { obs.unobserve(en.target); setupArtifact(en.target, course); } });
  }, { rootMargin: "800px 0px" });
  mounts.forEach(m => io.observe(m));
}

/* Re-theme live artifacts whenever the page's dark-mode class changes.
   Watching the <html> class directly is robust regardless of how the theme
   toggle is wired (it doesn't depend on the window.onThemeChange chain, and
   so leaves the page's own hljs theme handler untouched). */
function postThemeToFrames(theme) {
  liveArtifactFrames.forEach(f => {
    if (f.iframe.contentWindow) {
      f.iframe.contentWindow.postMessage({ source: "note", type: "artifact:theme", theme }, "*");
    }
  });
}
let lastArtifactTheme = currentArtifactTheme();
new MutationObserver(() => {
  const t = currentArtifactTheme();
  if (t !== lastArtifactTheme) { lastArtifactTheme = t; postThemeToFrames(t); }
}).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

/* NOTE: there used to be a `marked.use({ tokenizer: { em, strong } })` override here,
   meant to stop `_underscores_` from italicizing. It never did anything: marked merged
   those two tokenizers into a single `emStrong` back in v2, so the override silently
   matched no hook. Once marked v12 added strict validation of `use()`, the same dead
   code started THROWING ("tokenizer 'em' does not exist"), which killed this module
   before the artifact mounts were wired — every demo on every note went blank. Removed.
   Underscores are already safe without it: CommonMark forbids intra-word `_` emphasis,
   so `foo_bar` and `__init__` render literally. */
