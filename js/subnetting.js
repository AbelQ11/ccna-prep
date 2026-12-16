(function () {
  var CCNA = window.CCNA;
  var u = CCNA.util;
  var SR = { kind: "an", lvl: "m", ok: 0, n: 0, cur: null };
  var root;

  function gen() {
    if (SR.kind === "an") {
      var p, ip;
      if (SR.lvl === "f") {
        p = u.rnd(25, 30);
        ip = (192 << 24 | 168 << 16 | u.rnd(0, 255) << 8) >>> 0;
      } else if (SR.lvl === "m") {
        p = u.rnd(17, 30);
        ip = Math.random() < .5
          ? ((172 << 24 | u.rnd(16, 31) << 16 | u.rnd(0, 255) << 8) >>> 0)
          : ((192 << 24 | 168 << 16 | u.rnd(0, 255) << 8) >>> 0);
      } else {
        p = u.rnd(9, 30);
        ip = (u.rnd(1, 223) << 24 | u.rnd(0, 255) << 16 | u.rnd(0, 255) << 8) >>> 0;
        if ((ip >>> 24) === 127) ip = (ip + (1 << 24)) >>> 0;
      }
      var m = u.mk(p), net, bc;
      do {
        ip = ((ip & 0xFFFFFF00) | u.rnd(0, 255)) >>> 0;
        if (p < 24) ip = ((ip & 0xFFFF0000) | (u.rnd(0, 255) << 8) | (ip & 255)) >>> 0;
        net = (ip & m) >>> 0;
        bc = (net | (~m >>> 0)) >>> 0;
      } while (ip === net || ip === bc);
      SR.cur = { ip: ip, p: p, m: m, net: net, bc: bc, f: net + 1, l: bc - 1, h: Math.pow(2, 32 - p) - 2 };
    } else if (SR.kind === "nh") {
      var h = SR.lvl === "f" ? u.rnd(2, 250) : SR.lvl === "m" ? u.rnd(2, 2000) : u.rnd(2, 500000);
      var q = 32;
      while (Math.pow(2, 32 - q) - 2 < h) q--;
      SR.cur = { hn: h, p: q };
    } else {
      var v = u.rnd(0, 255);
      SR.cur = { v: v, dir: Math.random() < .5 ? "db" : "bd" };
    }
    drawSR();
  }

  function poolInfo(c) {
    var o = Math.floor(c.p / 8), r = c.p % 8;
    var ips = u.i2s(c.ip).split(".");
    if (!r) {
      var val0 = +ips[o];
      return {
        octet: o + 1,
        blockSize: 256,
        start: 0,
        end: 255,
        pools: [[0, 255]],
        value: val0
      };
    }
    var mo = (c.m >>> (24 - 8 * o)) & 255;
    var bs = 256 - mo;
    var pools = [];
    for (var start = 0; start < 256; start += bs) {
      pools.push([start, start + bs - 1]);
    }
    var v = +ips[o];
    var nb = Math.floor(v / bs) * bs;
    return {
      octet: o + 1,
      blockSize: bs,
      start: nb,
      end: nb + bs - 1,
      pools: pools,
      value: v
    };
  }

  function poolLabel(p) {
    return p.start + "-" + p.end;
  }

  function parsePool(v) {
    var s = String(v).trim().replace(/[–—]/g, "-").replace(/\bto\b/gi, "-").replace(/\s+/g, "");
    var m = s.match(/^(\d{1,3})-(\d{1,3})$/);
    if (!m) return null;
    return [+m[1], +m[2]];
  }

  function expl(c) {
    var o = Math.floor(c.p / 8), r = c.p % 8, ips = u.i2s(c.ip).split(".");
    var pi = poolInfo(c);
    if (!r) {
      return "The /" + c.p + " prefix falls exactly on an octet boundary: the first " + o +
        " octets are copied, and the rest is 0 for the network address and 255 for the broadcast address. " +
        "The IP pool in octet " + pi.octet + " is " + poolLabel(pi) + ".";
    }
    var mo = (c.m >>> (24 - 8 * o)) & 255;
    var bs = 256 - mo;
    var v = +ips[o];
    var nb = Math.floor(v / bs) * bs;
    return "Interesting octet: octet " + (o + 1) + " (mask " + mo + "). Block size = 256 − " + mo +
      " = <b>" + bs + "</b>. Pools: " +
      pi.pools.map(function (x) { return x[0] + "-" + x[1]; }).join(", ") +
      ". The value " + v + " falls in the pool <b>" + nb + "-" + (nb + bs - 1) + "</b>" +
      ". Network = " + u.i2s(c.net) + ", broadcast = " + u.i2s(c.bc) +
      ". Hosts = 2<sup>" + (32 - c.p) + "</sup> − 2 = " + c.h +
      '.<br><span class="mono">' +
      u.i2s(c.ip).split(".").map(function (x) { return u.b8(+x); }).join(".") + "<br>" +
      u.i2s(c.m).split(".").map(function (x) { return u.b8(+x); }).join(".") + "</span>";
  }

  function drawSR() {
    var c = SR.cur, f, q;
    if (SR.kind === "an") {
      var pi = poolInfo(c);
      var poolsText = pi.pools.map(function (x) { return x[0] + "-" + x[1]; }).join(", ");
      q = 'Analyze the address <b class="mono">' + u.i2s(c.ip) + '/' + c.p + '</b>' +
        '<br><span class="mu">IP pools in octet ' + pi.octet + ': ' + poolsText + '</span>';
      f = [["mk", "Subnet mask"], ["pool", "IP pool in octet " + pi.octet + " (e.g. 64-127)"], ["net", "Network address"], ["f", "First host"], ["l", "Last host"], ["bc", "Broadcast address"], ["h", "Usable hosts"]];
    } else if (SR.kind === "nh") {
      q = 'What is the longest prefix (smallest subnet) that can hold <b>' + c.hn.toLocaleString("en-US") + '</b> hosts?';
      f = [["p", "Prefix (e.g. /26)"]];
    } else {
      q = c.dir === "db"
        ? 'Convert <b class="mono">' + c.v + '</b> to 8-bit binary.'
        : 'Convert <b class="mono">' + u.b8(c.v) + '</b> to decimal.';
      f = [["v", c.dir === "db" ? "Binary" : "Decimal"]];
    }

    root.innerHTML = '<div class="card"><div class="row"><label>Exercise <select id="sk">' +
      '<option value="an">Analyze an address</option><option value="nh">Prefix for N hosts</option>' +
      '<option value="bin">Binary conversion</option></select></label>' +
      '<label>Level <select id="sl"><option value="f">Easy</option><option value="m">Medium</option>' +
      '<option value="d">Hard</option></select></label><span class="mu">Series: ' + SR.ok + ' / ' + SR.n + '</span></div></div>' +
      '<div class="card"><p>' + q + '</p><div class="grid">' +
      f.map(function (x) {
        var im = x[0] === "pool" ? "text" : "decimal";
        return '<label>' + x[1] + '<input id="f_' + x[0] + '" autocomplete="off" inputmode="' + im + '" spellcheck="false"></label>';
      }).join("") + '</div>' +
      '<p class="row"><button class="btn" id="ck">Check</button><button class="btn ghost" id="sv">Show solution</button>' +
      '<button class="btn ghost" id="nw">New exercise</button></p><div id="so"></div></div>';

    u.$("sk").value = SR.kind;
    u.$("sl").value = SR.lvl;
    u.$("sk").onchange = function () { SR.kind = this.value; gen(); };
    u.$("sl").onchange = function () { SR.lvl = this.value; gen(); };
    u.$("nw").onclick = gen;
    u.$("ck").onclick = function () { check(false); };
    u.$("sv").onclick = function () { check(true); };
    f.forEach(function (x) {
      u.$("f_" + x[0]).onkeydown = function (e) { if (e.key === "Enter") check(false); };
    });
    u.$("f_" + f[0][0]).focus();
  }

  function check(reveal) {
    var c = SR.cur, ok = true, sol;
    function t(id, good, ans) {
      var e = u.$("f_" + id), v = e.value.trim(), g = v !== "" && good(v);
      e.classList.toggle("ok", g);
      e.classList.toggle("ko", !g);
      if (!g) ok = false;
      if (reveal && !g) e.value = ans;
    }

    if (SR.kind === "an") {
      var ip = function (n) { return function (v) { return u.s2i(v) === n; }; };
      var pi = poolInfo(c);
      t("mk", ip(c.m), u.i2s(c.m));
      t("pool", function (v) {
        var range = parsePool(v);
        return range && range[0] === pi.start && range[1] === pi.end;
      }, poolLabel(pi));
      t("net", ip(c.net), u.i2s(c.net));
      t("f", ip(c.f), u.i2s(c.f));
      t("l", ip(c.l), u.i2s(c.l));
      t("bc", ip(c.bc), u.i2s(c.bc));
      t("h", function (v) { return +v.replace(/[\s.]/g, "") === c.h; }, String(c.h));
      sol = expl(c);
    } else if (SR.kind === "nh") {
      t("p", function (v) { return +v.replace("/", "") === c.p; }, "/" + c.p);
      sol = "You need 2<sup>h</sup> − 2 ≥ " + c.hn + ": h = " + (32 - c.p) +
        " host bits (2<sup>" + (32 - c.p) + "</sup> − 2 = " + (Math.pow(2, 32 - c.p) - 2) +
        "), so /" + c.p + " = " + u.i2s(u.mk(c.p)) + "." +
        (c.p < 30 ? " With one fewer bit (/" + (c.p + 1) + ") you would only have " +
          (Math.pow(2, 31 - c.p) - 2) + " hosts." : "");
    } else {
      t("v", function (v) {
        return c.dir === "db" ? v.replace(/\s/g, "") === u.b8(c.v) : +v === c.v;
      }, c.dir === "db" ? u.b8(c.v) : String(c.v));
      var bits = u.b8(c.v).split(""), w = [128, 64, 32, 16, 8, 4, 2, 1];
      sol = bits.map(function (b, i) {
        return '<span class="bt' + (b === "1" ? " on" : "") + '"><small>' + w[i] + '</small>' + b + '</span>';
      }).join("") + '<br>' + c.v + ' = ' +
        (w.filter(function (_, i) { return bits[i] === "1"; }).join(" + ") || "0");
    }

    if (reveal) c.rev = 1;
    else if (!c.rev && !c.done) {
      SR.n++;
      if (ok) { SR.ok++; c.done = 1; }
    }

    u.$("so").innerHTML = '<div class="v ' + (ok ? "ok" : "ko") + '">' +
      (ok ? "Everything is correct!" : reveal ? "Solution shown." : "There are errors (in red).") +
      '</div>' + ((ok || reveal) ? '<p class="mu">' + sol + '</p>' : '');
    var sp = root.querySelector(".row .mu");
    if (sp) sp.textContent = "Series: " + SR.ok + " / " + SR.n;
    if (ok) u.$("nw").focus();
  }

  CCNA.subnetting = {
    init: function (el) {
      root = el;
      gen();
    }
  };
})();
