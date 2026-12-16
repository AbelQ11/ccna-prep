(function () {
  var CCNA = window.CCNA;
  var u = CCNA.util;
  var TPS = CCNA.LABS;
  var SCENARIO_KEY = "ccna350-lab-scenario";
  var STATES_KEY = "ccna350-lab-states";
  var T0 = { k: 0, i: 0, log: "", h: [], hi: 0 };
  var root;

  function initialLog() {
    return "Simulated Cisco IOS terminal. Type commands one at a time (abbreviations accepted; press Tab to auto-complete).\n";
  }

  function readStates() {
    var states = u.LS.get(STATES_KEY, {});
    return states && typeof states === "object" && !Array.isArray(states) ? states : {};
  }

  function writeStates(states) {
    u.LS.set(STATES_KEY, states);
  }

  function loadStateFor(k) {
    var states = readStates();
    var s = states[String(k)];
    var maxSteps = TPS[k].s.length;
    if (s && typeof s.i === "number" && s.i >= 0 && s.i <= maxSteps && typeof s.log === "string") {
      return {
        i: s.i,
        log: s.log,
        h: Array.isArray(s.h) ? s.h.map(String) : []
      };
    }
    return { i: 0, log: initialLog(), h: [] };
  }

  function saveCurrentState() {
    if (!T0 || typeof T0.k !== "number" || !TPS[T0.k]) return;
    var states = readStates();
    states[String(T0.k)] = {
      i: T0.i,
      log: T0.log,
      h: T0.h.slice()
    };
    writeStates(states);
  }

  function clearState(k) {
    var states = readStates();
    delete states[String(k)];
    writeStates(states);
  }

  function tpReset(k, clear) {
    if (clear) clearState(k);
    u.LS.set(SCENARIO_KEY, k);
    var state = loadStateFor(k);
    T0 = {
      k: k,
      i: state.i,
      log: state.log,
      h: state.h,
      hi: state.h.length
    };
  }

  function tp() {
    var S = TPS[T0.k], ST = S.s, done = T0.i >= ST.length;

    root.innerHTML = '<div class="card"><label>Scenario <select id="tk">' +
      TPS.map(function (x, k) {
        return '<option value="' + k + '">' + (k + 1) + '. ' + u.esc(x.t) + '</option>';
      }).join("") +
      '</select></label><p class="mu">' + u.esc(S.d) + '</p><div class="mu">Step ' +
      Math.min(T0.i + 1, ST.length) + ' / ' + ST.length + '</div><ol>' +
      ST.map(function (s, k) {
        return '<li class="' + (k < T0.i ? "d" : k === T0.i ? "c" : "") + '">' +
          (k < T0.i ? "✔ " : "") + u.esc(s[1]) + "</li>";
      }).join("") + '</ol></div><div class="term" id="tm">' + u.esc(T0.log) + '</div>' +
      (done
        ? '<div class="v ok">Lab completed!</div><p class="row"><button class="btn" id="rs">Restart</button>' +
          (T0.k + 1 < TPS.length ? '<button class="btn ghost" id="nxt">Next lab</button>' : '') + '</p>'
        : '<div class="row" style="margin-top:8px"><span class="mono" id="pr">' + u.esc(ST[T0.i][0]) +
          '</span><input id="cm" placeholder="Type the IOS command (Tab to auto-complete)" autocomplete="off" autocapitalize="off" spellcheck="false">' +
          '<button class="btn" id="ok">Validate</button><button class="btn ghost" id="hn">Hint</button></div>');

    u.$("tk").value = T0.k;
    u.$("tk").onchange = function () {
      saveCurrentState();
      tpReset(+this.value);
      tp();
    };
    var tm = u.$("tm");
    tm.scrollTop = tm.scrollHeight;
    if (done) {
      u.$("rs").onclick = function () {
        tpReset(T0.k, true);
        tp();
      };
      if (u.$("nxt")) u.$("nxt").onclick = function () {
        saveCurrentState();
        tpReset(T0.k + 1);
        tp();
      };
      return;
    }

    u.$("cm").focus({ preventScroll: true });
    function run() {
      var v = u.$("cm").value.trim().replace(/\s+/g, " ");
      if (!v) return;
      var s = ST[T0.i];
      T0.log += s[0] + v + "\n";
      T0.h.push(v);
      T0.hi = T0.h.length;
      if (s[2].test(v)) {
        T0.i++;
        if (s[4]) T0.log += s[4] + "\n";
      } else {
        T0.log += "% Incorrect command for this step: " + s[1] + "\n";
      }
      saveCurrentState();
      tp();
    }
    function completeInput() {
      var inp = u.$("cm");
      if (!inp) return;
      var value = inp.value;
      if (!value.trim()) return;
      var expected = ST[T0.i][3].split(/\s+/);
      var hasTrailing = /\s$/.test(value);
      var tokens = value.trim().split(/\s+/);
      var idx = hasTrailing ? tokens.length : tokens.length - 1;
      var current = (!hasTrailing && tokens.length) ? tokens[tokens.length - 1] : "";

      function startsWith(typed, candidate) {
        return candidate.toLowerCase().indexOf(typed.toLowerCase()) === 0;
      }

      var candidate = null;
      if (idx < expected.length) {
        var prevOk = true;
        for (var j = 0; j < idx; j++) {
          if (!tokens[j] || !startsWith(tokens[j], expected[j])) { prevOk = false; break; }
        }
        if (prevOk && startsWith(current, expected[idx])) candidate = expected[idx];
      }

      if (!candidate) {
        var vocab = [];
        TPS.forEach(function (lab) {
          lab.s.forEach(function (step) {
            step[3].split(/\s+/).forEach(function (w) {
              if (vocab.indexOf(w) < 0) vocab.push(w);
            });
          });
        });
        var matches = vocab.filter(function (w) { return startsWith(current, w); });
        if (!matches.length) return;
        if (matches.length === 1) {
          candidate = matches[0];
        } else {
          var cp = matches[0];
          matches.forEach(function (w) {
            while (cp.length > current.length && !startsWith(cp, w)) cp = cp.slice(0, -1);
          });
          if (cp.length <= current.length) return;
          candidate = cp;
        }
      }

      if (hasTrailing) tokens.push(candidate);
      else tokens[tokens.length - 1] = candidate;
      var trailing = (idx < expected.length - 1 && candidate === expected[idx]);
      inp.value = tokens.join(" ") + (trailing ? " " : "");
      var pos = inp.value.length;
      try { inp.setSelectionRange(pos, pos); } catch (err) {}
    }

    u.$("ok").onclick = run;
    u.$("cm").onkeydown = function (e) {
      if (e.key === "Tab") {
        e.preventDefault();
        completeInput();
      } else if (e.key === "Enter") run();
      else if (e.key === "ArrowUp" && T0.hi > 0) {
        T0.hi--;
        this.value = T0.h[T0.hi];
        e.preventDefault();
      } else if (e.key === "ArrowDown" && T0.hi < T0.h.length) {
        T0.hi++;
        this.value = T0.h[T0.hi] || "";
        e.preventDefault();
      }
    };
    u.$("hn").onclick = function () {
      T0.log += "Hint: " + ST[T0.i][3] + "\n";
      saveCurrentState();
      tp();
    };
  }

  CCNA.labs = {
    init: function (el) {
      root = el;
      var saved = u.LS.get(SCENARIO_KEY, 0);
      var k = typeof saved === "number" ? saved : parseInt(saved, 10);
      if (isNaN(k) || k < 0 || k >= TPS.length) k = 0;
      tpReset(k);
      tp();
      window.addEventListener("beforeunload", saveCurrentState);
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) saveCurrentState();
      });
    }
  };
})();
