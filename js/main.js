(function () {
  var CCNA = window.CCNA;
  var u = CCNA.util;
  var page = document.body.dataset.page;

  // Keep the persistent topbar active state in sync with the current page.
  document.querySelectorAll("#nav a").forEach(function (a) {
    a.classList.toggle("on", a.dataset.page === page);
  });

  // Redirect legacy single-page hash links to their own pages.
  var legacy = { qcm: "index.html", sr: "subnetting.html", tp: "labs.html", memo: "cheatsheet.html" };
  var hash = location.hash.slice(1);
  if (legacy[hash]) {
    var target = legacy[hash];
    var current = page === "quiz" ? "index.html" : page + ".html";
    if (target !== current) {
      location.replace(target);
      return;
    }
  }

  if (page === "quiz" && CCNA.quiz) CCNA.quiz.init(u.$("quiz"));
  else if (page === "subnetting" && CCNA.subnetting) CCNA.subnetting.init(u.$("subnetting"));
  else if (page === "labs" && CCNA.labs) CCNA.labs.init(u.$("labs"));
  else if (page === "solutions" && CCNA.solutions) CCNA.solutions.init(u.$("solutions"));
  else if (page === "cheatsheet" && CCNA.cheatsheet) CCNA.cheatsheet.init(u.$("cheatsheet"));
})();
