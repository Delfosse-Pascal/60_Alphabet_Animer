/* Montgolphabet : l'ascension. Les vues d'une lettre se séparent et s'étagent du sol au ciel ; un fil relie chacune à son instant. Demande gif.js.
   EFFETS.ascension.monter(conteneur, lettre) → {detruire(), aller(k), jouer(), pause(), vitesse(x), etat}
   vitesse(x) : de 0,1 à 2 ; négative, la lettre se joue à l'envers. etat = {pret, k, n, joue, vitesse, boucle, erreur} */
(function () {
"use strict";
var D = document, S = window.SITE, E = window.EFFETS = window.EFFETS || {};
if (!S || E.ascension) return;
var CREME = "#fff3e6", NUIT = "#1a0a14", SOL = 50; // hauteur du sol, où court la règle du temps

function sec(ms) { return (ms / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + "\xa0s"; }
function borne(x, a, b) { return Math.max(a, Math.min(b, x)); }
function gif(cb) { if (window.GIF) cb(true); else S.script(S.chemin("_site/gif.js"), function () { cb(!!window.GIF); }); }

function monter(hote, l) {
  var etat = { pret: false, k: 0, n: l.n || 1, joue: false, vitesse: 0.5, boucle: false, erreur: "" }, mort = false, G = null, vol = null, images = [], debuts = [], id = 0, avant = 0, temps = 0, pos = 0, vp = 0, vu = true, W = 0, H = 0, places = [], tire = false;
  hote.innerHTML = "<div class=\"as\"><div class=\"as-vol\"><canvas class=\"as-vue\" role=\"img\"></canvas><div class=\"as-ciel\" role=\"slider\" tabindex=\"0\" aria-label=\"Vue de l’animation\" aria-valuemin=\"1\"><canvas aria-hidden=\"true\"></canvas></div></div><p class=\"as-dit\"></p>" +
    "<div class=\"as-commandes\" role=\"group\" aria-label=\"Lecture des vues\"><button type=\"button\" class=\"as-avant\">Vue précédente</button><button type=\"button\" class=\"as-jouer\">Jouer</button><button type=\"button\" class=\"as-apres\">Vue suivante</button><button type=\"button\" class=\"as-envers\" aria-pressed=\"false\">À l’envers</button>" +
    "<label class=\"as-vitesse\"><span>Vitesse</span><input type=\"range\" min=\"0.1\" max=\"2\" step=\"0.1\" value=\"0.5\"><output></output></label><button type=\"button\" class=\"as-png\">Enregistrer la vue (PNG)</button></div><p class=\"as-info\" role=\"status\"></p></div>";
  function q(s) { return hote.querySelector(".as-" + s); }
  var racine = q("vol").parentNode, vue = q("vue"), ciel = q("ciel"), toile = ciel.firstChild, c = toile.getContext("2d"), dit = q("dit"), info = q("info"), regle = hote.querySelector("input"), lu = hote.querySelector("output");
  racine.classList.add("as-attente"); info.textContent = "Les vues se séparent…"; ciel.setAttribute("aria-valuemax", etat.n);

  /* ---- la scène */
  function X(ms) { var m = Math.min(46, W * 0.07); return m + (W - 2 * m) * ms / G.ms; }
  // Étagement : l'instant donne l'abscisse, le rang l'altitude et l'éloignement. Autour de la vue du moment l'escalier s'ouvre, comme sous une loupe : 44 vues restent lisibles
  // Écran étroit : une vue sur deux ou trois sert de jalon, les autres sont des points qui gonflent à l'approche
  function nacelle(h) { return borne(h * 0.36, 17, 30); } // rayon du ballon qui porte la vue du moment
  function placer() {
    var n = etat.n, base = borne(H * 0.6 / Math.sqrt(n), 28, 92), bas = H - SOL - base * 0.62, bout = base * 1.13, monte = bas - bout / 2 - 11 - 3.1 * nacelle(bout), jalon = Math.ceil(13 * n / (W * 0.86)), ouvre = base * borne((n - 4) / 12, 0, 0.75);
    places = images.map(function (im, k) {
      var u = k / (n - 1), e = k - pos, pres = Math.exp(-e * e * 1.4), ecart = Math.tanh(e * 0.9) * (1 - Math.exp(-e * e)) * ouvre, h = base * (1 - 0.42 * u) * ((k % jalon ? 0 : 1 - pres) + 1.95 * pres), r = G.w / G.h, w = h * r;
      if (w > base * 2.4) { w = base * 2.4; h = w / r; }
      return { k: k, x: borne(X(debuts[k]) + (W * 0.55 - X(debuts[k])) * 0.14 * u + ecart, w / 2 + 10, W - w / 2 - 10), y: bas - monte * Math.pow(u, 0.88) - ecart * 0.5, w: w, h: h, u: u };
    });
  }
  function dessiner() {
    if (!G || G.vues.length < 2 || !W) return;
    placer(); var dpr = toile.width / W, sol = H - SOL, k = etat.k, g = c.createLinearGradient(0, 0, 0, sol), p = places[k], R = vol.rythme(1e4);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); [[0, NUIT], [0.4, "#5a2a78"], [0.72, "#c9487a"], [1, "#ff7b1c"]].forEach(function (a) { g.addColorStop(a[0], a[1]); }); c.fillStyle = g; c.fillRect(0, 0, W, sol);
    c.fillStyle = NUIT; c.fillRect(0, sol, W, SOL); c.fillStyle = "#ffb36b"; c.fillRect(X(0), sol + 9, X(G.ms) - X(0), 2);
    function fil(a, fort) { var x = X(debuts[a.k]); c.strokeStyle = fort ? "#ffe0b0" : "rgba(255,243,230,.42)"; c.lineWidth = fort ? 2.5 : 1; c.beginPath(); c.moveTo(a.x, a.y + a.h / 2); c.quadraticCurveTo(x + (a.x - x) * 0.3, (a.y + sol) / 2, x, sol + 10); c.stroke(); c.fillStyle = fort ? "#ffffff" : "#ffb36b"; c.beginPath(); c.arc(x, sol + 10, fort ? 5 : 2.4, 0, 7); c.fill(); }
    function feuille(a, fort) {
      var m = fort ? 5 : 3; c.beginPath(); if (a.h < 7) { c.fillStyle = CREME; c.arc(a.x, a.y, 1.8, 0, 7); c.fill(); return; } c.roundRect(a.x - a.w / 2 - m, a.y - a.h / 2 - m, a.w + 2 * m, a.h + 2 * m, 6); c.globalAlpha = fort ? 1 : 0.9 - 0.25 * a.u; c.fillStyle = CREME; c.fill(); c.globalAlpha = 1;
      c.lineWidth = fort ? 3 : 1; c.strokeStyle = fort ? "#ff7b1c" : "rgba(122,63,163,.75)"; c.stroke(); c.drawImage(images[a.k], a.x - a.w / 2, a.y - a.h / 2, a.w, a.h);
    }
    places.slice().reverse().forEach(function (a) { if (a.k !== k) fil(a); }); places.slice().reverse().forEach(function (a) { if (a.k !== k) feuille(a); }); // du plus lointain au plus proche
    fil(p, true); var r = nacelle(p.h), by = p.y - p.h / 2 - 5 - r * 2.1; vol.ballon(c, p.x, by, r, avant / 1000, R); feuille(p, true); // la vue du moment est la nacelle
    c.font = "600 14px 'Segoe UI', system-ui, sans-serif"; c.textBaseline = "middle"; c.fillStyle = CREME;
    var ici = sec(debuts[k]), li = c.measureText(ici).width, x = borne(X(debuts[k]), li / 2 + 6, W - li / 2 - 6); c.textAlign = "center"; c.fillText(ici, x, sol + 31);
    var fin = sec(G.ms), lf = c.measureText(fin).width; if (x + li / 2 + 14 < W - 8 - lf) { c.textAlign = "right"; c.fillText(fin, W - 8, sol + 31); }
  }
  function montrer() { // la grande vue et les textes ; la scène suit au rythme du ressort
    var k = etat.k, v = G.vues[k], t = "Vue " + (k + 1) + " sur " + etat.n + ", à " + sec(debuts[k]);
    vue.getContext("2d").putImageData(new ImageData(v.px, G.w, G.h), 0, 0); vue.setAttribute("aria-label", l.titre + ", vue " + (k + 1) + " sur " + etat.n);
    ciel.setAttribute("aria-valuenow", k + 1); ciel.setAttribute("aria-valuetext", t); if (etat.n > 1) dit.textContent = t + ", montrée " + sec(v.ms) + ".";
  }

  /* ---- le temps : une seule boucle, qui s'éteint dès que plus rien ne bouge */
  function boucler(h) {
    id = 0; var dt = borne((h - avant) / 1000, 0, 0.1), k = etat.k, but = k; avant = h;
    if (etat.joue) {
      temps = ((temps + dt * 1000 * etat.vitesse) % G.ms + G.ms) % G.ms; k = etat.n - 1; while (k && debuts[k] > temps) k--;
      but = k + (temps - debuts[k]) / G.vues[k].ms * (k < etat.n - 1 ? 1 : 0); if (k !== etat.k) { etat.k = k; montrer(); }
    }
    for (var i = 0; i < 4; i++) { vp += ((but - pos) * 130 - vp * 23) * dt / 4; pos += vp * dt / 4; }
    if (!etat.joue && Math.abs(but - pos) < 0.004 && Math.abs(vp) < 0.02) { pos = but; vp = 0; }
    dessiner(); programmer();
  }
  function programmer() { if (!id && !mort && vu && G && etat.n > 1 && !S.reduit() && (etat.joue || pos !== etat.k)) id = requestAnimationFrame(boucler); etat.boucle = !!id; }
  function reveiller() { if (!id) avant = performance.now(); programmer(); if (!id && G) { pos = etat.k; vp = 0; dessiner(); } }

  function aller(k) { if (mort) return; k = borne(Math.round(+k) || 0, 0, etat.n - 1); etat.k = k; if (!G) return; temps = debuts[k]; montrer(); reveiller(); }
  function pas(d) { pause(); aller((etat.k + d + etat.n) % etat.n); }
  function jouer() {
    if (mort || !G || etat.n < 2) return; if (S.reduit()) { info.textContent = "Mouvement réduit\xa0: avancez vue par vue."; return; }
    etat.joue = true; commandes(); reveiller();
  }
  function pause() { etat.joue = false; commandes(); reveiller(); }
  function vitesse(x) { x = +x || 0.5; etat.vitesse = (x < 0 ? -1 : 1) * borne(Math.abs(x), 0.1, 2); commandes(); return etat.vitesse; }
  function commandes() {
    if (mort) return; var a = Math.abs(etat.vitesse), t = "×" + a.toLocaleString("fr-FR", { maximumFractionDigits: 2 }); regle.value = a; regle.setAttribute("aria-valuetext", t); lu.textContent = t;
    q("jouer").textContent = etat.joue ? "Pause" : "Jouer"; q("envers").setAttribute("aria-pressed", String(etat.vitesse < 0)); q("jouer").disabled = S.reduit();
  }

  /* ---- les gestes (posés sur nos propres éléments : ils partent avec eux) */
  function viser(e, premier) {
    var b = ciel.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, i, k = 0, ordre = [places[etat.k]].concat(places);
    if (premier) for (i = 0; i < ordre.length; i++) { var a = ordre[i]; if (Math.abs(x - a.x) < a.w / 2 + 4 && Math.abs(y - a.y) < a.h / 2 + 4) return a.k; }
    for (i = 1; i < etat.n; i++) if (Math.abs(X(debuts[i]) - x) < Math.abs(X(debuts[k]) - x)) k = i; return k; // ailleurs, l'instant le plus proche sur la règle du temps
  }
  ciel.addEventListener("pointerdown", function (e) { if (!places.length || e.button) return; tire = true; pause(); aller(viser(e, true)); try { ciel.setPointerCapture(e.pointerId); } catch (x) { /* pointeur déjà levé */ } });
  ciel.addEventListener("pointermove", function (e) { if (tire && e.buttons) aller(viser(e)); });
  ["pointerup", "pointercancel"].forEach(function (n) { ciel.addEventListener(n, function () { tire = false; }); });
  ciel.addEventListener("keydown", function (e) {
    var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5, Home: -1e3, End: 1e3 }[e.key]; if (e.key === " ") { e.preventDefault(); etat.joue ? pause() : jouer(); }
    if (d) { e.preventDefault(); e.stopPropagation(); pause(); aller(etat.k + d); } // les flèches de la visionneuse ne doivent pas changer de lettre
  });
  racine.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || !G) return;
    if (b.matches(".as-avant")) pas(-1); else if (b.matches(".as-apres")) pas(1); else if (b.matches(".as-jouer")) etat.joue ? pause() : jouer(); else if (b.matches(".as-envers")) vitesse(-etat.vitesse); else enregistrer();
  });
  regle.addEventListener("input", function () { vitesse((etat.vitesse < 0 ? -1 : 1) * regle.value); });
  function enregistrer() {
    var nom = (l.car + "-" + S.ALPH[l.a].nom + (etat.n > 1 ? "-vue-" + (etat.k + 1) : "")).replace(/[\\/:*?"<>|\s]+/g, "-") + ".png";
    vue.toBlob(function (b) {
      if (!b) { info.textContent = "La vue n’a pas pu être enregistrée."; return; }
      var a = D.createElement("a"); a.href = URL.createObjectURL(b); a.download = nom; D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); info.textContent = nom + " enregistré.";
    }, "image/png");
  }

  /* ---- arrivée des vues, taille, départ */
  function tailler() { var w = ciel.clientWidth, h = ciel.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1); if (!w || (w === W && h === H)) return; W = w; H = h; toile.width = w * dpr; toile.height = h * dpr; dessiner(); }
  function palier() { if (S.reduit()) { etat.joue = false; cancelAnimationFrame(id); id = 0; } commandes(); reveiller(); }
  var ro = new ResizeObserver(tailler), io = new IntersectionObserver(function (e) { vu = e[e.length - 1].isIntersecting; if (vu) reveiller(); else if (id) { cancelAnimationFrame(id); id = 0; etat.boucle = false; } });
  ro.observe(ciel); io.observe(racine); D.addEventListener("palier", palier); commandes();
  function echec(e) { // sans les pixels, la lettre animée reste visible, d'un seul tenant
    if (mort) return; etat.erreur = e.message; racine.className = "as as-seule"; var im = D.createElement("img"); im.className = "as-vue"; im.alt = l.titre; im.src = S.src(l); vue.replaceWith(im); q("commandes").hidden = true; info.textContent = e.message + ".";
  }
  gif(function (ok) {
    if (mort) return; if (!ok) return echec(new Error("Le lecteur de GIF manque\xa0: _site/gif.js"));
    window.GIF.lettre(l).then(function (g) {
      if (mort) return; G = g; vol = window.GIF.vol(); etat.n = g.vues.length; etat.pret = true; var t = 0;
      images = g.vues.map(function (v) { var cv = D.createElement("canvas"); cv.width = g.w; cv.height = g.h; cv.getContext("2d").putImageData(new ImageData(v.px, g.w, g.h), 0, 0); debuts.push(t); t += v.ms; return cv; });
      vue.width = g.w; vue.height = g.h; racine.classList.remove("as-attente"); ciel.setAttribute("aria-valuemax", etat.n); etat.k = Math.min(etat.k, etat.n - 1); pos = etat.k; temps = debuts[etat.k]; info.textContent = S.reduit() && etat.n > 1 ? "Mouvement réduit\xa0: avancez vue par vue." : "";
      if (etat.n < 2) { racine.classList.add("as-seule"); dit.textContent = "Image fixe\xa0: elle n’a qu’une seule vue, il n’y a rien à étager."; }
      montrer(); tailler(); dessiner();
    }).catch(echec);
  });
  return { aller: aller, jouer: jouer, pause: pause, vitesse: vitesse, etat: etat, detruire: function () {
    if (mort) return; mort = true; etat.joue = etat.boucle = false; cancelAnimationFrame(id); id = 0; ro.disconnect(); io.disconnect(); D.removeEventListener("palier", palier); hote.textContent = ""; images = []; G = null;
  } };
}
E.ascension = { monter: monter };
})();
