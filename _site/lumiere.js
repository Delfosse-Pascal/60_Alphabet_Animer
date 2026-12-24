/* Montgolphabet — le plasma des brûleurs (WebGL2). Dans #zone-ciel (tête d'un alphabet) : le crépuscule entier, soleil, brume et ballons lointains. Ailleurs : seize colonnes de plasma, une par bande du son, et des bancs de brume, 16 % au plus. Repli : aurore CSS. */
(function () {
"use strict";
var D = document, H = D.documentElement, E = window.EFFETS = window.EFFETS || {}, cv = D.getElementById("lumiere");
function quand(q) { return !!(window.matchMedia && matchMedia(q).matches); }
function rien() {}
var REDUIT = quand("(prefers-reduced-motion: reduce)"), api = E.lumiere = { mode: "aurore", echelle: 1, ips: 0, couleurs: [], images: 0, fige: false, figer: rien, reprendre: rien,
  BRUIT: "float h1(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}",
  programme: function (gl, vs, fs) { // rend aussi poser({ uniforme: valeurs })
    var pg = gl.createProgram(), U = {}, i, a;
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(pg, s); });
    gl.linkProgram(pg); if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pg)); gl.useProgram(pg);
    for (i = gl.getProgramParameter(pg, gl.ACTIVE_UNIFORMS); i--;) { a = gl.getActiveUniform(pg, i); U[a.name.replace("[0]", "")] = [gl.getUniformLocation(pg, a.name), "uniform" + (a.type === gl.FLOAT ? 1 : a.type - gl.FLOAT_VEC2 + 2) + "fv"]; }
    return { pg: pg, poser: function (v) { for (var n in v) if (U[n]) gl[U[n][1]](U[n][0], v[n]); } };
  } };
function aurore(raison) { H.classList.add("lumiere-aurore"); api.mode = "aurore"; api.raison = raison; }
if (!cv || !(window.MODULES || {}).lumiere) return aurore("module absent");
if (quand("(prefers-contrast: more)") || quand("(forced-colors: active)")) return aurore("contraste renforcé");
if (window.CAPACITES && CAPACITES.webgl2 === false) return aurore("WebGL2 absent");

var VS = "#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}";
var FS = "#version 300 es\nprecision highp float;uniform vec2 res,ptr;uniform float temps,defil,niveau,bandes[16];uniform vec3 clic,fond,c1,c2,c3;uniform vec4 zone;out vec4 o;" + api.BRUIT + [
"float fbm(vec2 p){float v=0.,a=.5;for(int k=0;k<4;k++){v+=a*bruit(p);p=p*2.03+1.7;a*=.5;}return v;}",
// un ballon : toile à fuseaux éclairée par le couchant, nacelle, flamme qui suit sa bande ; rend couleur et opacité
"vec4 ballon(vec2 p,float r,vec3 a,vec3 b,float feu){vec2 q=p/r;float y=clamp(q.y,-1.25,1.);float L=q.y>-.15?sqrt(max(0.,1.-y*y)):mix(.24,sqrt(1.-.0225),smoothstep(-1.25,-.15,y));float in1=smoothstep(.04,-.04,abs(q.x)-L)*step(-1.25,q.y)*step(q.y,1.);",
  "float s=asin(clamp(q.x/max(L,.001),-.999,.999));vec3 c=mix(a,b,smoothstep(-.25,.25,sin(s*7.)));c*=.42+.5*smoothstep(1.2,-1.,s)+.25*q.y;c+=vec3(1.,.62,.3)*feu*exp(-pow(q.y+1.1,2.)*2.2)*.8;",
  "vec2 n=(p-vec2(0.,-1.78*r))/(r*vec2(.17,.14));float nac=smoothstep(1.1,.9,max(abs(n.x),abs(n.y))),cor=smoothstep(.022,.0,abs(abs(q.x)-mix(.15,.23,(q.y+1.65)/.4)))*step(-1.65,q.y)*step(q.y,-1.25);",
  "vec2 f=(p-vec2(0.,-1.4*r))/(r*vec2(.1,.2));float fl=exp(-dot(f,f)*1.6)*feu;vec3 col=mix(vec3(.13,.05,.1),c,in1);return vec4(col+vec3(1.,.72,.4)*fl*1.6,clamp(in1+nac+cor*.7+fl,0.,1.));}",
"vec3 crepuscule(vec2 p,float t,float ra){float y=p.y+.5;vec3 h=mix(vec3(1.,.50,.22),c1,.35),m=mix(vec3(.86,.27,.36),c2,.35),z=vec3(.17,.06,.20);",
  "vec3 c=mix(h,m,smoothstep(.05,.45,y));c=mix(c,z,smoothstep(.38,1.05,y));vec2 s=p-vec2(ra*.22,-.27);float d=length(s);c+=vec3(1.,.74,.42)*(smoothstep(.092,.084,d)*.75+exp(-d*5.)*.42);", // le soleil posé sur l'horizon
  "float b1=fbm(vec2(p.x*1.6-t*.018,y*7.+t*.01)),b2=fbm(vec2(p.x*3.1+t*.03,y*15.));c=mix(c,mix(h,vec3(1.,.86,.74),.35),smoothstep(.5,.8,b1)*.42*smoothstep(1.,.2,y));c=mix(c,m*1.15,smoothstep(.56,.8,b2)*.30*smoothstep(.6,.05,y));", // bancs de brume
  "for(int i=0;i<9;i++){float f=float(i),k=h1(vec2(f,3.)),r=.026+.052*k*k,x=(fract(h1(vec2(f,7.))+t*(.0016+.003*k)*(mod(f,2.)<.5?1.:-1.))-.5)*(ra+.5),b=bandes[i*16/9];vec2 q=p-vec2(x+.006*sin(t*.4+f*2.),-.05+.36*h1(vec2(f,11.))+.012*sin(t*.35+f)+.03*b);",
    "vec4 g=ballon(q,r,mix(c3,vec3(1.,.55,.4),.3)*(mod(f,3.)<.5?1.:.7),mod(f,2.)<.5?c1:c2,.35+.25*sin(t*2.3+f*5.)*sin(t*1.1+f)+b);float l=(1.-k)*.45;c=mix(c,mix(g.rgb,m,l),g.a);}", // les ballons lointains se fondent dans la brume
  "float so=-.40+.030*fbm(vec2(p.x*2.1,1.))+.02*sin(p.x*3.+1.);c=mix(c,vec3(.11,.04,.09)+h*.05,smoothstep(.006,-.006,p.y-so));return clamp(c+(h1(p*917.)-.5)*.012,0.,1.);}", // la plaine
"void main(){vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),a=px-zone.xy;float t=temps,s=min(res.x,res.y);",
"float r=clic.z<1.?length(px-clic.xy)/s-clic.z*.5:9.,souffle=clic.z<1.?(1.-clic.z)*exp(-r*r*420.)*(.6+.4*bruit(px/s*40.)):0.;", // l'air chaud s'écarte du clic
"if(a.x>=0.&&a.y>=0.&&a.x<zone.z&&a.y<zone.w){o=vec4(crepuscule(vec2(a.x-zone.z*.5,zone.w*.5-a.y)/zone.w,t,zone.z/zone.w)+vec3(1.,.7,.4)*souffle*.5,1.);return;}",
"vec2 u=px/s,e=(px-ptr)/s;float haut=1.-px.y/res.y,x=px.x/res.x*16.,dx=(fbm(vec2(u.x*5.,u.y*4.+t*.42))-.5)*1.7*haut*4.,n=floor(x+dx),v=bandes[int(clamp(n,0.,15.))];", // seize brûleurs au bas de l'écran
"float f=abs(fract(x+dx)-.5)*2.,lon=.16+.10*bruit(vec2(n*3.7,t*.55))+.34*v,plasma=exp(-f*f*(3.+9.*haut/lon))*smoothstep(lon,0.,haut)*(.75+.25*bruit(vec2(n*9.,t*1.9)));",
"float brume=smoothstep(.45,.8,fbm(vec2(u.x*1.7-t*.02,(u.y+defil*.8)*2.6+t*.014))),pr=ptr.x>0.?exp(-dot(e,e)*26.):0.;",
"vec3 c=mix(mix(c1,c2,clamp(haut/lon,0.,1.)),c3,.35*pr+.3*brume*(1.-plasma));",
"o=vec4(mix(fond,c,.16*clamp(plasma*.95+brume*.45+pr*.42*(.6+.4*brume)+souffle*1.4,0.,1.)),1.);}"].join("\n");

var gl = null, u;
try { gl = cv.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" }); } catch (e) { gl = null; }
if (!gl) return aurore("contexte WebGL2 refusé");
function allumer() { u = api.programme(gl, VS, FS); api.mode = "webgl2"; H.classList.remove("lumiere-aurore"); }
try { allumer(); } catch (e) { console.warn("lumiere.js : shader refusé", e.message); return aurore("shader refusé"); }
var dbg = gl.getExtension("WEBGL_debug_renderer_info"); api.rendu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "";

function rgb(h) { h = String(h || "#000000").trim(); return h.charAt(0) === "#" ? [1, 3, 5].map(function (j) { return parseInt(h.substr(j, 2), 16) / 255; }) : (h.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(function (v) { return v / 255; }); }
function vers(a, b, v) { a.forEach(function (x, i) { a[i] += (b[i] - x) * v; }); }
var c1 = [1, 0.48, 0.11], c2 = [1, 0.37, 0.38], c3 = [1, 0.56, 0.72], fond = [0.1, 0.04, 0.08], niv = 0, ptr = [-999, -999], ptrV = [-999, -999], clic = [-999, -999], tClic = 0, VIDE = new Float32Array(16);
var t0 = performance.now(), tFige = REDUIT ? 12 : null, raf = 0, dernier = 0, visible = true, echelle = 1, W = 0, Hh = 0, L = innerWidth, doux = new Float32Array(16), mesures = [];
function lireFond() { fond = rgb(getComputedStyle(H).getPropertyValue("--fond")); }
function taille() {
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5) * echelle; L = cv.clientWidth || innerWidth; W = Math.max(1, Math.round(L * dpr)); Hh = Math.max(1, Math.round(innerHeight * dpr));
  if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; } api.echelle = echelle;
}
function peindre() { if (api.mode === "webgl2") image(performance.now()); }
function palier() {
  var p = E.palier || 0; echelle = p >= 2 ? 0.5 : p === 1 ? 0.75 : 1; taille(); if (api.perdu) return;
  if (p >= 3) { peindre(); aurore("garde-fou P3"); } else if (api.raison === "garde-fou P3") { api.raison = ""; H.classList.remove("lumiere-aurore"); api.mode = "webgl2"; demarrer(); }
  if (!raf) peindre();
}
function image(now) {
  var et = E.etat, fixe = tFige != null, t = fixe ? tFige : (now - t0) / 1000 + 12, dt = Math.min(0.1, (now - (dernier || now)) / 1000), k = api.images, ba = et && et.niveau && !REDUIT ? et.bandes : VIDE, i;
  if (et) {
    var cs = api.couleurs = et.couleurs(), lisse = fixe || !k ? 1 : Math.min(1, dt * 6); // fondu d'environ 500 ms
    vers(c1, rgb(cs[0]), lisse); vers(c2, rgb(cs[1]), lisse); vers(c3, rgb(cs[2] || cs[0]), lisse); niv += ((REDUIT ? 0 : et.niveau || 0) - niv) * 0.3;
  }
  if (!REDUIT) vers(ptrV, ptr, 0.15);
  var sx = W / L, sy = Hh / innerHeight, hs = H.scrollHeight - innerHeight;
  var z = D.getElementById("zone-ciel"), r = z && z.getBoundingClientRect(), vu = r && r.bottom > 0 && r.top < innerHeight && r.width;
  for (i = 0; i < 16; i++) doux[i] += (ba[i] - doux[i]) * (fixe || !k ? 1 : ba[i] > doux[i] ? 0.35 : 0.08); // monte vite, retombe lentement : aucun clignotement
  gl.viewport(0, 0, W, Hh);
  u.poser({ res: [W, Hh], temps: [t], defil: [hs > 0 && !REDUIT ? scrollY / hs : 0], niveau: [niv], ptr: [ptrV[0] * sx, ptrV[1] * sy], clic: [clic[0] * sx, clic[1] * sy, fixe || !tClic ? 9 : (now - tClic) / 1100],
    fond: fond, c1: c1, c2: c2, c3: c3, bandes: doux, zone: vu ? [r.left * sx, r.top * sy, r.width * sx, r.height * sy] : [0, 0, 0, 0] });
  gl.drawArrays(gl.TRIANGLES, 0, 3); api.images++; dernier = now;
}
function boucle(now) {
  raf = 0; if (D.hidden || !visible || api.mode !== "webgl2") return;
  if (!(E.etat && E.etat.veille) || now - dernier >= 32) { image(now); mesures.push(now); while (now - mesures[0] > 1000) mesures.shift(); api.ips = mesures.length; } // 30 i/s en veille
  raf = requestAnimationFrame(boucle);
}
function demarrer() { if (!raf && !api.fige && !REDUIT && api.mode === "webgl2") raf = requestAnimationFrame(boucle); }
function arreter() { cancelAnimationFrame(raf); raf = 0; }

D.addEventListener("palier", palier);
addEventListener("resize", function () { taille(); if (!raf) peindre(); });
D.addEventListener("pointermove", function (e) { ptr = [e.clientX, e.clientY]; }, { passive: true });
D.addEventListener("pointerdown", function (e) { clic = [e.clientX, e.clientY]; tClic = performance.now(); }, { passive: true });
D.addEventListener("ambiance", function () { var fin = performance.now() + 700; (function f() { lireFond(); if (!raf) peindre(); if (performance.now() < fin) requestAnimationFrame(f); })(); }); // --fond glisse en 500 ms
D.addEventListener("visibilitychange", demarrer);
new IntersectionObserver(function (es) { visible = es[0].isIntersecting; demarrer(); }).observe(cv);
cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); arreter(); aurore("contexte perdu"); api.perdu = true; });
cv.addEventListener("webglcontextrestored", function () { try { allumer(); api.perdu = false; palier(); demarrer(); } catch (e) { aurore("restauration impossible"); } });
api.figer = function (t) { api.fige = true; tFige = t; arreter(); peindre(); };
api.reprendre = function () { api.fige = false; tFige = null; demarrer(); };
api.perdre = function () { var x = gl.getExtension("WEBGL_lose_context"); if (x) { x.loseContext(); api.retrouver = function () { x.restoreContext(); }; } };

lireFond(); palier();
// mouvement réduit : image figée, repeinte au défilement, au changement de thème et quand on marche
if (REDUIT) { api.fige = true; setTimeout(function () { lireFond(); peindre(); }, 300); addEventListener("scroll", peindre, { passive: true }); } else demarrer();
})();
