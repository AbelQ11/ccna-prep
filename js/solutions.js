(function () {
  var CCNA = window.CCNA;
  var u = CCNA.util;
  var L = CCNA.LABS;
  var OPEN_KEY = "ccna350-solutions-open";

  function resultFor(lab, i) {
    var s = lab.s[i];
    if (s[4]) {
      return '<pre class="out">' + u.esc(s[4]) + '</pre>';
    }
    if (i === lab.s.length - 1) {
      return '<span class="mu">Lab completed.</span>';
    }
    var nextPrompt = lab.s[i + 1][0];
    if (nextPrompt && nextPrompt !== s[0]) {
      return '<span class="mu">Accepted — next prompt: </span><code class="cmd">' +
        u.esc(nextPrompt) + '</code>';
    }
    return '<span class="mu">Command accepted.</span>';
  }

  CCNA.solutions = {
    init: function (el) {
      var savedOpen = u.LS.get(OPEN_KEY, []);
      if (!Array.isArray(savedOpen)) savedOpen = [];

      var total = L.reduce(function (a, x) { return a + x.s.length; }, 0);
      var html = '<div class="card"><p><b>' + L.length + '</b> labs · <b>' + total +
        '</b> commands.</p>' +
        '<p class="mu">Complete worked solutions for every TP: the exact IOS command expected at each step and the resulting prompt or console output.</p>' +
        '<p class="row"><button class="btn ghost" id="open-all">Expand all</button>' +
        '<button class="btn ghost" id="close-all">Collapse all</button></p></div>';

      html += L.map(function (lab, li) {
        var rows = lab.s.map(function (s, i) {
          return '<tr><td>' + (i + 1) + '</td><td>' + u.esc(s[1]) +
            '</td><td><span class="mu">' + u.esc(s[0]) + '</span><br><code class="cmd">' +
            u.esc(s[3]) + '</code></td><td>' + resultFor(lab, i) + '</td></tr>';
        }).join("");
        var isOpen = savedOpen.indexOf(li) >= 0 ? " open" : "";
        return '<details class="card lab-solution" data-lab="' + li + '"' + isOpen +
          '><summary>' + (li + 1) + '. ' + u.esc(lab.t) + ' <span class="mu">· ' +
          lab.s.length + ' steps</span></summary>' +
          '<p class="mu">' + u.esc(lab.d) + '</p>' +
          '<div class="scroll"><table><thead><tr><th>#</th><th>Task</th><th>Command</th><th>Result</th></tr></thead><tbody>' +
          rows + '</tbody></table></div></details>';
      }).join("");

      el.innerHTML = html;

      var panels = el.querySelectorAll("details.lab-solution");
      function saveOpen() {
        var openIds = [];
        panels.forEach(function (d) {
          if (d.open) openIds.push(+d.dataset.lab);
        });
        u.LS.set(OPEN_KEY, openIds);
      }

      panels.forEach(function (d) {
        d.addEventListener("toggle", saveOpen);
      });

      u.$("open-all").onclick = function () {
        panels.forEach(function (d) { d.open = true; });
        saveOpen();
      };
      u.$("close-all").onclick = function () {
        panels.forEach(function (d) { d.open = false; });
        saveOpen();
      };
    }
  };
})();
