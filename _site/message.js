/* Montgolphabet : le message volant. On écrit, une montgolfière tire la banderole de lettres animées. Se construit dans <div id="message"> ; le vol et les GIF viennent de gif.js.
   EFFETS.message = {texte, lettres, ecrire(texte), alphabet(num|"melange"|"hasard"), exporter("gif"|"png"|"html") → promesse d'un Blob, flotter()}
   Adresse : #m=…&a=…&h=…&f=…&l=… rend un message partagé ; #a=NN ouvre avec cet alphabet, sans toucher au texte. */
(function () {
"use strict";
var D = document, S = window.SITE, E = window.EFFETS = window.EFFETS || {}, racine = D.getElementById("message");
if (!racine || !S || E.message) return;
if (!window.GIF) { S.script(S.chemin("_site/gif.js"), function (ok) { if (ok && window.GIF) demarrer(); else racine.textContent = "Le message volant n’a pas pu se charger\xa0: il manque _site/gif.js."; }); return; }
demarrer();
function demarrer() {
var V = window.GIF.vol();

/* ------------------------------ 1. du texte aux lettres */
var MAX = 120, TAILLES = [["Petite", 48], ["Moyenne", 72], ["Grande", 104]], CLE = "message-volant";
var FONDS = { ciel: ["Crépuscule", "ciel"], transparent: ["Transparent", ""], nuit: ["Nuit", "#1a0a14"], orange: ["Orange", "#ff7b1c"], corail: ["Corail", "#ff5e62"], rose: ["Rose", "#ff8fb8"], violet: ["Violet", "#7a3fa3"] };
var EGAL = { "’": "'", "‘": "'", "–": "-", "—": "-", "…": "...", "œ": "oe", "Œ": "OE", "æ": "ae", "Æ": "AE", "ß": "ss", "❤": "♥" };
var etat = { t: "Bon vent", a: "melange", h: 1, f: "ciel", l: {} }, glyphes = [], TABLE = null, coupe = false, travail = null, ici = null, flot = null, courant = 0, apercu = "", el = {};

function nettoyer(s) {
  s = String(s).slice(0, 4000).normalize("NFC").replace(/\r\n?/g, "\n").replace(/[^\S\n]/g, " ").replace(/[\p{Cf}\uFE0F]|(?!\n)\p{Cc}/gu, "").replace(/\n{2,}/g, "\n").replace(/[’‘–—…œŒæÆß❤]/g, function (c) { return EGAL[c]; });
  var l = Array.from(s); coupe = l.length > MAX; return l.slice(0, MAX).join("");
}
function numero(a) { return /^(0[1-9]|[1-5]\d|60)$/.test(a); }
// Mémoire du navigateur ou adresse partagée : tout est vérifié, le reste est ignoré
function valider(o) {
  var l = {}; Object.keys(o.l || {}).slice(0, MAX).forEach(function (k) { if (/^\d{1,3}$/.test(k) && numero(o.l[k])) l[k] = String(o.l[k]); });
  return { t: nettoyer(typeof o.t === "string" ? o.t : ""), a: numero(o.a) ? String(o.a) : "melange", h: /^[0-2]$/.test(o.h) ? +o.h : 1, f: Object.prototype.hasOwnProperty.call(FONDS, o.f) ? o.f : "ciel", l: l };
}
function deAdresse() {
  if (!/^#m=/.test(location.hash)) return null;
  var q = new URLSearchParams(location.hash.slice(1, 6000)), l = {}; (q.get("l") || "").split(",").forEach(function (x) { x = x.split("."); if (x.length === 2) l[x[0]] = x[1]; });
  return valider({ t: q.get("m"), a: q.get("a"), h: q.get("h"), f: q.get("f"), l: l });
}
function alphabetDemande() { var a = /^#a=(\d\d)$/.exec(location.hash); return !!a && numero(a[1]) && !!alphabet(a[1]); } // « Écrire avec cet alphabet » : le texte présent reste
function ancre() { return "#" + new URLSearchParams({ m: etat.t, a: etat.a, h: etat.h, f: etat.f, l: Object.keys(etat.l).map(function (k) { return k + "." + etat.l[k]; }).join(",") }); }

function indexer() { // TABLE[alphabet]["A"] = indice ; « +A » : la version ornée
  TABLE = S.ALPH.map(function () { return Object.create(null); });
  for (var i = 0; i < S.N; i++) { var l = S.lettre(i); if (l.g === "signe" && /\p{L}/u.test(l.car)) continue; if (l.car === "★") continue; var c = (l.orne ? "+" : "") + l.car; if (!(c in TABLE[l.a])) TABLE[l.a][c] = i; } // panneaux « NEW », « UP! », écriteau : pas des lettres
}
function sansAccent(c) { return c.normalize("NFD").replace(/\p{M}/gu, ""); }
function chercher(c, a) { // → [indice, a perdu son accent, a changé de casse]
  var T = TABLE[a], nu = sansAccent(c), autre;
  for (var i = 0, b = c; i < 2; i++, b = nu) {
    if (b !== b.toLowerCase() && "+" + b in T) return [T["+" + b], i > 0, false]; // une majuscule tapée prend la version ornée quand elle existe
    if (b in T) return [T[b], i > 0, false];
    autre = b === b.toLowerCase() ? b.toUpperCase() : b.toLowerCase(); if (autre in T) return [T[autre], i > 0, true];
  }
  return null;
}
function trouver(c, a) { for (var i = 0; i < 60; i++) { var r = chercher(c, (a + i) % 60); if (r) return r.concat(i > 0); } return null; }
function traduire() {
  glyphes = Array.from(etat.t).map(function (c, k) {
    if (c === "\n") return { c: c, saut: 1 }; if (c === " ") return { c: c, esp: 1 };
    var seule = etat.l[k], a = seule ? +seule - 1 : etat.a === "melange" ? (k * 23 + 19) % 60 : +etat.a - 1, r = trouver(c, a);
    return r ? { c: c, l: S.lettre(r[0]), accent: r[1], casse: r[2] && !r[1], ailleurs: etat.a === "melange" ? seule && r[3] : S.lettre(r[0]).a !== +etat.a - 1 } : { c: c, esp: 1, absent: 1 };
  });
}
function compteRendu() {
  function uniques(f, g) { return Array.from(new Set(glyphes.filter(function (x) { return x[f]; }).map(g))); }
  function suite(l) { return l.length > 6 ? l.slice(0, 6).join(", ") + "…" : l.join(", ") + "."; }
  function fleche(g) { return g.c + " → " + g.l.car; }
  var n = glyphes.filter(function (g) { return g.l; }).length, d = [], x;
  if (coupe) d.push("Texte coupé à " + MAX + " signes.");
  if ((x = uniques("accent", fleche)).length) d.push("Accents ramenés à leur lettre\xa0: " + suite(x));
  if ((x = uniques("casse", fleche)).length) d.push("Majuscule ou minuscule, selon ce que l’alphabet possède" + (x.length < 4 ? "\xa0: " + suite(x) : "."));
  uniques("ailleurs", function (g) { return g.l.a; }).forEach(function (a) { d.push("Pris dans «\xa0" + S.ALPH[a].nom + "\xa0»\xa0: " + suite(uniques("ailleurs", function (g) { return g.l.a === a ? g.c : ""; }).filter(Boolean))); });
  if ((x = uniques("absent", function (g) { return "«\xa0" + g.c + "\xa0»"; })).length) d.push("Absents des 60 alphabets, laissés en espace\xa0: " + suite(x));
  if (!n) return d.concat("Écrivez un mot\xa0: il s’envole aussitôt.").join(" ");
  return d.length ? d.join(" ") : n + (n > 1 ? " lettres" : " lettre") + (etat.a === "melange" ? n > 1 ? ", chacune de son alphabet." : "." : " de «\xa0" + S.ALPH[+etat.a - 1].nom + "\xa0».");
}

/* ------------------------------ 2. la page */
function html() {
  function segment(nom, titre, l) { return "<fieldset class=\"mv-choix\"><legend>" + titre + "</legend><div>" + l.map(function (x) { return "<label><input type=\"radio\" name=\"mv-" + nom + "\" value=\"" + x[0] + "\"><span>" + (x[2] ? "<i aria-hidden=\"true\" class=\"mv-pastille\" style=\"background:" + x[2] + "\"></i>" : "") + S.esc(x[1]) + "</span></label>"; }).join("") + "</div></fieldset>"; }
  function carte(v, nom) { return "<label class=\"mv-alph\"><input type=\"radio\" name=\"mv-alph\" value=\"" + v + "\"><span><b class=\"mv-apercu\" aria-hidden=\"true\"></b><em>" + S.esc(nom) + "</em></span></label>"; }
  return "<div class=\"mv\"><div class=\"mv-saisie\"><label for=\"mv-texte\">Votre message</label><textarea id=\"mv-texte\" rows=\"2\" maxlength=\"" + MAX + "\" spellcheck=\"false\" autocomplete=\"off\" aria-describedby=\"mv-compte\"></textarea><span id=\"mv-compte\"></span></div>" +
    "<div class=\"mv-scene\" role=\"group\" aria-label=\"Votre message en lettres animées. Flèches pour passer d’une lettre à l’autre, Entrée pour lui donner un autre alphabet.\"></div>" +
    "<p class=\"mv-dit\" role=\"status\"></p><p class=\"mv-aide\">Touchez une lettre\xa0: elle change d’alphabet, elle seule.</p>" +
    "<div class=\"mv-actions\"><button type=\"button\" class=\"mv-fort\" data-export=\"gif\">Enregistrer en GIF</button><button type=\"button\" data-export=\"png\">Enregistrer en PNG</button><button type=\"button\" data-export=\"html\">Enregistrer en HTML</button><button type=\"button\" class=\"mv-lien\">Copier le lien</button><button type=\"button\" class=\"mv-flotter\" aria-pressed=\"false\">Au-dessus des fenêtres</button></div>" +
    "<div class=\"mv-avance\" hidden><progress max=\"1\" value=\"0\" aria-label=\"Avancement de l’export\"></progress><span class=\"mv-pour\"></span><button type=\"button\" class=\"mv-annuler\">Annuler</button></div><p class=\"mv-etat\" role=\"status\"></p>" +
    "<div class=\"mv-reglages\">" + segment("h", "Taille des lettres", TAILLES.map(function (x, i) { return [i, x[0]]; })) + segment("f", "Fond", Object.keys(FONDS).map(function (k) { return [k, FONDS[k][0], k === "ciel" ? "linear-gradient(#5a2a78,#ff7b1c)" : FONDS[k][1] || "repeating-conic-gradient(#7a6a72 0 25%,#fff 0 50%) 0 0/10px 10px"]; })) + "</div>" +
    "<fieldset class=\"mv-alphabets\"><legend>Alphabet</legend><button type=\"button\" class=\"mv-hasard\">Au hasard</button><div class=\"mv-grille\">" + carte("melange", "Un alphabet par lettre") + S.ALPH.map(function (a) { return carte(a.num, a.nom); }).join("") + "</div></fieldset></div>";
}
function adresse(l) { return new URL(S.src(l), location.href).href; } // absolue : la fenêtre volante n'a pas d'adresse à elle
function parlante(g, l) { var m = g.vues[l.pl] ? l.pl : 0; g.vues.forEach(function (v, k) { if (v.ms > g.vues[m].ms) m = k; }); return m; } // la vue montrée le plus longtemps porte la lettre (écran bleu, peintre à la bombe)
function fixer(l, cv) { // mouvement réduit : la première vue, puis la plus parlante si le paquet est là
  if (l.l) window.GIF.lettre(l.l).then(function (g) { cv.dataset.fixe = 1; cv.width = g.w; cv.height = g.h; cv.getContext("2d").putImageData(new ImageData(g.vues[parlante(g, l.l)].px, g.w, g.h), 0, 0); }, function () {});
}
function liste() { return glyphes.map(function (g, k) { return g.l ? { src: adresse(g.l), r: g.l.w / g.l.h, nom: g.l.t + ", alphabet " + S.ALPH[g.l.a].nom, k: k, l: g.l } : g; }); }
function peupler() {
  var l = liste(), r = { H: TAILLES[etat.h][1], fond: FONDS[etat.f][1] }; ici.poser(l, r);
  if (flot) { flot.scene.poser(l, { H: r.H, fond: r.fond || "ciel" }); flot.win.document.title = etat.t || "Message volant"; }
  var b = el.scene.querySelectorAll("button"); courant = Math.max(0, Math.min(courant, b.length - 1)); b.forEach(function (x, i) { x.tabIndex = i === courant ? 0 : -1; x.dataset.curseur = "changer"; });
}
function apercus() { // la première lettre du message, dans chacun des 60 alphabets
  var g = glyphes.filter(function (x) { return x.l; })[0], c = g ? g.c : "A", red = S.reduit(); if (c + red === apercu) return; apercu = c + red;
  el.grille.querySelectorAll(".mv-apercu").forEach(function (b, i) {
    var r = i ? trouver(c, i - 1) : null, l = r && S.lettre(r[0]); b.textContent = i ? "" : "Abc"; if (!l) return;
    var im = D.createElement("img"); im.alt = ""; im.loading = "lazy"; im.width = l.w; im.height = l.h;
    if (red) { var cv = D.createElement("canvas"); im.loading = "eager"; im.onload = function () { cv.width = l.w; cv.height = l.h; cv.getContext("2d").drawImage(im, 0, 0); }; b.appendChild(cv); } else b.appendChild(im);
    im.src = S.src(l);
  });
}
function rafraichir(garder) {
  if (!TABLE) return; traduire(); api.texte = etat.t; api.lettres = glyphes.map(function (g) { return { signe: g.c, lettre: g.l || null }; });
  peupler(); apercus(); el.dit.textContent = compteRendu(); el.compte.textContent = Array.from(etat.t).length + " / " + MAX;
  D.querySelectorAll("#message input[type=radio]").forEach(function (x) { x.checked = x.value === String(etat[{ "mv-h": "h", "mv-f": "f", "mv-alph": "a" }[x.name]]); });
  if (garder) return; S.ecrire(CLE, JSON.stringify(etat));
  if (location.hash) try { history.replaceState(null, "", location.href.split("#")[0]); } catch (x) { /* adresse gardée */ } // F5 rend le message en cours, pas celui du lien
}
function ecrire(t) {
  var a = Array.from(etat.t), av = etat.l, b, cc; etat.t = nettoyer(t); b = Array.from(etat.t); var trop = coupe; cc = V.communs(a, b); etat.l = {}; // les lettres choisies une à une suivent le texte
  Object.keys(av).forEach(function (k) { k = +k; if (k < cc[0]) etat.l[k] = av[k]; else if (k >= a.length - cc[1]) etat.l[k + b.length - a.length] = av[k]; });
  if (nettoyer(el.texte.value) !== etat.t) el.texte.value = etat.t; coupe = trop; rafraichir(); return etat.t;
}
function alphabet(x) {
  if (x === "hasard") { do x = ("0" + (1 + Math.floor(Math.random() * 60))).slice(-2); while (x === etat.a); } else if (typeof x === "number") x = ("0" + x).slice(-2);
  if (x !== "melange" && !numero(x)) return etat.a;
  etat.a = x; etat.l = {}; rafraichir(); return x;
}
function changer(k) { // l'alphabet suivant qui possède ce signe
  var g = glyphes[k]; if (!g || !g.l) return; for (var i = 1; i < 60; i++) { var a = (g.l.a + i) % 60; if (chercher(g.c, a)) { etat.l[k] = S.ALPH[a].num; rafraichir(); el.dit.textContent = "«\xa0" + g.c + "\xa0» passe à l’alphabet «\xa0" + S.ALPH[a].nom + "\xa0»."; return; } }
}

/* ------------------------------ 3. les exports */
function annulation() { var e = new Error("Export annulé"); e.name = "AbortError"; return e; }
function souffler(j) { // rend la main toutes les 12 ms ; un MessageChannel n'est pas bridé quand l'onglet est caché
  if (j.annule) throw annulation(); if (performance.now() - j.t < 12) return;
  return new Promise(function (oui) { var m = new MessageChannel(); m.port1.onmessage = function () { m.port1.close(); j.t = performance.now(); oui(); }; m.port2.postMessage(0); });
}
function avance(part, txt) { el.avance.hidden = false; el.barre.value = part; el.pour.textContent = txt + ", " + Math.round(part * 100) + "\xa0%"; }
async function lireLettres(j, faire) { // chaque image une seule fois
  var par = new Map(), uniques = Array.from(new Set(glyphes.filter(function (g) { return g.l; }).map(function (g) { return g.l; }))), n = 0;
  for (var l of uniques) { par.set(l.i, faire(await window.GIF.lettre(l), l)); avance(0.25 * ++n / uniques.length, "Lecture des images"); await souffler(j); }
  return par;
}
async function image(type, j) {
  var l = liste(), P = V.plan(l, 900, TAILLES[etat.h][1]), e = type === "png" ? 2 : Math.min(1, Math.sqrt(5e5 / (P.w * P.h))), w = Math.round(P.w * e), h = Math.round(P.h * e), nom = FONDS[etat.f][1];
  var par = await lireLettres(j, function (g, l) { // chaque vue est mise à sa taille une fois pour toutes
    var z = Math.min(P.H / g.h, P.H * Math.max(0.4, l.w / l.h) / g.w), brut = D.createElement("canvas"); brut.width = g.w; brut.height = g.h;
    return { w: g.w * z, h: g.h * z, ms: g.ms, fixe: parlante(g, l), vues: g.vues.map(function (v) {
      var cv = D.createElement("canvas"), c = cv.getContext("2d"); cv.width = Math.max(1, Math.round(g.w * z * e)); cv.height = Math.max(1, Math.round(g.h * z * e)); brut.getContext("2d").putImageData(new ImageData(v.px, g.w, g.h), 0, 0);
      c.imageSmoothingQuality = "high"; c.drawImage(brut, 0, 0, cv.width, cv.height); return { cv: cv, ms: v.ms };
    }) };
  });
  var pas = 80, n = Math.round(Math.max(1600, Math.min(4000, Math.max.apply(null, Array.from(par.values()).map(function (x) { return x.ms; })))) / pas), T = n * pas, R = V.rythme(T / 1000);
  var cv = D.createElement("canvas"); cv.width = w; cv.height = h; var c = cv.getContext("2d", { willReadFrequently: true });
  function rendre(t, fixe) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); V.fond(c, w, h, nom); c.setTransform(e, 0, 0, e, 0, 0); V.peindre(c, P, t / 1000, R, 1, null, nom === "ciel");
    P.lettres.forEach(function (q) {
      var x = par.get(l[q.k].l.i), k = 0, u;
      if (fixe) k = x.fixe; else if (x.ms) { u = t / T * Math.max(1, Math.round(T / x.ms)) % 1 * x.ms; while (k < x.vues.length - 1 && u >= x.vues[k].ms) u -= x.vues[k++].ms; } // un nombre entier de tours : la boucle ne saute pas
      c.setTransform(e, e * V.pente(P, q.x, t / 1000, R, 1), 0, e, e * q.x, e * (q.y + V.onde(P, q.x, t / 1000, R, 1))); c.drawImage(x.vues[k].cv, -x.w / 2, -x.h / 2, x.w, x.h);
    });
  }
  if (type === "png") { rendre(600, true); return new Promise(function (oui, non) { cv.toBlob(function (b) { b ? oui(b) : non(new Error("L’image n’a pas pu être écrite")); }, "image/png"); }); }
  var gif = window.GIF.ecrire(w, h, !nom), i;
  for (i = 0; i < n; i++) { rendre(i * pas); gif.compter(c.getImageData(0, 0, w, h).data); avance(0.25 + 0.3 * i / n, "Choix des couleurs"); await souffler(j); }
  for (i = 0; i < n; i++) { rendre(i * pas); gif.vue(c.getImageData(0, 0, w, h).data, pas); avance(0.55 + 0.45 * i / n, "Dessin des vues"); await souffler(j); }
  return new Blob([gif.fin()], { type: "image/gif" });
}
async function page(j) {
  var gl = glyphes, t = etat.t, H = TAILLES[etat.h][1], nom = FONDS[etat.f][1]; // le message peut changer pendant la lecture
  var par = await lireLettres(j, function (g) { return "data:image/gif;base64," + g.b64; }), images = Array.from(par.values()), rang = Array.from(par.keys()), titre = S.esc(t.replace(/\n/g, " "));
  var l = gl.map(function (g) { return g.l ? { i: rang.indexOf(g.l.i), r: +(g.l.w / g.l.h).toFixed(4) } : g.saut ? { saut: 1 } : { esp: 1 }; });
  var code = "(function(){\"use strict\";var V=(" + window.GIF.vol + ")(),I=" + JSON.stringify(images) + ",L=" + JSON.stringify(l) + ".map(function(q){return q.r?{src:I[q.i],r:q.r}:q;}),h=document.getElementById(\"v\");" +
    "V.scene(window,h,{fige:matchMedia(\"(prefers-reduced-motion: reduce)\").matches}).poser(L," + JSON.stringify({ H: H, fond: nom }) + ");})();";
  console.assert(!/<\/script|<!--/i.test(code), "message.js : la page exportée se couperait");
  return new Blob(["<!DOCTYPE html>\n<html lang=\"fr\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'\"><title>" + titre +
    "</title><style>html{height:100%;background:" + (nom === "ciel" ? "linear-gradient(#1a0a14,#5a2a78 34%,#c9487a 62%,#ff7b1c 84%,#ffb36b) fixed" : nom || "#ffffff") + "}body{margin:0;min-height:100%;display:grid;align-items:center}#v{background:none!important}</style></head><body><main id=\"v\" role=\"img\" aria-label=\"" + titre + "\"></main><script>" + code + "</" + "script></body></html>\n"], { type: "text/html" });
}
function exporter(type) {
  if (!/^(gif|png|html)$/.test(type)) return Promise.reject(new Error("Format inconnu\xa0: gif, png ou html"));
  if (travail) return Promise.reject(new Error("Un export est déjà en cours"));
  if (!glyphes.some(function (g) { return g.l; })) return Promise.reject(new Error("Écrivez d’abord un message"));
  var j = travail = { annule: false, t: performance.now() }; avance(0, "Lecture des images");
  return (type === "html" ? page(j) : image(type, j)).then(function (b) { if (j.annule) throw annulation(); return b; }).finally(function () { var f = el.avance.contains(D.activeElement); travail = null; el.avance.hidden = true; if (f) racine.querySelector("[data-export=" + type + "]").focus(); });
}
function telecharger(type) {
  el.etat.textContent = "";
  exporter(type).then(function (b) {
    var a = D.createElement("a"); a.href = URL.createObjectURL(b); a.download = "message-volant." + type; D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
    el.etat.textContent = "message-volant." + type + " enregistré, " + (b.size > 1e6 ? (b.size / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + "\xa0Mo." : Math.ceil(b.size / 1000).toLocaleString("fr-FR") + "\xa0Ko.");
  }, function (e) { el.etat.textContent = e.message + "."; });
}

/* ------------------------------ 4. la banderole au-dessus des autres fenêtres */
async function flotter() {
  if (flot) { flot.win.close(); return null; } if (flotter.attend) return null; flotter.attend = true; setTimeout(function () { flotter.attend = false; }, 1000); // double-clic
  var win = null, genre = "pip", taille = { width: 560, height: Math.round(V.plan(liste(), 560, TAILLES[etat.h][1]).h) };
  if (window.documentPictureInPicture) try { win = await window.documentPictureInPicture.requestWindow(taille); } catch (e) { win = null; }
  if (!win) { genre = "fenetre"; win = window.open("", "", "popup,width=" + taille.width + ",height=" + taille.height); }
  if (!win) { el.etat.textContent = "Le navigateur a bloqué la petite fenêtre\xa0: autorisez les fenêtres pop-up pour ce site, puis réessayez."; return null; }
  var d = win.document, hote = d.createElement("div"); d.documentElement.lang = "fr"; d.documentElement.style.background = "#1a0a14"; d.body.style.margin = "0"; d.body.appendChild(hote);
  hote.setAttribute("role", "img"); hote.setAttribute("aria-label", "Votre message en lettres animées");
  flot = { win: win, hote: hote, scene: scener(win, hote) }; el.flotter.setAttribute("aria-pressed", "true"); peupler();
  win.addEventListener("pagehide", function () { flot = null; el.flotter.setAttribute("aria-pressed", "false"); });
  el.etat.textContent = genre === "pip" ? "La banderole reste au-dessus de vos autres fenêtres." : "La banderole vole dans une petite fenêtre\xa0; ce navigateur ne sait pas la garder au premier plan."; return genre;
}

/* ------------------------------ 5. mise en route */
var api = E.message = { texte: "", lettres: [], ecrire: ecrire, alphabet: alphabet, exporter: exporter, flotter: flotter };
racine.innerHTML = html();
["scene", "dit", "etat", "avance", "pour", "grille", "flotter"].forEach(function (n) { el[n] = racine.querySelector(".mv-" + n); }); el.texte = D.getElementById("mv-texte"); el.compte = D.getElementById("mv-compte"); el.barre = racine.querySelector("progress");
function immobile() { return S.reduit() || !!(E.images && E.images.figees); } // mouvement réduit, ou « Figer les lettres »
function scener(win, hote, bouton) { return V.scene(win, hote, { fige: immobile(), bouton: bouton, fixe: fixer }); }
function monter() { if (ici) ici.detruire(); ici = scener(window, el.scene, true); if (flot) { flot.scene.detruire(); flot.scene = scener(flot.win, flot.hote); } }
function adopter(o) { if (!o) return; etat = o; el.texte.value = o.t; rafraichir(true); }
var memoire = null; try { memoire = JSON.parse(S.lire(CLE)); } catch (e) { /* mémoire abîmée : on repart du message d'accueil */ }
etat = deAdresse() || (memoire && typeof memoire === "object" ? valider(memoire) : etat); el.texte.value = etat.t; el.dit.textContent = "Les lettres se gonflent…"; monter();
S.index(function (ok) {
  if (!ok) { el.dit.textContent = "La liste des images manque\xa0: relancez python _site/generer.py."; return; }
  indexer(); if (!alphabetDemande()) rafraichir(true);
});
el.texte.addEventListener("input", function () { ecrire(el.texte.value); });
racine.addEventListener("change", function (e) { var n = e.target.name, v = e.target.value; if (n === "mv-alph") alphabet(v); else if (n === "mv-h" || n === "mv-f") { etat[n.slice(3)] = n === "mv-h" ? +v : v; rafraichir(); } });
racine.addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b || !TABLE) return;
  if (b.dataset.k) { courant = Array.from(el.scene.querySelectorAll("button")).indexOf(b); changer(+b.dataset.k); el.scene.querySelectorAll("button")[courant].focus({ preventScroll: true }); } else if (b.dataset.export) telecharger(b.dataset.export); else if (b.matches(".mv-hasard")) alphabet("hasard"); else if (b.matches(".mv-flotter")) flotter();
  else if (b.matches(".mv-annuler")) { if (travail) travail.annule = true; } else if (b.matches(".mv-lien")) { try { history.replaceState(null, "", ancre()); } catch (x) { location.hash = ancre(); } S.copier(location.href.split("#")[0] + ancre(), "le lien du message"); if (location.protocol === "file:") el.etat.textContent = "Ce lien ne marche que sur cet ordinateur\xa0: le site y est ouvert depuis un dossier."; }
});
el.scene.addEventListener("keydown", function (e) {
  var b = Array.from(el.scene.querySelectorAll("button")), pas = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -1e3, End: 1e3 }[e.key]; if (!pas || !b.length) return;
  e.preventDefault(); b[courant].tabIndex = -1; courant = Math.max(0, Math.min(b.length - 1, courant + pas)); b[courant].tabIndex = 0; b[courant].focus();
});
window.addEventListener("hashchange", function () { if (!alphabetDemande()) adopter(deAdresse()); });
window.addEventListener("pagehide", function () { if (flot) flot.win.close(); });
var fige = immobile(); function regler() { if (immobile() === fige) return; fige = immobile(); monter(); rafraichir(true); }
D.addEventListener("palier", regler); D.addEventListener("figer", regler); matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", regler);
}
})();
