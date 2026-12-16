(function () {
  window.CCNA = window.CCNA || {};
  var CCNA = window.CCNA;

  CCNA.util = {
    $: function (id) { return document.getElementById(id); },

    esc: function (s) {
      var d = document.createElement("div");
      d.textContent = String(s);
      return d.innerHTML;
    },

    LS: {
      get: function (k, d) {
        try {
          var v = localStorage.getItem(k);
          return v ? JSON.parse(v) : d;
        } catch (e) { return d; }
      },
      set: function (k, v) {
        try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
      }
    },

    shuffle: function (a) {
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    },

    pct: function (a, b) { return b ? Math.round(100 * a / b) : 0; },

    rnd: function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); },

    i2s: function (n) { return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join("."); },

    s2i: function (s) {
      var p = String(s).trim().split(".");
      if (p.length !== 4) return null;
      var n = 0;
      for (var i = 0; i < 4; i++) {
        if (!/^\d{1,3}$/.test(p[i]) || +p[i] > 255) return null;
        n = n * 256 + (+p[i]);
      }
      return n;
    },

    mk: function (p) { return p ? (0xFFFFFFFF << (32 - p)) >>> 0 : 0; },

    b8: function (n) { return ("00000000" + n.toString(2)).slice(-8); },

    tbl: function (h, r) {
      return '<div class="scroll"><table><thead><tr>' +
        h.map(function (x) { return "<th>" + x + "</th>"; }).join("") +
        '</tr></thead><tbody>' +
        r.map(function (l) {
          return "<tr>" + l.map(function (x) { return "<td>" + x + "</td>"; }).join("") + "</tr>";
        }).join("") +
        '</tbody></table></div>';
    }
  };
})();
