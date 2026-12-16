(function () {
  var CCNA = window.CCNA;
  var u = CCNA.util;
  var B = CCNA.QUESTIONS;
  var ERR = u.LS.get("ccna350-err", {});
  var STAT = u.LS.get("ccna350-stat", {});
  var G = { list: [], i: 0, sc: 0, ans: false, miss: [], th: {} };
  var root;

  function saveQ() {
    u.LS.set("ccna350-err", ERR);
    u.LS.set("ccna350-stat", STAT);
  }

  function themes() {
    var ds = [];
    B.forEach(function (x) { if (ds.indexOf(x.d) < 0) ds.push(x.d); });
    return ds;
  }

  function menu() {
    var ds = themes();
    var ne = B.filter(function (x) { return ERR[x.q]; }).length;
    var st = ds.map(function (d) {
      var s = STAT[d] || [0, 0];
      var p = u.pct(s[0], s[1]);
      return '<div class="th"><span>' + u.esc(d) + '</span><span class="mu">' +
        (s[1] ? p + '% over ' + s[1] : 'not attempted yet') +
        '</span></div><div class="bar"><i style="width:' + p + '%;background:' +
        (s[1] ? (p >= 82 ? "var(--ok)" : p >= 60 ? "var(--ac)" : "var(--ko)") : "var(--bd)") +
        '"></i></div>';
    }).join("");

    root.innerHTML = '<div class="card"><p><b>' + B.length + '</b> questions in the bank.</p>' +
      '<div class="row"><label>Domain <select id="fd"><option value="">All</option>' +
      ds.map(function (d) { return "<option>" + u.esc(d) + "</option>"; }).join("") +
      '</select></label>' +
      '<label>Number <input id="fn" type="number" min="1" value="20" style="width:80px;font-family:inherit"></label>' +
      '<label>Questions <select id="fm"><option value="all">All</option><option value="err">My mistakes (' + ne + ')</option></select></label></div>' +
      '<p><button class="btn" id="go">Start</button> <span id="gm" class="mu"></span></p>' +
      '<p class="mu">Shortcuts: keys 1 to 4 to answer, Enter for the next question.</p></div>' +
      '<div class="card"><p><b>My score by domain</b></p>' + st +
      '<p><button class="btn ghost" id="rz">Reset statistics</button></p></div>';

    u.$("go").onclick = function () {
      var d = u.$("fd").value;
      var n = Math.max(1, +u.$("fn").value || 20);
      var m = u.$("fm").value;
      var l = B.filter(function (x) { return (!d || x.d === d) && (m !== "err" || ERR[x.q]); });
      if (!l.length) {
        u.$("gm").textContent = m === "err" ? "No mistakes recorded for this selection." : "No questions found.";
        return;
      }
      start(u.shuffle(l.slice()).slice(0, n));
    };

    u.$("rz").onclick = function () {
      if (this.dataset.c) {
        STAT = {}; ERR = {}; saveQ(); menu();
      } else {
        this.dataset.c = 1;
        this.textContent = "Confirm reset (stats and mistakes)";
      }
    };
  }

  function start(l) {
    G.list = l; G.i = 0; G.sc = 0; G.miss = []; G.th = {};
    show();
  }

  function show() {
    if (G.i >= G.list.length) {
      var p = u.pct(G.sc, G.list.length);
      var th = Object.keys(G.th).map(function (d) {
        var s = G.th[d];
        return '<div class="th"><span>' + u.esc(d) + '</span><span class="mu">' + s[0] + ' / ' + s[1] + '</span></div>';
      }).join("");
      root.innerHTML = '<div class="card"><h2>Result: ' + G.sc + ' / ' + G.list.length + ' (' + p + '%)</h2>' +
        '<p class="mu">' + (p >= 82 ? "Excellent, above the 82% target." : "Review the questions you missed below and try again.") + '</p>' + th +
        '<p class="row"><button class="btn" id="re">New quiz</button>' +
        (G.miss.length ? '<button class="btn ghost" id="rm">Retry the ' + G.miss.length + ' missed</button>' : '') +
        '</p></div>' +
        (G.miss.length ? '<div class="card"><p><b>To review</b></p>' +
          G.miss.map(function (x) {
            return '<div class="mi"><b>' + u.esc(x.q) + '</b><br><span class="okt">✔ ' +
              u.esc(x.o[x.a]) + '</span><span class="ex">' + u.esc(x.e[x.a]) + '</span></div>';
          }).join("") + '</div>' : '');
      u.$("re").onclick = menu;
      if (u.$("rm")) u.$("rm").onclick = function () { start(u.shuffle(G.miss.slice())); };
      return;
    }

    var x = G.list[G.i];
    var ord = u.shuffle(x.o.map(function (_, k) { return k; }));
    G.ans = false;
    root.innerHTML = '<div class="card"><div class="mu">Question ' + (G.i + 1) + ' / ' + G.list.length +
      ' · ' + u.esc(x.d) + ' · Score ' + G.sc + '</div><div class="bar"><i style="width:' +
      (100 * G.i / G.list.length) + '%"></i></div><p><b>' + u.esc(x.q) + '</b></p><div id="os">' +
      ord.map(function (k, n) {
        return '<button class="opt" data-k="' + k + '"><span class="kb">' + (n + 1) + '</span>' +
          u.esc(x.o[k]) + '<span class="ex" hidden></span></button>';
      }).join("") + '</div><div id="fb"></div><p><button class="btn ghost" id="qt">Stop quiz</button></p></div>';

    u.$("qt").onclick = function () {
      G.list = G.list.slice(0, G.i + (G.ans ? 1 : 0));
      G.i = G.list.length;
      show();
    };

    document.querySelectorAll(".opt").forEach(function (b) {
      b.onclick = function () {
        if (G.ans) return;
        G.ans = true;
        var k = +b.dataset.k;
        var good = k === x.a;
        var s = STAT[x.d] || [0, 0]; s[1]++;
        var t = G.th[x.d] || [0, 0]; t[1]++;
        if (good) { G.sc++; s[0]++; t[0]++; delete ERR[x.q]; }
        else { ERR[x.q] = 1; G.miss.push(x); }
        STAT[x.d] = s; G.th[x.d] = t; saveQ();
        document.querySelectorAll(".opt").forEach(function (o) {
          var j = +o.dataset.k;
          var e = o.querySelector(".ex");
          o.disabled = true;
          e.hidden = false;
          e.textContent = (j === x.a ? "✔ Correct: " : "✘ Incorrect: ") + x.e[j];
          if (j === x.a) o.classList.add("ok");
          else if (j === k) o.classList.add("ko");
        });
        u.$("fb").innerHTML = '<div class="v ' + (good ? "ok" : "ko") + '">' +
          (good ? "Correct answer!" : "Wrong answer. The correct answer was: " + u.esc(x.o[x.a])) +
          '</div><button class="btn" id="nx">' + (G.i + 1 < G.list.length ? "Next" : "See result") + '</button>';
        u.$("nx").onclick = function () { G.i++; show(); };
        u.$("nx").focus();
      };
    });
  }

  document.addEventListener("keydown", function (e) {
    if (!root || root.hidden || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    var os = document.querySelectorAll("#os .opt");
    if (!os.length) return;
    if (!G.ans && /^[1-4]$/.test(e.key) && os[+e.key - 1]) {
      os[+e.key - 1].click();
      e.preventDefault();
    } else if (G.ans && e.key === "Enter" && u.$("nx") && document.activeElement !== u.$("nx")) {
      u.$("nx").click();
      e.preventDefault();
    }
  });

  CCNA.quiz = {
    init: function (el) {
      root = el;
      menu();
    }
  };
})();
