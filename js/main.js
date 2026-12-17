(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");
  var GH_USER = "sohan2503001";

  /* ---------- theme (dark by default) ---------- */
  var themeBtn = document.getElementById("theme-toggle");
  function syncThemeLabel() {
    if (themeBtn) themeBtn.setAttribute("aria-label", root.dataset.theme === "light" ? "Switch to dark mode" : "Switch to light mode");
  }
  syncThemeLabel();
  if (themeBtn) themeBtn.addEventListener("click", function () {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) { /* storage blocked */ }
    syncThemeLabel();
  });

  /* ---------- mobile menu ---------- */
  var menuBtn = document.getElementById("menu-toggle");
  var navList = document.getElementById("nav-links");
  function setMenu(open) {
    if (!menuBtn || !navList) return;
    navList.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  if (menuBtn) {
    menuBtn.addEventListener("click", function () { setMenu(!navList.classList.contains("open")); });
    navList.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".nav")) setMenu(false); });
  }

  /* ---------- nav background on scroll ---------- */
  var nav = document.getElementById("nav");
  function onScroll() { if (nav) nav.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var hasIO = "IntersectionObserver" in window;

  /* ---------- active nav link ---------- */
  var links = document.querySelectorAll(".nav-links a");
  if (hasIO && links.length) {
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove("active"); a.removeAttribute("aria-current"); });
        var link = byId[entry.target.id];
        if (link) { link.classList.add("active"); link.setAttribute("aria-current", "true"); }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach(function (s) { spy.observe(s); });
  }

  /* ---------- reveal on scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if (hasIO) {
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("in"); revealer.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { revealer.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- card spotlight (pointer devices only) ---------- */
  if (window.matchMedia("(hover: hover)").matches) {
    document.addEventListener("pointermove", function (e) {
      var card = e.target.closest && e.target.closest(".card");
      if (!card) return;
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });
  }

  /* ---------- skill icons (decorative; removed if the CDN fails) ---------- */
  document.querySelectorAll(".chips li[data-icon]").forEach(function (li) {
    var img = document.createElement("img");
    img.src = "https://cdn.simpleicons.org/" + li.dataset.icon + "/a1a1aa";
    img.alt = "";
    img.width = 14;
    img.height = 14;
    img.loading = "lazy";
    img.onerror = function () { img.remove(); };
    li.prepend(img);
  });

  /* ---------- footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- GitHub (live data, cached; static HTML stays if the API fails) ---------- */
  var LANG_COLORS = {
    JavaScript: "#f1e05a", TypeScript: "#3178c6", Python: "#3572A5", Java: "#b07219", HTML: "#e34c26",
    CSS: "#663399", Kotlin: "#A97BFF", Lua: "#000080", "C++": "#f34b7d", C: "#555555", Go: "#00ADD8", Shell: "#89e051"
  };

  function getJSON(url) {
    var key = "gh:" + url;
    try {
      var cached = JSON.parse(sessionStorage.getItem(key) || "null");
      if (cached && Date.now() - cached.t < 3600e3) return Promise.resolve(cached.d);
    } catch (e) { /* ignore bad cache */ }
    return fetch(url, { headers: { Accept: "application/vnd.github+json" } }).then(function (res) {
      if (!res.ok) throw new Error("GitHub API " + res.status);
      return res.json();
    }).then(function (data) {
      try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: data })); } catch (e) { /* quota */ }
      return data;
    });
  }

  function el(tag, text) { var n = document.createElement(tag); if (text != null) n.textContent = text; return n; }

  if (document.getElementById("github") && window.fetch) {
    getJSON("https://api.github.com/users/" + GH_USER).then(function (u) {
      document.getElementById("gh-repos").textContent = u.public_repos;
      document.getElementById("gh-followers").textContent = u.followers;
      if (u.avatar_url) document.getElementById("gh-avatar").src = u.avatar_url + "&s=112";
    }).catch(function () { /* keep placeholders */ });

    getJSON("https://api.github.com/users/" + GH_USER + "/repos?per_page=100&sort=pushed").then(function (repos) {
      var own = repos.filter(function (r) { return !r.fork && r.name !== GH_USER; });

      // Language mix by repository count (the unauthenticated API gives one primary language per repo).
      var counts = {};
      own.forEach(function (r) { if (r.language) counts[r.language] = (counts[r.language] || 0) + 1; });
      var langs = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
      var total = langs.reduce(function (s, l) { return s + counts[l]; }, 0);
      var bar = document.getElementById("gh-lang-bar");
      var legend = document.getElementById("gh-lang-legend");
      langs.slice(0, 6).forEach(function (l) {
        var color = LANG_COLORS[l] || "#8b8b8b";
        var pct = Math.round(counts[l] / total * 100);
        var seg = el("span");
        seg.style.width = (counts[l] / total * 100) + "%";
        seg.style.background = color;
        seg.title = l + " " + pct + "%";
        bar.appendChild(seg);
        var li = el("li");
        var dot = el("i");
        dot.style.background = color;
        li.appendChild(dot);
        li.appendChild(document.createTextNode(l + " " + pct + "%"));
        legend.appendChild(li);
      });

      var list = document.getElementById("gh-repo-list");
      var top = own.slice(0, 6);
      if (!top.length) return;
      list.textContent = "";
      top.forEach(function (r) {
        var a = el("a");
        a.href = r.html_url;
        a.target = "_blank";
        a.rel = "noopener";
        a.appendChild(el("strong", r.name));
        if (r.description) a.appendChild(el("em", r.description));
        a.appendChild(el("span", [r.language, r.stargazers_count ? "★ " + r.stargazers_count : ""].filter(Boolean).join(" · ") || "—"));
        var li = el("li");
        li.appendChild(a);
        list.appendChild(li);
      });
    }).catch(function () { /* static fallback list remains */ });
  }
})();
