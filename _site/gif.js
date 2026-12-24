/* Montgolphabet : socle du message volant et de l'ascension (à charger avant eux). Lire et écrire des GIF, faire voler un ballon et sa banderole. window.GIF, sans dépendance.
   GIF.lire(octets) → {w, h, ms, vues: [{px: RGBA composé, ms}]}
   GIF.ecrire(w, h, transparent) → {compter(px), vue(px, ms), fin()} : on compte les couleurs de toutes les vues, puis on les écrit une par une
   GIF.lettre(l) → promesse {b64, w, h, ms, vues} pour une lettre de SITE, tirée de paquets/NN.js
   GIF.vol() → {ballon, plan, onde, pente, peindre, fond, scene…} : le vol, une fonction autonome */
(function () {
"use strict";
var LONG = 4096; // un code LZW tient sur 12 bits

function octets(b64) { var s = atob(b64), o = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; }

/* ------------------------------ lecture */
// Remplit `ix` (un indice de couleur par pixel) ; rend le nombre de pixels lus, moindre si le fichier est coupé
function delzw(o, p, ix) {
  var taille = o[p++], efface = 1 << taille, fin = efface + 1, larg = taille + 1, libre = fin + 1, av = -1, premier = 0, acc = 0, bits = 0, n = 0, bloc = 0, code, c, h;
  var pere = delzw.pere, car = delzw.car, pile = delzw.pile;
  for (c = 0; c < efface; c++) { pere[c] = -1; car[c] = c; }
  for (;;) {
    while (bits < larg) {
      if (!bloc) { bloc = o[p++]; if (!bloc) return n; } // bloc vide ou fin du fichier (undefined)
      if (p >= o.length) return n;
      acc |= o[p++] << bits; bits += 8; bloc--;
    }
    code = acc & ((1 << larg) - 1); acc >>>= larg; bits -= larg;
    if (code === efface) { larg = taille + 1; libre = fin + 1; av = -1; continue; }
    if (code === fin || code > libre || (code === libre && av < 0)) return n; // code impossible : la suite est corrompue
    h = 0; c = code;
    if (code === libre) { pile[h++] = premier; c = av; }
    while (c >= 0) { pile[h++] = car[c]; c = pere[c]; }
    premier = pile[h - 1];
    if (av >= 0 && libre < LONG) { pere[libre] = av; car[libre] = premier; libre++; if (libre === 1 << larg && larg < 12) larg++; }
    av = code;
    while (h && n < ix.length) ix[n++] = pile[--h];
    if (n >= ix.length) return n;
  }
}
delzw.pere = new Int16Array(LONG + 1); delzw.car = new Uint8Array(LONG + 1); delzw.pile = new Uint8Array(LONG + 2);

function sauter(o, p) { while (p < o.length && o[p]) p += o[p] + 1; return p + 1; } // suite de sous-blocs jusqu'au bloc vide

function lire(o) {
  if (!o || o.length < 13 || o[0] !== 71 || o[1] !== 73 || o[2] !== 70) throw new Error("Ce fichier n’est pas un GIF");
  var u16 = function (q) { return o[q] | o[q + 1] << 8; }, w = u16(6), h = u16(8), p = 13, globale = -1, toile = new Uint8ClampedArray(w * h * 4), vues = [], ctl = null;
  if (o[10] & 128) { globale = p; p += 3 << (o[10] & 7) + 1; }
  while (p < o.length) {
    var genre = o[p++];
    if (genre === 0x21) {
      if (o[p] === 0xf9) ctl = { eff: o[p + 2] >> 2 & 7, tr: o[p + 2] & 1 ? o[p + 5] : -1, d: u16(p + 3) * 10 };
      p = sauter(o, p + 1); continue;
    }
    if (genre !== 0x2c) break; // fin du fichier, ou octets parasites : les navigateurs s'arrêtent là aussi
    var x0 = u16(p), y0 = u16(p + 2), lw = u16(p + 4), lh = u16(p + 6), f = o[p + 8], table = globale, avant = null, ix, lus, x, y, i, t, d, q;
    p += 9; if (f & 128) { table = p; p += 3 << (f & 7) + 1; }
    if (p >= o.length || !lw || !lh) break;
    ix = new Uint8Array(lw * lh); lus = delzw(o, p, ix); p = sauter(o, p + 1);
    if (lus < ix.length && vues.length) break; // vue tronquée (53/09, 53/26) : les précédentes suffisent
    ctl = ctl || { eff: 0, tr: -1, d: 0 };
    if (ctl.eff === 3) avant = toile.slice();
    var rang = f & 64 ? entrelace(lh) : null;
    for (i = 0; i < lus; i++) {
      t = ix[i]; if (t === ctl.tr || table < 0) continue;
      y = i / lw | 0; x = x0 + i - y * lw; y = y0 + (rang ? rang[y] : y); if (x >= w || y >= h) continue;
      d = (y * w + x) * 4; q = table + t * 3; toile[d] = o[q]; toile[d + 1] = o[q + 1]; toile[d + 2] = o[q + 2]; toile[d + 3] = 255;
    }
    vues.push({ px: toile.slice(), ms: ctl.d <= 10 ? 100 : ctl.d }); // 0 ou 10 ms : 100 ms, comme les navigateurs
    if (ctl.eff === 2) for (y = y0; y < Math.min(h, y0 + lh); y++) toile.fill(0, (y * w + x0) * 4, (y * w + Math.min(w, x0 + lw)) * 4);
    else if (avant) toile = avant;
    ctl = null;
  }
  if (!vues.length) throw new Error("Ce GIF ne contient aucune vue lisible");
  return { w: w, h: h, vues: vues, ms: vues.length > 1 ? vues.reduce(function (s, v) { return s + v.ms; }, 0) : 0 };
}
function entrelace(h) { var r = []; [[0, 8], [4, 8], [2, 4], [1, 2]].forEach(function (a) { for (var y = a[0]; y < h; y += a[1]) r.push(y); }); return r; }

/* ------------------------------ écriture */
// Coupe médiane sur 32 768 cases (5 bits par couleur), sans tri ; la racine des effectifs évite qu'un grand aplat mange toute la palette
function palette(H, max) {
  var DEC = [10, 5, 0], toutes = [], boites, i, c;
  function boite(l) {
    var b = { l: l, note: -1 }, poids = 0, h = DEC.map(function () { return new Float64Array(32); }), i, k, p;
    for (i = 0; i < l.length; i++) { p = Math.sqrt(H.n[l[i]]); poids += p; for (k = 0; k < 3; k++) h[k][l[i] >> DEC[k] & 31] += p; }
    for (k = 0; k < 3; k++) {
      var mi = 0, ma = 31, s = 0; while (!h[k][mi]) mi++; while (!h[k][ma]) ma--; if ((ma - mi) * Math.sqrt(poids) <= Math.max(0, b.note)) continue;
      b.note = (ma - mi) * Math.sqrt(poids); b.dec = DEC[k]; b.coupe = mi; for (s = h[k][mi]; b.coupe < ma - 1 && s < poids / 2;) s += h[k][++b.coupe];
    }
    return b;
  }
  for (i = 0; i < 32768; i++) if (H.n[i]) toutes.push(i);
  boites = toutes.length ? [boite(toutes)] : [];
  while (boites.length && boites.length < max) {
    var b = boites[0], g = [], d = []; for (i = 1; i < boites.length; i++) if (boites[i].note > b.note) b = boites[i];
    if (b.note < 0) break;
    for (i = 0; i < b.l.length; i++) { c = b.l[i]; ((c >> b.dec & 31) <= b.coupe ? g : d).push(c); }
    boites.splice(boites.indexOf(b), 1, boite(g), boite(d));
  }
  return boites.map(function (b) { var t = 0, r = 0, v = 0, n = 0; b.l.forEach(function (c) { t += H.n[c]; r += H.r[c]; v += H.v[c]; n += H.b[c]; }); return [Math.round(r / t), Math.round(v / t), Math.round(n / t)]; });
}

function ecrire(w, h, transparent) {
  var H = { n: new Uint32Array(32768), r: new Float64Array(32768), v: new Float64Array(32768), b: new Float64Array(32768) }, pal = null, proche = null, sortie = new Uint8Array(1 << 16), p = 0;
  var avant = null, table = new Uint32Array(1 << 20), gen = 0; // table[préfixe, couleur] = génération et code : rien à effacer entre deux dictionnaires
  function o() { for (var i = 0; i < arguments.length; i++) { if (p === sortie.length) { var g = new Uint8Array(p * 2); g.set(sortie); sortie = g; } sortie[p++] = arguments[i]; } }
  function mot(v) { o(v & 255, v >> 8); }
  function compter(px) {
    for (var i = 0; i < px.length; i += 4) if (px[i + 3] > 127) { var k = px[i] >> 3 << 10 | px[i + 1] >> 3 << 5 | px[i + 2] >> 3; H.n[k]++; H.r[k] += px[i]; H.v[k] += px[i + 1]; H.b[k] += px[i + 2]; }
  }
  function indice(k) { // couleur de palette la plus proche d'une case, cherchée une seule fois
    var n = H.n[k], c = n ? [H.r[k] / n, H.v[k] / n, H.b[k] / n] : [(k >> 10) * 8 + 4, (k >> 5 & 31) * 8 + 4, (k & 31) * 8 + 4], mieux = 1e9, r = 0;
    for (var i = 0; i < pal.length; i++) { var a = c[0] - pal[i][0], b = c[1] - pal[i][1], e = c[2] - pal[i][2], d = 2 * a * a + 4 * b * b + 3 * e * e; if (d < mieux) { mieux = d; r = i; } }
    return proche[k] = r + 1; // 0 = transparent, ou « inchangé depuis la vue d'avant »
  }
  function entete() {
    pal = palette(H, 255); proche = new Uint8Array(32768); var b = 2; while (1 << b < pal.length + 1) b++; entete.bits = b;
    "GIF89a".split("").forEach(function (c) { o(c.charCodeAt(0)); }); mot(w); mot(h); o(0xf0 | b - 1, 0, 0);
    for (var i = 0; i < 1 << b; i++) { var c = pal[i - 1] || [0, 0, 0]; o(c[0], c[1], c[2]); }
    o(0x21, 0xff, 11); "NETSCAPE2.0".split("").forEach(function (c) { o(c.charCodeAt(0)); }); o(3, 1, 0, 0, 0); // boucle sans fin
  }
  function vue(px, ms) {
    if (!pal) { if (!H.n.some(Boolean)) compter(px); entete(); }
    var ix = new Uint8Array(w * h), i, x, y, x0 = w, y0 = h, x1 = -1, y1 = -1, k, v;
    for (i = 0; i < ix.length; i++) if (px[i * 4 + 3] > 127) { k = px[i * 4] >> 3 << 10 | px[i * 4 + 1] >> 3 << 5 | px[i * 4 + 2] >> 3; ix[i] = proche[k] || indice(k); }
    for (y = 0, i = 0; y < h; y++) for (x = 0; x < w; x++, i++) if (transparent ? ix[i] : !avant || ix[i] !== avant[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } // seul le rectangle utile est écrit
    if (x1 < 0) x0 = y0 = x1 = y1 = 0;
    o(0x21, 0xf9, 4, (transparent ? 2 : 1) << 2 | 1); mot(Math.round(ms / 10)); o(0, 0);
    o(0x2c); mot(x0); mot(y0); mot(x1 - x0 + 1); mot(y1 - y0 + 1); o(0);
    var z = new Uint8Array((x1 - x0 + 1) * (y1 - y0 + 1)), n = 0;
    for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) { v = ix[y * w + x]; z[n++] = !transparent && avant && avant[y * w + x] === v ? 0 : v; }
    lzw(z, entete.bits); avant = ix;
  }
  function lzw(z, taille) {
    var efface = 1 << taille, larg = taille + 1, libre = efface + 2, acc = 0, bits = 0, bloc = new Uint8Array(255), nb = 0, pre = z[0], i, k, t;
    function oct(v) { bloc[nb++] = v; if (nb === 255) vider(); }
    function vider() { if (!nb) return; o(nb); for (var j = 0; j < nb; j++) o(bloc[j]); nb = 0; }
    function code(c) { acc |= c << bits; bits += larg; while (bits >= 8) { oct(acc & 255); acc >>>= 8; bits -= 8; } }
    o(taille); gen++; code(efface);
    for (i = 1; i < z.length; i++) {
      k = pre << 8 | z[i]; t = table[k];
      if (t >>> 12 === gen) { pre = t & 4095; continue; }
      code(pre); pre = z[i];
      if (libre < LONG) { table[k] = gen << 12 | libre; if (libre++ === 1 << larg) larg++; }
      else { code(efface); gen++; larg = taille + 1; libre = efface + 2; }
    }
    code(pre); code(efface + 1); if (bits) oct(acc & 255); vider(); o(0);
  }
  return { compter: compter, vue: vue, fin: function () { o(0x3b); return sortie.slice(0, p); }, get couleurs() { return pal ? pal.length : 0; } };
}

/* ------------------------------ le vol : ballon, tissu et lettres
   Cette fonction ne connaît rien du dehors : son texte est recopié tel quel dans la page HTML exportée, et elle sert aussi à la fenêtre volante, au GIF et au PNG. */
function vol() {
  var GORES = ["#ff7b1c", "#ff8fb8", "#ff5e62", "#7a3fa3"], CIEL = [[0, "#1a0a14"], [0.34, "#5a2a78"], [0.62, "#c9487a"], [0.84, "#ff7b1c"], [1, "#ffb36b"]], TAU = 2 * Math.PI;

  // Un mouvement de période voisine de `s` secondes, accordé pour revenir à son départ au bout de T : le GIF boucle sans saut
  function rythme(T) { function w(s) { return TAU * Math.max(1, Math.round(T / s)) / T; } return { a: w(1.7), b: w(1.13), n: w(4.2), f: w(0.47), g: w(0.73) }; }

  // l : [{r: largeur / hauteur} | {esp: 1} | {saut: 1}]. Un mot n'est coupé que s'il ne tient pas seul sur une ligne, lettres déjà réduites
  function plan(l, larg, H) {
    var MIN = 22, haut = larg < 640, m = haut ? 8 : 16, essai, P, gap, dispo, rb, x0, p, lignes, ligne, mots, mot, blanc;
    function lw(k) { return Math.max(0.4, l[k].r) * H; }
    function long(t) { return t.reduce(function (s, k) { return s + lw(k) + gap; }, -gap); }
    for (essai = 0; essai < 4; essai++) {
      gap = H * 0.07; p = H * 0.28; rb = Math.max(36, Math.min(haut ? 50 : 96, H)); x0 = haut ? m + 5 : m + rb * 2 + H * 0.55; dispo = larg - x0 - m - 2 * p - H * 0.4;
      mots = []; mot = null; blanc = 0;
      l.forEach(function (q, k) {
        if (q.saut) { mots.push({ saut: 1 }); mot = null; blanc = 0; } else if (q.esp) { mot = null; blanc += H * 0.45; }
        else { if (!mot) { mots.push(mot = { k: [], av: blanc }); blanc = 0; } mot.k.push(k); }
      });
      var pire = mots.reduce(function (s, q) { var w = q.k ? long(q.k) : 0; return w * MIN <= dispo * H ? Math.max(s, w) : s; }, 0); // un mot trop long même à la taille minimale sera coupé : il ne rapetisse pas les autres
      if (pire <= dispo || H <= MIN) break;
      H = Math.max(MIN, H * dispo / pire * 0.98);
    }
    lignes = [ligne = { k: [], x: [], w: 0 }];
    function neuve() { lignes.push(ligne = { k: [], x: [], w: 0 }); }
    function mettre(k, av) { ligne.x.push(ligne.w + av); ligne.k.push(k); ligne.w += av + lw(k); }
    mots.forEach(function (q) {
      if (q.saut) return neuve();
      if (ligne.w && ligne.w + q.av + long(q.k) > dispo) neuve();
      q.k.forEach(function (k, i) { var av = i ? gap : ligne.w ? q.av : 0; if (ligne.w && ligne.w + av + lw(k) > dispo) { neuve(); av = 0; } mettre(k, av); });
    });
    var large = lignes.reduce(function (s, q) { return Math.max(s, q.w); }, H * 2), lh = H * 1.16, ch = lignes.length * lh + p * 1.1, amp = H * 0.2 + 8;
    P = { H: H, haut: haut, rb: rb, x0: x0, x1: x0 + large + 2 * p + H * 0.4, lettres: [], lignes: lignes.length };
    P.h = haut ? m * 2 + rb * 3.15 + ch + 2 * amp : Math.max(ch + 2 * amp, rb * 3.5) + 2 * m;
    P.y0 = haut ? P.h - m - amp - ch : (P.h - ch) / 2; P.y1 = P.y0 + ch; P.w = P.x1 + m;
    P.bx = haut ? x0 + rb * 1.3 : m + rb; P.by = haut ? m + rb * 1.08 : P.h / 2 - rb * 0.6;
    lignes.forEach(function (q, j) { q.k.forEach(function (k, i) { P.lettres.push({ k: k, w: lw(k), x: x0 + p + (large - q.w) / 2 + q.x[i] + lw(k) / 2, y: P.y0 + p * 0.55 + lh * (j + 0.5) }); }); });
    return P;
  }

  // Le tissu : une onde part de la hampe et grandit vers la queue ; f = force du vent
  function onde(P, x, t, R, f) {
    var d = Math.max(0, x - P.x0), k = TAU / (P.H * 4.8), A = P.H * 0.1 * f * (1 - Math.exp(-d / (P.H * 2.4)));
    return A * (Math.sin(d * k - R.a * t) + 0.38 * Math.sin(d * k * 2.1 - R.b * t + 1)) + P.rb * 0.035 * Math.sin(R.n * t);
  }
  function pente(P, x, t, R, f) { return (onde(P, x + 2, t, R, f) - onde(P, x - 2, t, R, f)) / 4; }

  function flamme(c, x, y, r, t, R) { // cœur clair, bords saturés ; vacille à 2,1 et 1,4 fois par seconde, de quelques pour cent
    var v = 1 + 0.09 * Math.sin(R.f * t) + 0.07 * Math.sin(R.g * t + 1);
    [["#ff5e62", 1], ["#ff7b1c", 0.72], ["#fff3c4", 0.4]].forEach(function (q) {
      var h = r * 0.62 * q[1] * v, l = r * 0.17 * q[1]; c.fillStyle = q[0]; c.beginPath(); c.moveTo(x, y - h);
      c.bezierCurveTo(x + l * 0.5, y - h * 0.6, x + l * 1.5, y - h * 0.1, x, y); c.bezierCurveTo(x - l * 1.5, y - h * 0.1, x - l * 0.5, y - h * 0.6, x, y - h); c.fill();
    });
  }
  function ballon(c, x, y, r, t, R) {
    function rayon(v) { return v < 0.6 ? Math.sqrt(1 - v * v) : 0.8 - 0.75 * (v - 0.6); } // une sphère, puis le cône tangent jusqu'à la bouche
    var i, j, n = 8, bas = 1.25;
    for (i = 0; i < n; i++) {
      var a = Math.sin(-Math.PI / 2 + Math.PI * i / n), b = Math.sin(-Math.PI / 2 + Math.PI * (i + 1) / n);
      c.beginPath(); for (j = 0; j <= 20; j++) { var v = -1 + (bas + 1) * j / 20; c.lineTo(x + r * rayon(v) * a, y + r * v); } for (j = 20; j >= 0; j--) { v = -1 + (bas + 1) * j / 20; c.lineTo(x + r * rayon(v) * b + 0.4, y + r * v); }
      c.fillStyle = GORES[i % 4]; c.fill();
    }
    c.beginPath(); for (j = 0; j <= 20; j++) { v = -1 + (bas + 1) * j / 20; c.lineTo(x - r * rayon(v), y + r * v); } for (j = 20; j >= 0; j--) { v = -1 + (bas + 1) * j / 20; c.lineTo(x + r * rayon(v), y + r * v); }
    var g = c.createRadialGradient(x, y + r * 1.1, r * 0.1, x, y + r * 0.7, r * 1.8), q = 0.6 + 0.06 * Math.sin(R.f * t); // la toile translucide s'éclaire par la flamme
    g.addColorStop(0, "rgba(255,243,196," + q.toFixed(3) + ")"); g.addColorStop(0.55, "rgba(255,179,107,.12)"); g.addColorStop(1, "rgba(26,10,20,.34)"); c.fillStyle = g; c.fill();
    c.strokeStyle = "#a65a2a"; c.lineWidth = Math.max(1, r * 0.022);
    [-1, -0.35, 0.35, 1].forEach(function (s) { c.beginPath(); c.moveTo(x + s * r * 0.31, y + r * bas); c.lineTo(x + s * r * 0.2, y + r * 1.78); c.stroke(); });
    flamme(c, x, y + r * 1.72, r, t, R);
    c.fillStyle = "#8a4b24"; c.beginPath(); c.moveTo(x - r * 0.24, y + r * 1.76); c.lineTo(x + r * 0.24, y + r * 1.76); c.lineTo(x + r * 0.19, y + r * 2.08); c.quadraticCurveTo(x, y + r * 2.14, x - r * 0.19, y + r * 2.08); c.fill();
    c.fillStyle = "#e0a15a"; c.fillRect(x - r * 0.26, y + r * 1.74, r * 0.52, Math.max(2, r * 0.06));
  }

  // Tout sauf les lettres. V : étendue du moment, quand la banderole s'allonge à l'écran ; ciel : deux ballons lointains
  function peindre(c, P, t, R, f, V, ciel) {
    V = V || P; f = f || 1; var bx = P.bx + P.rb * 0.03 * Math.cos(R.n * t), by = P.by + P.rb * 0.06 * Math.sin(R.n * t + 0.8), x, i, n;
    if (ciel && P.y0 > 62) { c.globalAlpha = 0.55; ballon(c, P.w * 0.93, P.h * 0.13, 9, t, R); ballon(c, P.w * 0.62, P.h * 0.07 + 8, 6, t, R); c.globalAlpha = 1; }
    function y(x, base) { return base + onde(P, x, t, R, f); }
    var x1 = V.x1, q = P.H * 0.4, ax = bx + (P.haut ? 0 : P.rb * 0.2), ay = by + P.rb * 1.95;
    c.strokeStyle = "#c07a3e"; c.lineWidth = Math.max(1.5, P.H * 0.03); c.lineCap = "round"; // les filins, un peu lâches
    (P.haut ? [[P.x0, P.y0 - 5], [P.x0 + (x1 - P.x0) * 0.62, P.y0]] : [[P.x0, P.y0 - 5], [P.x0, V.y1 + 5]]).forEach(function (a) { var yy = y(a[0], a[1]); c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + a[0]) / 2, Math.max(ay, yy) * 0.5 + (ay + yy) * 0.25 + P.H * 0.06, a[0], yy); c.stroke(); });
    ballon(c, bx, by, P.rb, t, R);
    c.beginPath(); for (x = P.x0; x < x1; x += 6) c.lineTo(x, y(x, P.y0)); c.lineTo(x1, y(x1, P.y0)); c.lineTo(x1 - q, y(x1 - q, (P.y0 + V.y1) / 2)); for (x = x1; x > P.x0; x -= 6) c.lineTo(x, y(x, V.y1)); c.lineTo(P.x0, y(P.x0, V.y1)); c.closePath();
    c.fillStyle = "#fff3e6"; c.fill();
    var g = c.createLinearGradient(P.x0, 0, x1, 0); n = Math.max(6, Math.min(90, Math.round((x1 - P.x0) / 12))); // les plis : ombre sur les pentes qui tournent le dos au couchant
    for (i = 0; i <= n; i++) { var s = pente(P, P.x0 + (x1 - P.x0) * i / n, t, R, f); g.addColorStop(i / n, s > 0 ? "rgba(122,63,163," + Math.min(0.34, s * 1.5).toFixed(3) + ")" : "rgba(255,143,90," + Math.min(0.2, -s * 0.8).toFixed(3) + ")"); }
    c.fillStyle = g; c.fill(); c.lineJoin = "round"; c.lineWidth = Math.max(2, P.H * 0.05); c.strokeStyle = "#e2603a"; c.stroke();
    c.strokeStyle = "#7a3fa3"; c.lineWidth = Math.max(4, P.H * 0.1); c.beginPath(); c.moveTo(P.x0, y(P.x0, P.y0 - 7)); c.lineTo(P.x0, y(P.x0, V.y1 + 7)); c.stroke();
  }

  function fond(c, w, h, nom) { // nom : « ciel », une couleur, ou vide = transparent
    if (!nom) return; c.fillStyle = nom;
    if (nom === "ciel") { c.fillStyle = c.createLinearGradient(0, 0, 0, h); CIEL.forEach(function (q) { c.fillStyle.addColorStop(q[0], q[1]); }); }
    c.fillRect(0, 0, w, h);
  }
  function fondCss(nom) { return nom === "ciel" ? "linear-gradient(" + CIEL.map(function (q) { return q[1] + " " + q[0] * 100 + "%"; }).join(",") + ")" : nom || "transparent"; }

  // Longueurs communes au début et à la fin de deux listes : ce qui n'a pas changé quand on tape au milieu
  function communs(a, b) { var n = Math.min(a.length, b.length), d = 0, f = 0; while (d < n && a[d] === b[d]) d++; while (f < n - d && a[a.length - 1 - f] === b[b.length - 1 - f]) f++; return [d, f]; }

  // Une banderole vivante dans `hote`, dans n'importe quelle fenêtre. o : {fige, bouton, fixe(l, canvas)}. poser([{src, r, nom, k} | {esp} | {saut}], {H, fond})
  function scene(win, hote, o) {
    var doc = win.document, toile = doc.createElement("canvas"), c = toile.getContext("2d"), R = rythme(1e4), P = null, V = null, U = [], id = 0, avant = 0, t = 0.6, vent = 0, vv = 0, vu = true, liste = [], reg = {}, large = 0, dpr = 1, sx = null;
    toile.setAttribute("aria-hidden", "true"); toile.style.cssText = "position:absolute;left:0;top:0;pointer-events:none"; hote.style.position = "relative"; hote.style.overflow = "hidden"; hote.appendChild(toile);
    function tuile(l) {
      var e = doc.createElement(o.bouton ? "button" : "span"), im = doc.createElement("img"), cv; if (o.bouton) e.type = "button";
      e.className = "mv-lettre"; e.style.cssText = "position:absolute;left:0;top:0;margin:0;padding:0;border:0;background:none;display:block";
      im.alt = ""; im.draggable = false; im.src = l.src;
      if (o.fige) { cv = doc.createElement("canvas"); im.onload = function () { if (cv.dataset.fixe) return; cv.width = im.naturalWidth; cv.height = im.naturalHeight; cv.getContext("2d").drawImage(im, 0, 0); }; if (o.fixe) o.fixe(l, cv); }
      (cv || im).style.cssText = "display:block;width:100%;height:100%;object-fit:contain;pointer-events:none"; e.appendChild(cv || im);
      return { src: l.src, e: e, ne: t, x: null, y: 0, vx: 0, vy: 0 };
    }
    function poser(l, r) {
      liste = l; reg = r; var neufs = l.filter(function (q) { return q.src; }), cc = communs(U.map(function (u) { return u.src; }), neufs.map(function (q) { return q.src; })), fin = U.splice(U.length - cc[1]), suite = fin.length ? fin[0].e : null;
      U.splice(cc[0]).forEach(function (u) { u.e.remove(); });
      neufs.slice(cc[0], neufs.length - cc[1]).forEach(function (q) { var u = tuile(q); hote.insertBefore(u.e, suite); U.push(u); });
      U = U.concat(fin); U.forEach(function (u, i) { u.e.dataset.k = neufs[i].k; if (o.bouton) u.e.setAttribute("aria-label", neufs[i].nom); });
      hote.style.background = fondCss(r.fond); vv += 1.6; placer();
    }
    function placer() {
      large = hote.clientWidth; if (!large || !reg.H) return; // masqué, ou rien n’est encore posé
      P = plan(liste, large, reg.H); dpr = Math.min(2, win.devicePixelRatio || 1); toile.width = large * dpr; toile.height = P.h * dpr; toile.style.width = large + "px"; toile.style.height = P.h + "px"; hote.style.height = P.h + "px";
      var ox = Math.max(0, (large - P.w) / 2); if (!V || o.fige) V = { x1: P.x1, y1: P.y1, ox: ox, vx1: 0, vy1: 0, vox: 0 }; V.but = ox;
      U.forEach(function (u, i) { var q = P.lettres[i]; if (u.x === null || o.fige) { u.x = q.x; u.y = q.y; } u.e.style.width = q.w + "px"; u.e.style.height = P.H + "px"; });
      dessiner(0); programmer();
    }
    function ressort(z, k, but, dt) { z["v" + k] += ((but - z[k]) * 150 - z["v" + k] * 19) * dt; z[k] += z["v" + k] * dt; }
    function dessiner(dt) {
      if (dt) { ressort(V, "x1", P.x1, dt); ressort(V, "y1", P.y1, dt); ressort(V, "ox", V.but, dt); vv += (-vent * 26 - vv * 3.2) * dt; vent += vv * dt; }
      var f = Math.max(0.35, Math.min(2.1, 1 + vent + 0.22 * Math.sin(t * 0.37) * Math.sin(t * 0.83))); // rafales lentes
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, large, P.h); c.translate(V.ox, 0); peindre(c, P, t, R, f, V, reg.fond === "ciel");
      U.forEach(function (u, i) {
        var q = P.lettres[i], a = t - u.ne, g = o.fige || a > 1.2 ? 1 : 1 - Math.exp(-6 * a) * Math.cos(11 * a); if (dt) { ressort(u, "x", q.x, dt); ressort(u, "y", q.y, dt); }
        u.e.style.transform = "matrix(" + [g, (g * pente(P, u.x, t, R, f)).toFixed(4), 0, g, (V.ox + u.x - q.w / 2).toFixed(2), (u.y + onde(P, u.x, t, R, f) - P.H / 2).toFixed(2)].join(",") + ")";
      });
    }
    function boucle(h) { id = 0; var dt = Math.min(0.032, Math.max(0, (h - avant) / 1000)); avant = h; t += dt; dessiner(dt); programmer(); }
    function programmer() { if (!id && P && vu && !o.fige) id = win.requestAnimationFrame(boucle); }
    function souffle(e) { if (sx !== null) vv += Math.min(0.5, Math.abs(e.clientX - sx) / 160); sx = e.clientX; } // la main brasse l'air
    var ro = new win.ResizeObserver(function () { if (hote.clientWidth !== large) placer(); }), io = new win.IntersectionObserver(function (l) { vu = l[l.length - 1].isIntersecting; programmer(); });
    ro.observe(hote); io.observe(hote); hote.addEventListener("pointermove", souffle);
    return { poser: poser, get plan() { return P; }, get boucle() { return !!id; }, detruire: function () { win.cancelAnimationFrame(id); id = 0; P = null; ro.disconnect(); io.disconnect(); hote.removeEventListener("pointermove", souffle); hote.textContent = ""; } };
  }
  return { rythme: rythme, plan: plan, onde: onde, pente: pente, ballon: ballon, peindre: peindre, fond: fond, communs: communs, scene: scene };
}

/* ------------------------------ paquets : les octets d'une lettre du site */
var enCours = {};
function lettre(l) {
  var S = window.SITE, a = S.ALPH[l.a], num = a.num;
  enCours[num] = enCours[num] || new Promise(function (oui, non) {
    if (window.PAQUETS && window.PAQUETS[num]) return oui();
    S.script(S.chemin("_site/paquets/" + num + ".js"), function () {
      if (window.PAQUETS && window.PAQUETS[num]) return oui();
      delete enCours[num]; // un nouvel essai reste possible après le calcul des paquets
      var e = new Error("Les images de «\xa0" + a.nom + "\xa0» ne sont pas prêtes\xa0: lancez python _site/paquets.py"); e.name = "PaquetManquant"; non(e);
    });
  });
  return enCours[num].then(function () { var b64 = window.PAQUETS[num][l.r], g = lire(octets(b64)); g.b64 = b64; return g; });
}

window.GIF = { octets: octets, lire: lire, ecrire: ecrire, lettre: lettre, vol: vol };
})();
