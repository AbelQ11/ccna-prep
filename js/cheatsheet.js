(function () {
  var CCNA = window.CCNA;
  var u = CCNA.util;
  var MEMO = CCNA.MEMO;
  var SAVE_KEY = "ccna350-cheat-position";
  var cats;
  var activeCat = 0;
  var saveTimer = null;
  var suppressSave = false;

  function topbar() { return document.querySelector(".topbar"); }

  function setActiveChip(k) {
    if (!cats) return;
    cats.querySelectorAll("a[data-m]").forEach(function (a) {
      a.classList.toggle("on", +a.dataset.m === k);
    });
  }

  function scrollToCategory(k, smooth) {
    var el = u.$("mm" + k);
    if (!el) return;
    var bar = topbar();
    var offset = bar ? bar.offsetHeight + 10 : 10;
    var y = el.getBoundingClientRect().top + window.pageYOffset - offset;
    window.scrollTo({ top: Math.max(0, y), behavior: smooth === false ? "auto" : "smooth" });
    activeCat = +k;
    setActiveChip(activeCat);
  }

  function findActiveCat() {
    var bar = topbar();
    var threshold = (bar ? bar.offsetHeight : 0) + 40;
    var idx = 0;
    for (var i = 0; i < MEMO.length; i++) {
      var el = u.$("mm" + i);
      if (!el) continue;
      if (el.getBoundingClientRect().top <= threshold) idx = i;
    }
    return idx;
  }

  function savePosition() {
    u.LS.set(SAVE_KEY, {
      y: Math.round(window.pageYOffset || 0),
      cat: activeCat,
      ts: Date.now()
    });
  }

  function onScroll() {
    activeCat = findActiveCat();
    setActiveChip(activeCat);
    if (suppressSave) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(savePosition, 120);
  }

  function showResumeToast(k) {
    var old = document.querySelector(".resume-toast");
    if (old) old.remove();
    var div = document.createElement("div");
    div.className = "toast resume-toast";
    div.innerHTML = '<span>Resumed where you left off: <b>' + u.esc(MEMO[k][0]) + '</b></span>' +
      '<button class="btn ghost" id="resume-top">Back to top</button>' +
      '<button class="btn ghost" id="resume-close" aria-label="Dismiss">×</button>';
    document.body.appendChild(div);
    div.querySelector("#resume-top").onclick = function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
      div.remove();
    };
    div.querySelector("#resume-close").onclick = function () { div.remove(); };
    setTimeout(function () { if (div.parentNode) div.remove(); }, 8000);
  }

  CCNA.cheatsheet = {
    init: function (el) {
      cats = u.$("cheat-cats");

      if (cats) {
        cats.hidden = false;
        cats.innerHTML = '<div class="chips">' +
          MEMO.map(function (m, k) {
            return '<a href="#mm' + k + '" data-m="' + k + '">' + u.esc(m[0]) + '</a>';
          }).join("") + '</div>';
      }

      el.innerHTML = MEMO.map(function (m, k) {
        return '<div class="card" id="mm' + k + '"><h2>' + u.esc(m[0]) + '</h2>' + m[1] + '</div>';
      }).join("");

      document.querySelectorAll("#cheat-cats [data-m]").forEach(function (a) {
        a.onclick = function (e) {
          e.preventDefault();
          scrollToCategory(a.dataset.m);
        };
      });

      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("beforeunload", savePosition);
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) savePosition();
      });

      var hasHash = location.hash && /^#mm\d+$/.test(location.hash);
      var saved = u.LS.get(SAVE_KEY, null);

      if (hasHash) {
        var k = +location.hash.slice(3);
        activeCat = k;
        setActiveChip(k);
        setTimeout(function () { scrollToCategory(k, false); }, 0);
      } else if (saved && typeof saved.y === "number" && saved.y > 40) {
        suppressSave = true;
        setTimeout(function () {
          window.scrollTo(0, saved.y);
          activeCat = findActiveCat();
          setActiveChip(activeCat);
          suppressSave = false;
          showResumeToast(activeCat);
          savePosition();
        }, 0);
      } else {
        setActiveChip(0);
        savePosition();
      }
    }
  };
})();
