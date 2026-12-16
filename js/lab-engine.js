(function () {
  var CCNA = window.CCNA;
  var u = CCNA.util;
  var TPS = CCNA.LABS;
  var SCENARIO_KEY = "ccna350-lab-scenario";
  var STATES_KEY = "ccna350-lab-states";
  var T0 = { k: 0, i: 0, log: "", h: [], hi: 0 };
  var root;
  var VOCAB = null;

  function initialLog() {
    return "Simulated Cisco IOS terminal. Type commands one at a time (abbreviations accepted; Tab = auto-complete, ? = help, Ctrl+C = cancel).\n";
  }

  function getVocab() {
    if (VOCAB) return VOCAB;
    VOCAB = [];
    TPS.forEach(function (lab) {
      lab.s.forEach(function (step) {
        step[3].split(/\s+/).forEach(function (w) {
          if (VOCAB.indexOf(w) < 0) VOCAB.push(w);
        });
      });
    });
    return VOCAB;
  }

  function renderLog(text) {
    return String(text).split("\n").map(function (line) {
      var cls = "";
      if (/^%(LINK|LINEPROTO|SYS|SSH|SYSLOG|CDP|DTP|EC|SPANTREE|DHCP|NAT|OSPF)/i.test(line)) cls = "sys";
      else if (/^%/.test(line) || /^(Incorrect|Invalid|Ambiguous|Incomplete)/i.test(line)) cls = "err";
      else if (/^(Hint:|\^C|\s*\^)/.test(line)) cls = "hint";
      if (!cls) return u.esc(line);
      return '<span class="' + cls + '">' + u.esc(line) + '</span>';
    }).join("\n");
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
      }).join("") + '</ol></div><div class="term" id="tm">' + renderLog(T0.log) + '</div>' +
      (done
        ? '<div class="v ok">Lab completed!</div><p class="row"><button class="btn" id="rs">Restart</button>' +
          (T0.k + 1 < TPS.length ? '<button class="btn ghost" id="nxt">Next lab</button>' : '') + '</p>'
        : '<div class="row" style="margin-top:8px"><span class="mono" id="pr">' + u.esc(ST[T0.i][0]) +
          '</span><input id="cm" placeholder="Type the IOS command (Tab = complete, ? = help)" autocomplete="off" autocapitalize="off" spellcheck="false">' +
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
      var hint = s[3];
      T0.log += s[0] + v + "\n";
      T0.h.push(v);
      T0.hi = T0.h.length;
      if (s[2].test(v)) {
        T0.i++;
        if (s[4]) T0.log += s[4] + "\n";
      } else {
        var vt = v.split(/\s+/), ht = hint.split(/\s+/);
        var allPrefix = vt.length < ht.length && vt.every(function (t, i) {
          return ht[i] && ht[i].toLowerCase().indexOf(t.toLowerCase()) === 0;
        });
        if (allPrefix) {
          T0.log += "% Incomplete command.\n";
        } else {
          var col = 0, minLen = Math.min(v.length, hint.length);
          while (col < minLen && v[col].toLowerCase() === hint[col].toLowerCase()) col++;
          T0.log += new Array(s[0].length + col + 1).join(" ") + "^\n" +
            "% Invalid input detected at '^' marker.\n";
        }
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
        var matches = getVocab().filter(function (w) { return startsWith(current, w); });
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

    function showHelp(value) {
      var expected = ST[T0.i][3].split(/\s+/);
      var hasTrailing = /\s$/.test(value);
      var tokens = value.trim() ? value.trim().split(/\s+/) : [];
      var idx = hasTrailing ? tokens.length : (tokens.length ? tokens.length - 1 : 0);
      var current = (!hasTrailing && tokens.length) ? tokens[tokens.length - 1] : "";
      var matches;

      if (current) {
        matches = getVocab().filter(function (w) {
          return w.toLowerCase().indexOf(current.toLowerCase()) === 0;
        });
      } else {
        var prevOk = true;
        for (var j = 0; j < idx; j++) {
          if (!tokens[j] || expected[j].toLowerCase().indexOf(tokens[j].toLowerCase()) !== 0) {
            prevOk = false;
            break;
          }
        }
        if (prevOk && idx < expected.length) matches = [expected[idx]];
        else matches = [];
      }

      matches = matches.filter(function (m, i) { return matches.indexOf(m) === i; }).sort();
      T0.log += ST[T0.i][0] + value.replace(/\?+/g, "") + "?\n";
      if (matches.length) {
        T0.log += matches.map(function (m) { return "  " + m; }).join("\n") + "\n";
      } else {
        T0.log += "% No matching command.\n";
      }
      saveCurrentState();
      tp();
      var inp = u.$("cm");
      if (inp) {
        inp.value = value.replace(/\?+/g, "");
        inp.focus();
        try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (err) {}
      }
    }

    u.$("ok").onclick = run;
    u.$("cm").addEventListener("input", function () {
      var val = this.value;
      if (val.indexOf("?") >= 0) {
        var clean = val.replace(/\?+/g, "");
        this.value = clean;
        showHelp(clean);
      }
    });
    u.$("cm").onkeydown = function (e) {
      if (e.key === "Tab") {
        e.preventDefault();
        completeInput();
      } else if (e.key === "?") {
        e.preventDefault();
        showHelp(this.value);
      } else if (e.ctrlKey && e.key.toLowerCase() === "c") {
        e.preventDefault();
        T0.log += ST[T0.i][0] + this.value + "^C\n";
        saveCurrentState();
        tp();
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
