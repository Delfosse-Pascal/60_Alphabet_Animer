/* Montgolphabet : « la montgolfiade ». Chaque image est un ballon ; plus il vole haut, plus elle est rapide. Places et vignettes : atlas.js. */
(function () {
"use strict";
var { min, max, sin, cos, floor, abs, hypot, exp, sqrt, pow } = Math;
var D = document, H = D.documentElement, S = window.SITE, zone = D.getElementById("ciel");
if (!zone || !S) return;
var E = window.EFFETS = window.EFFETS || {}, CARTE = zone.dataset.vue === "carte", ADRESSE = (D.currentScript && D.currentScript.src || "_site/ciel.js").replace("ciel.js", "atlas.js");
var api = E.ciel = { mode: "attente", nb: 0, images: 0, rangement: "lettre", choisi: null, visibles: 0, fige: false, ranger, lancer, montrer, plein, figer, reprendre, choisir: i => choisir(i),
  ballon: i => L[i] ? { x: SX[i], y: SY[i], r: SR[i], altitude: T[i * DIMS + 1], flamme: FL[i], avant: P[i * DIMS + 3] } : null };
var borner = (v, a, b) => min(b, max(a, v)), nb = n => n.toLocaleString("fr-FR"), cibler = x => x.focus({ preventScroll: true }), pixels = v => v.toFixed(1) + "px";

/* Shaders */
var COMMUN = `#version 300 es
precision highp float;uniform vec2 res,page;uniform vec3 cam,pal[4];uniform float t,jour,large,force,cols;const float HZ=.27;
#define fond pal[0]
#define g1 pal[1]
#define g2 pal[2]
#define g3 pal[3]
float h1(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
vec3 voute(float h){ // le crépuscule, puis le matin
vec3 n=mix(mix(g1*vec3(.98,.86,.8),g2*.86,smoothstep(0.,.2,h)),g3*.72,smoothstep(.12,.5,h)),j=mix(vec3(1.,.95,.86),mix(vec3(1.),g2,.3),smoothstep(0.,.42,h));
return mix(mix(n,fond*1.5,smoothstep(.36,1.,h)),mix(j,mix(vec3(1.),g3,.34),smoothstep(.3,1.05,h)),jour);}
`, VS_CIEL = `#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`, FS_CIEL = COMMUN + `out vec4 o;float fbm(vec2 p){float v=0.,a=.5;for(int k=0;k<5;k++){v+=a*bruit(p);p=p*2.03+1.7;a*=.5;}return v;}
void main(){vec2 f2=gl_FragCoord.xy,u=f2/res;float asp=res.x/res.y,x=(u.x-.5)*asp/cam.z,y=(u.y-.5)/cam.z+cam.y,h=(y-HZ)/(1.-HZ),lx=(cam.x-.5)*large,px=1.4/(res.y*cam.z);
vec2 q=vec2(x+lx*.18,y);float d=length((q-vec2(.24*asp,HZ+.05))*vec2(1.,1.2));vec3 c=voute(h); // le lointain glisse cinq fois moins vite que les ballons
c+=mix(g1*vec3(1.,.8,.6),vec3(.5,.45,.35),jour)*(exp(-d*3.4)*.62+exp(-d*11.)*.5);c=mix(c,vec3(1.,.95,.83),smoothstep(.062,.056,d)*.95);
float nu=smoothstep(.46,.8,fbm(vec2(q.x*1.9-t*.011,y*6.5+q.x*.5)))*smoothstep(-.02,.2,h)*smoothstep(1.25,.45,h)*(.55+.7*fbm(vec2(q.x*3.1-t*.017,y*15.)));
c=mix(c,mix(mix(g3*.62,mix(g1,vec3(1.,.8,.66),.35),exp(-d*1.7)),vec3(1.,.985,.96),jour),nu*.66);
vec2 g=floor(f2/5.);float e=h1(g+7.);if(e>.9965)c+=vec3(1.,.9,.82)*(1.-jour)*smoothstep(.45,1.,h)*(.35+.3*sin(t*.8+e*9e3))*smoothstep(3.,.5,length(f2-g*5.-2.5));
for(float f=0.;f<4.;f++){ // quatre collines, la brume à leur pied
float cx=x+lx*(.3+.23*f),b=y-HZ-.075+.034*f-(fbm(vec2(cx*(1.1+.75*f)+f*9.3,f*3.1))-.47)*(.2-.036*f);
vec3 k=mix(mix(voute(.1)*.6,vec3(.085,.028,.066),f/3.),mix(voute(.35)*vec3(.95,.9,.93),vec3(.7,.5,.58),f/3.),jour);
c=mix(c,mix(k,voute(.02),(.42-.09*f)*smoothstep(0.,-.13,b)*fbm(vec2(cx*2.3-t*.02*(f+1.),y*9.+f))),smoothstep(px,-px,b));}
c+=mix(g1*.22,vec3(.1,.06,.05),jour)*clamp(1.-y/HZ,0.,1.)*fbm(vec2((x+lx)*3.,y*22.))*(.5+force);o=vec4(c+(h1(f2)-.5)/160.,1.);}`;
// Un ballon, en rayons : sphère, cône tangent, bouche à -1,25, nacelle à -1,83
var VS_BALLON = COMMUN + `layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform sampler2D infos;out vec2 p;flat out vec3 k1,k2,br;flat out vec4 e;flat out vec2 cel;flat out float ton,px;
void main(){int i=int(abs(b.w))-1,n=int(cols);p=vec2(gl_VertexID&1,gl_VertexID>>1)*vec2(2.4,3.24)-vec2(1.2,2.12);float c=cos(a.w),s=sin(a.w),h=((.5-a.y/page.y)/cam.z+cam.y-HZ)/(1.-HZ);
gl_Position=vec4((vec2(c*p.x+s*p.y,c*p.y-s*p.x)*a.z+vec2(a.x,page.y-a.y))/page*2.-1.,0.,1.);vec4 d=texelFetch(infos,ivec2(i,0),0);k1=d.rgb;ton=d.a;k2=texelFetch(infos,ivec2(i,1),0).rgb;
cel=vec2(i%n,i/n);e=vec4(b.xyz,step(0.,b.w));px=page.y/(a.z*res.y);br=voute(max(.03,h))*mix(mix(.45,.92,jour),1.,smoothstep(-.12,.02,h));}`;
var FS_BALLON = COMMUN + `in vec2 p;flat in vec3 k1,k2,br;flat in vec4 e;flat in vec2 cel;flat in float ton,px;uniform sampler2D atlas;out vec4 o;vec4 c=vec4(0.);
void sur(vec3 v,float a){a=clamp(a,0.,1.);c=vec4(v*a+c.rgb*(1.-a),a+c.a*(1.-a));}
void main(){float y=p.y,ax=abs(p.x),f=e.x,gros=smoothstep(.1,.03,px),pi=0.;bool haut=y>-.69;float w=haut?sqrt(max(0.,1.-y*y)):(y+1.45)*.952,env=clamp(.5-max(haut?length(p)-1.:(ax-w)*.724,-1.25-y)/px,0.,1.);
if(y<-1.05){if(y>-1.7)sur(mix(vec3(.16,.07,.08),vec3(.34,.2,.17),jour),(.5+(.012-abs(ax-mix(.14,.2,(y+1.68)/.43)))/px)*min(1.,.05/px)); // cordes, puis nacelle d'osier
vec2 r=abs(p+vec2(0.,1.83))-vec2(.15,.13);sur(mix(vec3(.4,.21,.13),vec3(.62,.4,.25),jour)*(.72+.5*f)*(1.-.25*gros*step(.5,fract(y*13.)))*(y>-1.72?.62:1.),.5-(length(max(r,0.))-.045)/px);}
if(f>.02){float v=(y+1.66)/(.2+.5*f);if(v>0.&&v<1.){ // la flamme
float q=abs(p.x+(bruit(vec2(t*2.3+k1.r*40.,v*2.6-t*2.))-.5)*.13*v)/max(sin(pow(v,.62)*3.1416)*(.065+.075*f),.001);
sur(mix(mix(g2,g1,.55+.45*sin(t*1.3+k2.g*9.)),vec3(1.,.95,.84),smoothstep(.75,.05,q)*(1.-.55*v))*1.08,smoothstep(1.,.55,q)*min(1.,f*1.7));}
c.rgb+=mix(g1,g2,.35)*f*mix(.75,.3,jour)*exp(-length(vec2(p.x*2.7,y*2.2+3.08))*2.3)*smoothstep(1.2,.8,ax);}
if(env>0.){ // huit fuseaux
float u=clamp(p.x/max(w,.001),-1.,1.),cu=sqrt(1.-u*u),s=asin(u)*2.5465,fw=clamp(px*2.6/max(w*cu,.02),.01,1.);vec3 n=haut?vec3(p,sqrt(max(0.,1.-dot(p,p)))):vec3(u*.724,-.69,cu*.724);
float raie=mix(smoothstep(.5-fw*.5,.5+fw*.5,abs(fract(s*.5+.25)-.5)*2.),.5,smoothstep(.6,1.,fw)),di=.5+.5*dot(n,normalize(mix(vec3(.66,-.18,.55),vec3(.45,.66,.62),jour))),lu=f*exp(-(y+1.25)*mix(.72,1.5,jour));di*=di;
vec3 v=mix(k1,k2,raie)*(mix(.34,.6,jour)+mix(.86,.62,jour)*di)*(1.-gros*.32*smoothstep(.1+fw,0.,abs(fract(s+.5)-.5)))*(y<-1.1?.6:1.);
v+=(k1*.75+k2*.35+g1*.34)*lu*mix(1.05,.42,jour)+mix(mix(g1,vec3(1.,.8,.7),.35),vec3(1.),jour)*pow(1.-n.z,3.)*(.16+.55*di); // lueur, puis liseré
vec2 q=(p-vec2(0.,.05))/.66,uv=q/1.72+.5;float sq=pow(dot(q*q,q*q),.25)-1.;pi=clamp(.5-sq*.66/px,0.,1.);vec3 pt=mix(vec3(.149,.055,.122),vec3(1.,.965,.91),ton); // la lettre, cousue sur une pièce claire ou sombre
if(e.w>0.&&min(uv.x,uv.y)>0.&&max(uv.x,uv.y)<1.){vec4 x=texture(atlas,(cel+clamp(vec2(uv.x,1.-uv.y),.02,.98))/cols,-.6);pt=x.rgb+pt*(1.-x.a);}
v=mix(v,mix(k2,vec3(ton),.45)*(.5+.5*di),gros*clamp(.5-(abs(sq-.02)-.05)*.66/px,0.,1.)*.8);sur(mix(v,pt*(.9+.14*di)+g1*.1*lu,pi),env);}
o=vec4(mix(c.rgb,br*c.a,e.y*mix(.56,.34,pi)),c.a)*e.z;}`;

/* La page */
var bouton = (a, texte, v, plus) => `<button type="button" data-a="${a}"${v == null ? "" : ` data-v="${v}" aria-pressed="false"`}${plus || ""}>${texte}</button>`;
var RANGS = { lettre: "Par lettre", alphabet: "Par alphabet", couleur: "Par couleur", ressemblance: "Par ressemblance" };
zone.insertAdjacentHTML("beforeend", `<div class="ciel-scene" tabindex="0" role="application" aria-label="Ciel de montgolfières" aria-describedby="ciel-legende ciel-aide" data-curseur="viser"><canvas class="ciel-toile" aria-hidden="true"></canvas><canvas class="ciel-toile ciel-repli" aria-hidden="true" hidden></canvas>
<div class="ciel-echelle" aria-hidden="true"></div><img class="ciel-vraie" alt=""><div class="ciel-etiquette" hidden><b></b><span></span></div>${bouton("veille", "Quitter la veille")}<div class="ciel-reperes" aria-hidden="true"></div></div>
<div class="ciel-signes" role="group" aria-label="Faire venir les ballons d’un signe">${[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"].map(s => bouton("signe", s, s)).join("")}${bouton("signe", "?!", "signe", ' aria-label="Ponctuation et dessins"')}</div>
<div class="ciel-commandes" role="group" aria-label="Commandes du ciel">${Object.keys(RANGS).map(r => bouton("ranger", RANGS[r], r)).join("")}${bouton("souffler", "Souffler", null, ' title="Gardez le bouton appuyé"')}${bouton("figer", "Figer le ciel", "")}
${CARTE ? bouton("moins", "Dézoomer") + bouton("plus", "Zoomer") + bouton("tout", "Vue d’ensemble") + bouton("veille", "Veille plein écran") : ""}</div>
<p class="ciel-legende" id="ciel-legende">Les ballons se préparent.</p><p id="ciel-aide">${zone.dataset.aide || ""}</p>
<p class="ciel-dire" role="status"></p><details class="ciel-liste" hidden><summary></summary><ul></ul></details>`);
var [scene, toile, toile2, echelle, vraie, etiq, reperes, legende, dire, liste] = "scene toile repli echelle vraie etiquette reperes legende dire liste".split(" ").map(n => zone.querySelector(".ciel-" + n)), souffleur = zone.querySelector("[data-a=souffler]");
var presser = (a, v) => zone.querySelectorAll(`[data-a=${a}]`).forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v)), trait = x => x.appendChild(D.createElement("span"));

/* État */
// Sept ressorts par ballon : x, altitude, profondeur, venue vers l'avant, mise en valeur, inclinaison, voile. P : position, V : vitesse, T : but
var DIMS = 7, RAIDE = [13, 13, 13, 16, 95, 42, 40], AMORTI = [1.2, 1.35, 1.8, 1.5, 1.5, .34, 2], N = 0, L = [], A, P, V, T, PH, FX, FY, FR, SX, SY, SR, SB, FL, CLE, VIS, tampon, ordre, sel = null, bandes = [];
var gl, pCiel, pBallon, c2 = null, vignettes = null, W = 1, Hc = 1, Lw = 1, cam = { x: .5, y: .5, z: 1 }, but = { x: .5, y: .5, z: 1 }, temps = 12, dernier = 0, raf = 0, prete = false, visible = true, pal, palBut;
var par = [0, 0], parV = [0, 0], dedans = false, promene = !CARTE, sens = 1, veille = false, souffle = 0, tenu = false, finRafale = 0, souris = false, vu = "", minuteur = 0, geste = null, retour, garde;
var fixe = () => api.fige || S.reduit(), plie = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
function hexa(h, d) { var m = /^#([0-9a-f]{6})$/i.exec(h.trim()), v = parseInt(m ? m[1] : d, 16); return [v >> 16, v >> 8 & 255, v & 255].map(x => x / 255); }
function lirePalette() { // hors thème connu : la palette Sunset
  palBut = [H.dataset.mode === "jour" ? 1 : 0].concat(...[["--fond", "1a0a14"], ["--g1", "ff7b1c"], ["--g2", "ff5e62"], ["--g3", "7a3fa3"]].map(x => hexa(H.style.getPropertyValue(x[0]), x[1]))); pal = pal || palBut;
}
function peupler() {
  var n = S.N, k, f = m => new Float32Array(n * m); A = window.ATLAS; for (k = 0; k < n; k++) L.push(S.lettre(k)); legende.textContent = A.legende;
  P = f(DIMS); V = f(DIMS); T = f(DIMS); tampon = f(8); [PH, FX, FY, FR, SX, SY, SR, SB, FL, CLE, VIS] = Array.from({ length: 11 }, () => f(1)); ordre = Uint16Array.from(L, (_, k) => k); PH.forEach((_, k) => { PH[k] = k * .618034 % 1; });
  N = api.nb = n; ranger(api.rangement); P.set(T); PH.forEach((v, k) => { P[k * DIMS + 1] = -.25 - .3 * v; }); if (gl) semer(); demarrer(); // le grand décollage
}
function ranger(nom) {
  if (!RANGS[nom]) return false; api.rangement = nom; presser("ranger", nom); if (!N) return true; var r = A.rangs[nom], k;
  for (k = 0; k < N; k++) T.set([r.x[k], (r.alt || A.alt)[k], (r.z || A.prof)[k]], k * DIMS);
  reperes.textContent = vu = ""; bandes = r.bandes; bandes.forEach(b => { b.el = trait(reperes); }); peindre(); return true;
}

/* Caméra */
function taille() {
  var x = min(window.devicePixelRatio, 1.5) * [1, .75, .5, .5][E.palier || 0]; W = scene.clientWidth || 1; Hc = scene.clientHeight - reperes.offsetHeight || 1; Lw = CARTE || veille ? max(W, 1240) : max(W * 2.4, 2200);
  [toile, toile2].forEach(c => { c.width = W * x; c.height = Hc * x; }); vu = ""; cadrer(); if (sel) former(); if (prete && !D.hidden) image(); // une toile redimensionnée est vide
}
function cadrer() { but.z = borner(but.z, 1, 14); var m = W / (2 * Lw * but.z), n = .5 / but.z; but.x = borner(but.x, m, 1 - m); but.y = borner(but.y, n, 1 - n); }
function zoomer(f, px = W / 2, py = Hc / 2) { // le point visé reste sous le pointeur
  var z = but.z, dx = (px - W / 2) / Lw, dy = (Hc / 2 - py) / Hc; but.z = borner(z * f, 1, 14); but.x += dx / z - dx / but.z; but.y += dy / z - dy / but.z; cadrer(); peindre();
}

/* Sélection */
function former() { // les ballons choisis se rangent devant, les plus rapides en haut
  var n = sel.length, h = Hc - 16, r = min(64, W * .2, sqrt(W * h / (n * 8))), c, li; do { r *= .97; c = max(1, floor((W - 24) / (r * 2.45))); li = Math.ceil(n / c); } while (li * r * 3.15 > h);
  [...sel].sort((a, b) => A.alt[b] - A.alt[a]).forEach((i, j) => { var y = floor(j / c); FX[i] = W / 2 + (j % c - ((y === li - 1 ? n - y * c : c) - 1) / 2) * r * 2.45; FY[i] = 8 + (h - li * r * 3.15) / 2 + (y + .34) * r * 3.15; FR[i] = r; });
}
function montrer(l, s) {
  l = Array.from(l || []).filter(i => L[i]); l.s = s; sel = l.length ? l : null; choisir(null); var dans = new Set(l), k;
  for (k = 0; k < N; k++) { T[k * DIMS + 3] = dans.has(k); T[k * DIMS + 6] = sel && !dans.has(k); }
  presser("signe", s); scene.classList.toggle("ciel-devant", !!sel); liste.hidden = !sel; liste.open = false; liste.firstChild.textContent = "Liste des ballons mis en avant (" + nb(l.length) + ")"; if (sel) former(); dire.textContent = sel ? nb(l.length) + (l.length > 1 ? " ballons" : " ballon") + " en avant." : ""; peindre(); return l.length;
}
function lancer(signe) {
  var s = signe === "signe" ? signe : plie(String(signe)), l = L.filter(x => x.g === "signe" ? s === "signe" || x.car === s && /\W/.test(s) : plie(x.car) === s).map(x => x.i), n = l.length;
  if (n) montrer(l, s); dire.textContent = !N ? "Les ballons se préparent encore." : !n ? "Aucun ballon ne porte ce signe\xa0: " + signe : (s === "signe" ? "Ponctuation et dessins" : "Signe " + s) + "\xa0: " + nb(n) + (n > 1 ? " ballons." : " ballon.") + " Flèches pour aller de l’un à l’autre, Échap pour relâcher."; return n;
}
var fiche = l => l.ms ? S.cadence(l) + ", " + l.n + "\xa0vues" : "image fixe";
liste.ontoggle = () => { if (liste.open && sel) liste.lastChild.innerHTML = sel.map(i => "<li>" + bouton("voir", S.esc(L[i].titre + ", " + fiche(L[i])), null, ' data-n="' + i + '"') + "</li>").join(""); }; // écrit seulement si on l'ouvre
vraie.onload = () => vraie.classList.add("ciel-la");
function choisir(i, pointe) {
  if (!L[i]) i = null; souris = !!pointe; if (!sel) dire.textContent = ""; if (i === api.choisi) return i; if (api.choisi !== null) T[api.choisi * DIMS + 4] = 0;
  clearTimeout(minuteur); vraie.removeAttribute("src"); vraie.classList.remove("ciel-la"); api.choisi = i; etiq.hidden = i === null; scene.dataset.curseur = i === null ? "viser" : "ouvrir";
  if (i !== null) {
    var l = L[i], c = i * DIMS; T[c + 4] = 1; etiq.firstChild.textContent = l.titre; etiq.lastChild.textContent = fiche(l);
    if (!pointe) { dire.textContent = l.titre + ", " + fiche(l) + ". Entrée pour l’ouvrir."; if (!T[c + 3] && !VIS[i]) { but.x = T[c]; but.y = T[c + 1]; promene = false; cadrer(); } }
    if (!fixe() && !E.images?.figees) minuteur = setTimeout(() => { vraie.src = S.src(l); }, 90); // survoler vingt ballons n'ouvre pas vingt fichiers
  }
  peindre(); return i;
}
function sous(x, y) { // du plus proche au plus lointain, neuf pixels au moins
  var j, i, dx, dy, r, c = api.choisi; if (c !== null && hypot(x - SX[c], y - SY[c]) < SR[c] * .6) return c; // le ballon visé ne s'échappe pas sous le pointeur
  for (j = N; j--;) { i = ordre[j]; dx = abs(x - SX[i]); dy = y - SY[i]; r = max(9, SB[i]); if (VIS[i] && !T[i * DIMS + 6] && (hypot(dx, dy) < r || dx < r * .35 && dy > 0 && dy < r * 2)) return i; }
  return null;
}
function voisin(v) {
  var c = api.choisi, x = c === null ? W / 2 : SX[c], y = c === null ? Hc / 2 : SY[c], best = null, bn = 1e9;
  L.forEach((_, k) => { var dx = SX[k] - x, dy = SY[k] - y, le = dx * v[0] + dy * v[1], n = c === null ? hypot(dx, dy) : le + 2.4 * abs(dx * v[1] - dy * v[0]); if (k !== c && !T[k * DIMS + 6] && (c === null || le > 4) && n < bn) { bn = n; best = k; } });
  if (best !== null) choisir(best);
}

/* Une image */
function physique(dt) {
  for (var k = 0, d, c, r, g, q, avant; k < N; k++) {
    c = k * DIMS; r = .7 + .6 * PH[k]; avant = V[c]; g = souffle * (.55 + .45 * sin(SX[k] * .008 - temps * 3.2 + PH[k] * 2)) * (.4 + P[c + 2]) * dt; V[c] += g * 1500 / Lw; if (L[k].ms) V[c + 1] += g * .5;
    for (d = 0; d < DIMS; d++) { q = RAIDE[d] * r; V[c + d] += ((T[c + d] - P[c + d]) * q - V[c + d] * AMORTI[d] * sqrt(q)) * dt; P[c + d] += V[c + d] * dt; }
    T[c + 5] = borner((V[c] - avant) / dt * Lw * cam.z * .0011 + souffle * .1, -.42, .42); // la nacelle traîne derrière la toile
  }
}
function projeter(dt) {
  var t = temps, ex = Lw * cam.z, base = sqrt(Lw * Hc / N) * pow(cam.z, .85), sp = !fixe() && E.spectre && E.spectre.bandes, k, c, u, r, x, y, a, h, R, f, j, i, o = 0, b;
  for (k = 0; k < N; k++) {
    c = k * DIMS; u = borner(P[c + 2], 0, 1.05); r = base * (.3 + .11 * u + .85 * pow(u, 16)); f = PH[k] * 6.283; b = L[k].ms;
    x = (P[c] - cam.x) * ex + W / 2 + parV[0] * (u - .4) * 30 + sin(t * .33 + f) * r * .2; y = Hc / 2 - (P[c + 1] - cam.y) * Hc * cam.z + parV[1] * (u - .4) * 14 + (b ? sin(t * .47 + f * 2) * r * .16 : -1.97 * r); // les images fixes ont la nacelle posée
    a = P[c + 3]; x += (FX[k] + (P[c] - T[c]) * ex * .4 - x) * a; y += (FY[k] - y) * a - sin(borner(a, 0, 1) * 3.1416) * Hc * .1; SB[k] = r = max(.5, r + (FR[k] - r) * a);
    h = P[c + 4]; if (h > .001) { R = max(r * 1.2, min(70, W * .17, Hc * .17)); x += (borner(x, R * 1.1, W - R * 1.1) - x) * h; y += (borner(y, R * 1.05 + 58, Hc - R * 2.05) - y) * h; r += (R - r) * h; } // la place de l'étiquette, au-dessus
    SX[k] = x; SY[k] = y; SR[k] = r; CLE[k] = u + 2 * a + 5 * h; VIS[k] = x > -r * 1.2 && x < W + r * 1.2 && y > -r * 2.2 && y < Hc + r * 1.2;
    b = (b ? 1 : .4) * (.16 + 3.5 * max(0, sin(t * .7 / (1 + PH[k]) + f * 7) - .8)); if (sp) b = max(b, sp[borner(floor(x / W * 16), 0, 15)] * (.75 + .5 * PH[k])); // seize bandes, seize colonnes de ciel
    b = min(1.15, max(b, souffle * (.85 + .3 * PH[k]), .5 * a, .75 * h)); FL[k] += (b - FL[k]) * (dt ? 1 - exp(-dt / (b > FL[k] ? .09 : .45)) : 1);
  }
  ordre.sort((a, b) => CLE[a] - CLE[b]);
  ordre.forEach(i => { if (!VIS[i]) return; c = i * DIMS; tampon.set([SX[i], SY[i], SR[i], P[c + 5] + sin(t * .62 + PH[i] * 6.283) * .045, FL[i], borner(1 - P[c + 2], 0, 1) * borner(1 - P[c + 3] - P[c + 4], 0, 1), 1 - .8 * borner(P[c + 6] - P[c + 4], 0, 1), !vignettes || i === api.choisi && vraie.classList.contains("ciel-la") ? -i - 1 : i + 1], o); o += 8; });
  return api.visibles = o / 8;
}
function image(now) {
  var fx = fixe(), dt = fx || !now || !dernier ? 0 : borner((now - dernier) / 1000, 0, 1 / 30), s = fx ? 1 : 1 - exp(-dt * 7), k = tenu || now < finRafale ? 1 : 0; dernier = now || dernier; temps += dt;
  if (fx) { if (N) { P.set(T.map((v, j) => j % DIMS === 5 ? 0 : v)); V.fill(0); } souffle = k; }
  else {
    souffle += (k - souffle) * (1 - exp(-dt * (k ? 5 : 1.5))); parV = parV.map((v, j) => v + (par[j] - v) * s * .6);
    if (veille) { but.z = 1.9 + .55 * sin(temps * .07); but.y = .55 + .12 * sin(temps * .05); }
    if (veille || promene && !dedans && !sel) but.x += sens * dt * (veille ? 22 : 11) / Lw; k = but.x; cadrer(); if (k !== but.x) sens = -sens; if (dt) physique(dt);
  }
  for (k in cam) cam[k] += (but[k] - cam[k]) * s; pal = pal.map((v, j) => v + (palBut[j] - v) * (fx ? 1 : min(1, dt * 5)));
  k = N && projeter(dt); if (c2) peindre2d(k); else if (api.mode === "webgl2") peindreGL(k); reperer(); api.images++;
  if (api.choisi !== null) [SX, SY, SR].forEach((t, j) => scene.style.setProperty("--b" + "xyr"[j], pixels(t[api.choisi]))); // la vraie image et l'étiquette collent au ballon visé (ciel.css)
}
function reperer() { // en HTML : colonnes en bas, cadences à gauche
  var cle = [cam.x.toFixed(5), cam.y.toFixed(4), cam.z.toFixed(4)].join(), ex = Lw * cam.z, pris = []; if (cle === vu || !N) return; vu = cle;
  bandes.forEach(b => { var g = max(0, (b.a - cam.x) * ex + W / 2), l = min(W, (b.b - cam.x) * ex + W / 2) - g; b.el.textContent = b.noms.find(n => l > n.length * 7.2 + 3) || ""; b.el.style.left = pixels(g + l / 2); });
  A.etages.forEach(p => { var y = Hc / 2 - (p[0] - cam.y) * Hc * cam.z, e; if (y < 14 || y > Hc - 14 || pris.some(v => abs(v - y) < 30)) return; e = echelle.children[pris.length] || trait(echelle); pris.push(y); e.textContent = p[1]; e.style.top = pixels(y); });
  while (echelle.children[pris.length]) echelle.lastChild.remove();
}

/* WebGL2 */
function programme(...sources) { var p = gl.createProgram(); sources.forEach((x, k) => { var s = gl.createShader(k ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, x); gl.compileShader(s); gl.attachShader(p, s); }); gl.linkProgram(p); return p; }
function texture(unite, filtre, ...image) { // deux niveaux de mipmap : au-delà, les cases se mélangent
  var X = gl.TEXTURE_2D; gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(X, gl.createTexture()); gl.texImage2D(X, 0, gl.RGBA8, ...image); gl.generateMipmap(X);
  gl.texParameteri(X, gl.TEXTURE_MIN_FILTER, filtre); gl.texParameteri(X, gl.TEXTURE_MAX_LOD, 2);
}
function semer() { // couleurs des toiles, ton des pièces cousues, puis les lettres
  if (!N) return; var d = new Uint8Array(N * 8); L.forEach((l, i) => [l.c1, l.c2].forEach((h, k) => d.set([...hexa(h), k || +A.tons[i]].map(v => v * 255), (k * N + i) * 4)));
  texture(1, gl.NEAREST, N, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); if (vignettes) texture(0, gl.LINEAR_MIPMAP_LINEAR, gl.RGBA, gl.UNSIGNED_BYTE, vignettes);
}
function allumer() {
  pCiel = programme(VS_CIEL, FS_CIEL); pBallon = programme(VS_BALLON, FS_BALLON);
  setTimeout(() => { // le pilote compile à côté : interrogé tout de suite, il bloquerait la page
    if (![pCiel, pBallon].every(p => gl.getProgramParameter(p, gl.LINK_STATUS))) { console.warn("ciel.js : shader refusé", gl.getProgramInfoLog(pCiel), gl.getProgramInfoLog(pBallon)); return passer2d(); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); [0, 1].forEach(k => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(k, 1); }); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(pBallon); gl.uniform1i(gl.getUniformLocation(pBallon, "infos"), 1);
    semer(); api.mode = "webgl2"; c2 = null; toile.hidden = !(toile2.hidden = true); taille(); demarrer();
  }, 300);
}
function peindreGL(n) {
  var v = { res: [toile.width, toile.height], page: [W, Hc], cam: [cam.x, cam.y, cam.z], t: [temps % 3600], jour: [pal[0]], large: [Lw / Hc], force: [souffle], cols: [A ? A.cols : 1] };
  gl.viewport(0, 0, toile.width, toile.height); [pCiel, pBallon].forEach((p, k) => {
    gl.useProgram(p); gl.uniform3fv(gl.getUniformLocation(p, "pal"), pal.slice(1)); for (var u in v) gl["uniform" + v[u].length + "fv"](gl.getUniformLocation(p, u), v[u]); if (!k) { gl.disable(gl.BLEND); return gl.drawArrays(gl.TRIANGLES, 0, 3); }
    if (n) { gl.enable(gl.BLEND); gl.bufferData(gl.ARRAY_BUFFER, tampon.subarray(0, n * 8), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
  });
}

/* Repli canvas 2D : le ciel vient du CSS, un ballon tient en trois tracés */
var TRACES = ["M-.19-1.25L-.724-.69A1 1 0 1 0 .724-.69L.19-1.25Z", "M-.06-1.25L-.26-.69Q-.55 .3 0 1Q.55 .3 .26-.69L.06-1.25Z", "M-.64 .05C-.64 .62-.57 .69 0 .69S.64 .62 .64 .05S.57-.59 0-.59S-.64-.52-.64 .05Z"].map(d => new Path2D(d));
function passer2d() { api.mode = "2d"; c2 = toile2.getContext("2d"); toile2.hidden = !(toile.hidden = true); taille(); demarrer(); }
function peindre2d(n) {
  var e = toile2.width / W, o, i, r, a, c, s; c2.resetTransform(); c2.clearRect(0, 0, toile2.width, toile2.height);
  for (o = 0; o < n * 8; o += 8) {
    i = abs(tampon[o + 7]) - 1; r = tampon[o + 2] * e; a = tampon[o + 3]; s = sin(a) * r; c = cos(a) * r; c2.setTransform(c, s, s, -c, tampon[o] * e, tampon[o + 1] * e); c2.globalAlpha = tampon[o + 6] * (1 - .35 * tampon[o + 5]);
    c2.fillStyle = "#ff7b1c"; c2.fillRect(-.07, -1.6, .14, .2 + .3 * tampon[o + 4]); c2.fillStyle = "#6b3a24"; c2.fillRect(-.19, -2, .38, .32); [L[i].c1, L[i].c2, A.tons[i] === "0" ? "#260e1f" : "#fff6e8"].forEach((x, k) => { c2.fillStyle = x; c2.fill(TRACES[k]); });
    if (tampon[o + 7] > 0) { c2.scale(1, -1); c2.drawImage(vignettes, i % A.cols * A.cote, floor(i / A.cols) * A.cote, A.cote, A.cote, -.57, -.62, 1.14, 1.14); }
  }
}

/* Boucle */
var anime = () => prete && !D.hidden && visible && !fixe();
function boucle(now) { raf = 0; if (!anime()) return peindre(); image(now); raf = requestAnimationFrame(boucle); }
function demarrer() { if (raf) return; if (anime()) { dernier = 0; raf = requestAnimationFrame(boucle); } else peindre(); }
function peindre() { if (prete && !raf && !D.hidden) image(); }
function figer(t) { api.fige = true; if (t != null) temps = +t; demarrer(); presser("figer", ""); }
function reprendre() { api.fige = false; demarrer(); presser("figer"); }

/* Gestes */
var FLECHES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, ouvrir = i => { if (L[i]) S.voir(L[i], scene); };
var lieu = e => { var r = scene.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, sur = (x, noms, f, o) => noms.split(" ").forEach(n => x.addEventListener(n, f, o));
sur(scene, "pointerdown", e => { if (!e.button && e.isPrimary && !e.target.closest("button")) geste = { p: lieu(e), x: but.x, y: but.y }; });
sur(scene, "pointermove", e => {
  var p = lieu(e), g = geste, i; if (!e.isPrimary) return; dedans = e.pointerType !== "touch"; par = [1 - 2 * p[0] / W, 1 - 2 * p[1] / Hc];
  if (g && !e.buttons) { geste = g = null; scene.classList.remove("ciel-glisse"); } // relâché hors de la fenêtre
  if (!g) { if (dedans) { i = sous(p[0], p[1]); if (i !== null || souris) choisir(i, true); } return; }
  var dx = p[0] - g.p[0], dy = p[1] - g.p[1]; if (!g.loin && hypot(dx, dy) > 6) { g.loin = true; promene = false; choisir(null); scene.classList.add("ciel-glisse"); scene.setPointerCapture(e.pointerId); }
  if (g.loin) { but.x = g.x - dx / (Lw * but.z); but.y = g.y + dy / (Hc * but.z); cadrer(); peindre(); }
});
sur(scene, "pointerup pointercancel", e => {
  var g = geste, p = lieu(e), i; if (!g || !e.isPrimary) return; geste = null; scene.classList.remove("ciel-glisse");
  if (g.loin || e.type === "pointercancel") return; i = sous(p[0], p[1]); if (i !== null && (e.pointerType !== "touch" || api.choisi === i)) ouvrir(i); else choisir(i); // au doigt : viser, puis ouvrir
});
sur(scene, "pointerleave", () => { dedans = false; par = [0, 0]; if (souris && !geste) choisir(null); });
if (CARTE) sur(scene, "wheel", e => {
  var d = e.deltaY * [1, 33, Hc][e.deltaMode]; if (!d || veille || d > 0 && but.z <= 1.001) return; // vue entière : la molette rend la main à la page
  e.preventDefault(); zoomer(exp(-d * (e.ctrlKey ? .01 : .0016)), ...lieu(e));
}, { passive: false });
sur(scene, "keydown", e => {
  var k = e.key; if (e.target !== scene && k !== "Escape" || e.ctrlKey || e.altKey || e.metaKey) return;
  if (/^Digit\d$/.test(e.code) && !e.shiftKey) k = e.code.charAt(5); // clavier AZERTY : la rangée du haut donne les chiffres sans Maj
  if (k === "Escape") { if (veille) plein(false); else if (sel || api.choisi !== null) montrer(null); else return; }
  else if (FLECHES[k]) voisin(FLECHES[k]); else if (k === "Enter") ouvrir(api.choisi); else if (k === " ") souffler(true); else if (k.length > 1 || k === "/") return; else if (CARTE && /[-+]/.test(k)) zoomer(k === "+" ? 1.5 : 1 / 1.5); else if (!e.repeat) lancer(k);
  e.preventDefault(); e.stopPropagation();
});
function souffler(oui) { if (tenu === oui) return; tenu = oui; if (oui) finRafale = performance.now() + 450; souffleur.classList.toggle("ciel-tenu", oui); peindre(); }
sur(souffleur, "pointerdown", e => { if (!e.button) { souffleur.setPointerCapture(e.pointerId); souffler(true); } }); sur(souffleur, "contextmenu", e => e.preventDefault()); // appui long au doigt
sur(souffleur, "keydown", e => { if (/^( |Enter)$/.test(e.key)) souffler(true); }); [scene, souffleur].forEach(x => sur(x, "keyup blur lostpointercapture", () => souffler(false)));
function plein(oui) {
  oui = !!oui; if (oui === veille) return; veille = oui; scene.classList.toggle("ciel-plein", oui); if (oui) { retour = D.activeElement; garde = sel; montrer(null); cibler(scene); scene.requestFullscreen?.().then(() => veille || D.exitFullscreen()).catch(() => 0); }
  else { but.z = 1; if (!sel) montrer(garde, garde?.s); Promise.resolve(D.fullscreenElement && D.exitFullscreen()).then(() => cibler(retour)); } taille(); demarrer();
}
var ACTIONS = { ranger: v => { montrer(null); ranger(v); }, signe: (v, oui) => { if (oui) montrer(null); else if (lancer(v)) cibler(scene); }, figer: (v, oui) => oui ? reprendre() : figer(), plus: () => zoomer(1.6), moins: () => zoomer(1 / 1.6), tout: () => { but.z = 1; cadrer(); montrer(null); }, veille: () => plein(!veille), voir: (v, oui, b) => S.voir(L[b.dataset.n], b) };
sur(zone, "click", e => { var b = e.target.closest("[data-a]"), f = b && ACTIONS[b.dataset.a]; if (f) f(b.dataset.v, b.getAttribute("aria-pressed") === "true", b); });

/* Mise en route : la page d'abord, le ciel au repos, puis les ballons */
sur(D, "fullscreenchange", () => { if (!D.fullscreenElement) plein(false); }); sur(D, "ambiance", () => { lirePalette(); peindre(); }); sur(D, "figer", () => { var i = api.choisi; choisir(null); choisir(i, true); }); sur(D, "visibilitychange palier", () => { taille(); demarrer(); });
sur(toile, "webglcontextlost", e => { e.preventDefault(); passer2d(); }); sur(toile, "webglcontextrestored", allumer);
var repos = window.requestIdleCallback || setTimeout;
function ouvrirCiel() {
  gl = window.CAPACITES && CAPACITES.webgl2 === false ? null : toile.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  prete = true; lirePalette(); presser("ranger", "lettre"); new ResizeObserver(taille).observe(scene); new IntersectionObserver(es => { visible = es.pop().isIntersecting; demarrer(); }).observe(scene); if (gl) allumer(); else passer2d();
  S.index(ok => repos(() => S.script(ADRESSE, () => {
    if (!ok || !window.ATLAS || window.ATLAS.n !== S.N) { legende.textContent = "Les ballons ne peuvent pas décoller\xa0: ouvrez le site depuis son dossier complet."; return; }
    var im = new Image(); im.src = window.ATLAS.src; im.decode().then(() => createImageBitmap(im, { premultiplyAlpha: "premultiply" })).then(v => { vignettes = v; window.ATLAS.src = ""; }).catch(x => console.warn("ciel.js : atlas illisible", x)).then(peupler);
  })));
}
if (D.readyState === "complete") repos(ouvrirCiel); else addEventListener("load", () => repos(ouvrirCiel));
})();
