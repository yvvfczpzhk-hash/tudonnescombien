import * as T from 'three';
import { R, PUBLIC, partie, avance, action } from './regles.js';
import * as M from './modeles.js';
import { lien, nomDeCompte } from './direct.js';
const $ = i => document.getElementById(i), scene = $('scene'), TEST = new URLSearchParams(location.search).has('test');
let graine = 5; const al = TEST ? () => (graine = graine * 16807 % 2147483647) / 2147483647 : Math.random;
const mel = (a, b, t) => a + (b - a) * t, borne = (x, a, b) => Math.max(a, Math.min(b, x)), doux = (a, b, x) => (x = borne((x - a) / (b - a), 0, 1), x * x * (3 - 2 * x));

// ---------- image ----------
const rendu = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFSoftShadowMap; rendu.toneMapping = T.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.12;
const S = new T.Scene(), cam = new T.PerspectiveCamera(42, 9 / 16, .1, 140); S.fog = new T.Fog(0, 24, 62); S.background = new T.Color();
const hemi = new T.HemisphereLight(0xffffff, 0x1c7f97, 1.7), sol = new T.DirectionalLight(0xffffff, 3.2); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 12, bottom: -8, near: 1, far: 50 }); sol.shadow.bias = -.001; sol.shadow.normalBias = .05; S.add(hemi, sol, sol.target);
let finesse = Math.min(2, devicePixelRatio || 1);
function taille() { const l = scene.clientWidth, h = scene.clientHeight; rendu.setPixelRatio(finesse); rendu.setSize(l, h, false); cam.aspect = l / h; cam.fov = 2 * Math.atan(.27 / cam.aspect) * 180 / Math.PI; cam.updateProjectionMatrix(); }
new ResizeObserver(taille).observe(scene);

// Ambiances : on en change tous les 400 m
const AMB = [
  { ciel: 0x9be3ee, eau: 0x12a5b8, h: 0xdff6ff, hi: 1.7, s: 0xfff1d8, si: 3.2 },
  { ciel: 0xffb27a, eau: 0x1f8fa3, h: 0xffdcc2, hi: 1.5, s: 0xffb066, si: 3.4 },
  { ciel: 0x1b2a5e, eau: 0x243f5c, h: 0xa7b6d6, hi: 1.4, s: 0xd2dcf2, si: 2.2 },
  { ciel: 0x5c7682, eau: 0x1f6670, h: 0xc4d8dc, hi: 1.5, s: 0xe6f2f2, si: 1.9 }];
const c1 = new T.Color(), c2 = new T.Color();
function ambiance(d) { const x = d / 400, i = Math.floor(x) % 4, a = AMB[i], b = AMB[(i + 1) % 4], t = doux(.8, 1, x % 1), m = k => c1.set(a[k]).lerp(c2.set(b[k]), t);
  S.background.copy(m('ciel')); S.fog.color.copy(c1); eau.material.color.copy(m('eau')); hemi.color.copy(m('h')); sol.color.copy(m('s')); hemi.intensity = mel(a.hi, b.hi, t); sol.intensity = mel(a.si, b.si, t); }

// Mer : les vagues sont calculées par la carte graphique
const U = { uS: { value: 0 }, uT: { value: 0 } };
const haut = (x, z) => { z += U.uS.value; const t = U.uT.value; return .21 * (Math.sin(x * .8 + z * .5 + t) + .7 * Math.sin(z * 1.1 - x * .35 + t * 1.3) + .4 * Math.sin(x * 1.9 + z * 1.7)); };
const gm = new T.PlaneGeometry(54, 72, 38, 52); gm.rotateX(-Math.PI / 2); gm.translate(0, 0, -23);
const eau = new T.Mesh(gm, new T.MeshStandardMaterial({ roughness: .25, flatShading: true })); eau.receiveShadow = true; S.add(eau);
eau.material.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'uniform float uS,uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
 float zz=position.z+uS;transformed.y+=.21*(sin(position.x*.8+zz*.5+uT)+.7*sin(zz*1.1-position.x*.35+uT*1.3)+.4*sin(position.x*1.9+zz*1.7));`); };

// Écume et éclaboussures
const NB = 260, ecume = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .9 }), NB); ecume.frustumCulled = false; S.add(ecume);
const gouttes = Array.from({ length: NB }, () => ({ v: 0 })), mx = new T.Matrix4(); let gi = 0;
function goutte(x, y, z, r, vx = 0, vy = 0, vz = 0, vie = 1) { const g = gouttes[gi = (gi + 1) % NB]; Object.assign(g, { x, y, z, r, vx, vy, vz, v: vie, m: vie }); }
function gerbe(x, z, n, f = 1) { for (let i = 0; i < n; i++) { const a = al() * 6.28, q = al() * 2.4 * f; goutte(x + Math.cos(a) * .5 * f, .2, z + Math.sin(a) * .5 * f, .1 + al() * .22 * f, Math.cos(a) * q, 2 + al() * 4.5 * f, Math.sin(a) * q, .8 + al() * .5); } }
function majGouttes(dt) { for (let i = 0; i < NB; i++) { const g = gouttes[i]; if (g.v > 0) { g.v -= dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; if (g.vy) g.vy -= 9 * dt; if (g.y < .05) { g.y = .05; g.vy = 0; g.vz = -4; } } const s = g.v > 0 ? g.r * Math.min(1, g.v / g.m * 2.2) : 0; mx.makeScale(s, s, s).setPosition(g.x || 0, g.y || 0, g.z || 0); ecume.setMatrixAt(i, mx); } ecume.instanceMatrix.needsUpdate = true; }

// ---------- acteurs ----------
const rad = M.radeau(), req = M.requin(), bal = M.baleine(); bal.visible = false; S.add(rad, req, bal);
const poissons = Array.from({ length: 6 }, () => { const o = M.poisson(); o.visible = false; S.add(o); return o; });
const buches = Array.from({ length: 7 }, () => { const o = M.buche(); o.visible = false; S.add(o); return o; });
const reserve = { rocher: Array.from({ length: 3 }, M.rocher), bouee: Array.from({ length: 3 }, M.bouee) }; for (const l of Object.values(reserve)) l.forEach(o => (o.visible = false, S.add(o)));

const PLACES = 20, gens = new Map(); let deplus = new Set(), ordre = 0;   // gens : pseudo -> passager visible
const place = i => { const r = Math.floor(i / 4), c = i % 4; return [[-1.2, -.4, .4, 1.2][c] + (r % 2 ? .12 : -.12), 1.75 - r * .87]; };
function monter(nom, cle = nom, donne = false) {
  if (P.mort || etape !== 'fuite') return null;
  let g = gens.get(cle); if (g) { g.saut = 1; g.vu = ++ordre; g.actif = h; return g; }
  if (gens.size >= PLACES) {
    // Radeau plein : la place visible revient au plus actif. Celui qui la cède reste compté à bord.
    const vieux = [...gens.values()].filter(g => !g.don && !g.chef && h - g.actif > (donne ? 0 : 15)).sort((a, b) => a.vu - b.vu)[0];
    if (!vieux) { deplus.add(cle); return null; }
    rad.remove(vieux.o); vieux.b.remove(); gens.delete(vieux.cle); deplus.add(vieux.cle);
  }
  deplus.delete(cle);
  const pris = new Set([...gens.values()].map(g => g.i)); let i = 0; while (pris.has(i)) i++;
  const o = M.perso([...cle].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7)); const [x, z] = place(i); o.position.set(x, .38, z); o.scale.setScalar(.01); rad.add(o);
  const b = document.createElement('b'); b.textContent = nom; b.style.opacity = 0; $('noms').append(b);
  g = { o, b, i, nom, cle, saut: 1, age: 0, vu: ++ordre, actif: h, don: 0, dit: '', ditT: 0 }; gens.set(cle, g); son('monte', .5); return g;
}
function vider() { for (const g of gens.values()) { rad.remove(g.o); g.b.remove(); } gens.clear(); deplus.clear(); }

// ---------- déroulé ----------
let rec = 0; try { rec = +localStorage.getItem('requin-record') || 0; } catch { }
let P = partie(rec), etape = 'fuite', chrono = 0, vx = 0, but = 0, touche = -9, h = 0, secousse = 0, elan = 0, rameT = 0, balT = -1, poisT = -1, obst = [], prochain = 3, donneurs = new Map(), nbRad = 1, vZ = -20;
const file = []; let annT = 0, cours = null;
const direAnnonce = a => typeof a.texte === 'function' ? a.texte(a.n) : a.texte;
function annonce(nom, texte, { sorte = texte, n = 1, mechant = false, rang = 1 } = {}) {
  if (cours && annT > .15 && cours.nom === nom && cours.sorte === sorte) { cours.n += n; $('annonce').children[1].textContent = direAnnonce(cours); if (annT < .7) { annT = .9; afficheAnnonce(); } return; }
  const f = file.find(a => a.nom === nom && a.sorte === sorte); if (f) { f.n += n; return; }
  if (!rang && (file.length || annT > 0)) return;                       // les petites infos ne font jamais attendre un cadeau
  const i = file.findIndex(a => a.rang < rang); file.splice(i < 0 ? file.length : i, 0, { nom, texte, sorte, n, mechant, rang });
  if (file.length > 12) file.pop();
}
function afficheAnnonce() { const e = $('annonce'); e.children[0].textContent = cours.nom; e.children[1].textContent = direAnnonce(cours); e.className = cours.mechant ? 'm' : cours.rang > 2 ? 'g' : ''; void e.offsetWidth; e.classList.add('on'); }
function montreAnnonce(dt) { if ((annT -= dt) > 0) return; if (!file.length) { cours = null; return; } cours = file.shift(); afficheAnnonce(); annT = file.length > 4 ? .8 : file.length > 1 ? 1.1 : 1.6; }
function videAnnonces() { file.length = 0; cours = null; annT = 0; $('annonce').className = ''; }

// Porte d'entrée unique, pour le faux public comme pour le vrai live (voir traduire.js).
// { type:'message'|'jaime'|'cadeau'|'abonne'|'partage'|'public', cle, pseudo, texte, nombre, pieces, cadeau, sabotage }
const attente = [], merci = new Set(), sauveurs = new Map();   // sauveurs : pièces données depuis le début du live
let vote = 0, jaimes = 0, attT = 0;
export function recevoir(e) {
  if (e.type === 'public') { spectateurs = e.nombre; return; }
  if (etape !== 'fuite' || P.mort) {   // entre deux radeaux : rien n'est perdu, tout compte pour le suivant
    if (e.type === 'jaime') return;
    if (e.type === 'message' && attente.some(a => a.type === 'message' && a.cle === e.cle)) return;
    if (e.type !== 'message' || attente.length < 60) attente.push(e);
    return;
  }
  const nom = String(e.pseudo || 'Quelqu’un'), cle = String(e.cle || nom), n = Math.max(1, e.nombre || 1);
  if (e.type === 'jaime') {
    action(P, 'jaime', n); elan = Math.max(elan, .2); const avant = Math.floor(jaimes / 100); jaimes += n;
    if (Math.floor(jaimes / 100) > avant) annonce(nombre(Math.floor(jaimes / 100) * 100), 'j’aime, le radeau avance', { rang: 0 });
    return;
  }
  const saboteur = e.type === 'cadeau' && (e.sabotage ?? (reglages.sabotage !== '0' && String(e.cadeau) === reglages.sabotage));
  const g = monter(nom, cle, e.type === 'cadeau');
  if (e.type === 'message') {
    action(P, 'message'); const t = e.texte || '';
    if (g && t) { g.dit = t; g.ditT = 4; }
    if (/\bgauche\b/i.test(t)) vote -= 1; else if (/\bdroite\b/i.test(t)) vote += 1;
    return;
  }
  if (e.type === 'abonne' || e.type === 'partage') {
    if (merci.has(e.type + cle)) return; merci.add(e.type + cle);
    action(P, 'soutien'); annonce(nom, `${e.type === 'abonne' ? 's’abonne' : 'partage le live'}, +${R.soutien} m`); elan = 1; son('rame', .5); return;
  }
  if (e.type !== 'cadeau') return;
  if (saboteur) { for (let i = 0; i < Math.min(n, 10); i++) action(P, 'poisson'); annonce(nom, k => 'jette du poisson au requin' + (k > 1 ? ' ×' + k : ''), { sorte: 'poisson', n, mechant: true, rang: 2 }); poisT = 0; son('poisson', 1); setTimeout(() => son('grogne', .7), 500); return; }
  const p = e.pieces || 1, v = p * n; if (g) { g.don = Math.min(60, 12 + v / 10); g.vu = ++ordre; }
  for (const m of [donneurs, sauveurs]) { const d = m.get(cle) || { nom, v: 0 }; d.nom = nom; d.v += v; m.set(cle, d); }
  // Le prix d'un seul cadeau choisit l'effet ; une série le répète.
  if (p >= 500) { action(P, 'geante'); annonce(nom, 'sauve tout le radeau !', { rang: 4 }); balT = 0; bal.geante = true; son('baleine', 1); son('moteur', .5); for (const x of gens.values()) x.saut = 1; }
  else if (p >= 80) { action(P, 'baleine', n); annonce(nom, k => 'appelle une baleine' + (k > 1 ? ' ×' + k : `, +${R.baleine.gain} m`), { sorte: 'baleine', n, rang: 3 }); if (balT < 0) balT = 0; son('baleine', 1); }
  else if (p >= 10) { action(P, 'moteur', n); annonce(nom, k => `allume le moteur, ${k * R.moteur.duree} secondes`, { sorte: 'moteur', n, rang: 2 }); son('moteur', .5); }
  else { const m = metresRame(p); action(P, 'rame', n * m / R.rame); annonce(nom, k => `rame, +${k} m`, { sorte: 'rame', n: n * m }); rameT = .7; elan = 1; son('rame', .7); }
}
const metresRame = p => Math.round(R.rame * (1 + (p - 1) * .5));   // 1 pièce : 3 m, 5 pièces : 9 m
window.jeu = { recevoir };
function rattrape(dt) {   // ce qui est arrivé pendant la mort du radeau précédent, cadeaux d'abord
  if (!attente.length || etape !== 'fuite' || (attT -= dt) > 0) return; attT = .18;
  let i = attente.findIndex(e => e.type === 'cadeau'); recevoir(attente.splice(Math.max(0, i), 1)[0]);
}

function obstacles(dt) {
  if ((prochain -= dt) < 0 && etape === 'fuite') { const t = al() < .5 ? 'bouee' : 'rocher', o = reserve[t].find(o => !o.visible); prochain = 3.2 + al() * 3; if (o) { o.visible = true; o.position.set(t === 'rocher' ? (al() < .5 ? -1 : 1) * (1.45 + al() * .4) : (al() - .5) * 3, 0, 13); obst.push({ o, t, rate: al() < .13 }); } }
  const auto = h - touche > 3; let alerte = null;
  vote *= Math.exp(-dt / 1.6); vote = borne(vote, -3, 3); const chat = auto && Math.abs(vote) > .35;
  if (auto) but = chat ? Math.sign(vote) * 1.45 : Math.sin(h * .3) * .4;
  if (chat) annonce(vote < 0 ? '← Gauche' : 'Droite →', 'c’est le chat qui barre', { rang: 0 });
  for (const b of obst) {
    b.o.position.z -= 4.4 * dt; b.o.position.y = haut(b.o.position.x, b.o.position.z) + (b.t === 'bouee' ? .15 : 0); b.o.rotation.y += dt * (b.t === 'bouee' ? .8 : 0);
    const { x, z } = b.o.position;
    if (b.t === 'rocher' && z > 5 && !alerte) alerte = b.o.position;
    if (auto && !chat && z > 1 && z < 9.5 && !b.rate) { if (b.t === 'bouee') but = x; else if (Math.abs(x - but) < 2.5) but = x > 0 ? x - 2.7 : x + 2.7; }
    if (!b.fini && etape === 'fuite' && z < 2.7 && z > -2.3 && Math.abs(x - rad.position.x) < (b.t === 'bouee' ? 1.9 : 2.1)) { b.fini = true;
      if (b.t === 'bouee') { b.o.visible = false; action(P, 'bouee'); annonce(`+${R.bouee} m`, 'bouée attrapée', { rang: 0 }); son('monte', .8); gerbe(x, z, 8, .6); }
      else { action(P, 'rocher'); annonce('Aïe !', `rocher touché, −${R.rocher} m`, { mechant: true }); secousse = 1; son('choc', 1); gerbe(x, z, 26); b.o.visible = false; } }
    if (z < -9) b.o.visible = false;
  }
  obst = obst.filter(b => b.o.visible); but = borne(but, -1.45, 1.45);
  const a = $('attention'); if (alerte) { const v = new T.Vector3(alerte.x, 0, 5.5).project(cam); a.style.left = borne((v.x + 1) * 50, 14, 86) + '%'; } a.style.opacity = alerte && !P.mort ? 1 : 0;
}

function pas(dt) {
  h += dt; const arr = etape !== 'fuite'; U.uT.value += dt * 1.4; U.uS.value += dt * (4.4 + (P.moteur > 0 ? 3 : 0)) * (etape === 'mort' ? .2 : 1);
  if (!arr) { avance(P, dt); if (P.mort) { etape = 'attaque'; chrono = 0; videAnnonces(); son('grogne', 1); } }
  chrono += dt; obstacles(dt); montreAnnonce(dt); rattrape(dt); sonContinu();

  // radeau
  vx += ((but - rad.position.x) * 14 - vx * 6) * dt; if (etape !== 'mort') rad.position.x += vx * dt;
  elan *= Math.exp(-dt * 2.4); const xr = rad.position.x;
  const y0 = haut(xr, 0) + .3; rad.position.y = y0; rad.position.z = elan * .8 + (etape === 'depart' ? 9 * Math.pow(1 - Math.min(1, chrono / 1.6), 2) : 0);
  rad.rotation.set((haut(xr, -2) - haut(xr, 2)) * .22 - elan * .06, -vx * .05, (haut(xr + 1.6, 0) - haut(xr - 1.6, 0)) * .22 - vx * .06);
  rad.moteur.visible = P.moteur > 0; if (P.moteur > 0) { rad.moteur.rotation.z = Math.sin(h * 60) * .05; if (al() < dt * 40) goutte(xr + (al() - .5) * .7, .3, -3, .14 + al() * .2, (al() - .5) * 2, 2.5 + al() * 2, -4, .8); }
  rameT -= dt; rad.rame.visible = rameT > 0; if (rameT > 0) { const t = 1 - rameT / .7; rad.rame.position.set(-2.15, .9, 1 - t * 2.4); rad.rame.rotation.set(.8 - t * 1.6, 0, .35); if (al() < dt * 30) gerbe(xr - 2.4, 1 - t * 2.4, 2, .5); }
  if (al() < dt * 26 && etape !== 'mort') { const s = al() < .5 ? -1 : 1; goutte(xr + s * (1.95 + al() * .3), .12, 2.6 - al() * 5, .08 + al() * .15, s * .5, 0, -4, 1); }
  // passagers
  const peur = 1 - doux(6, 40, P.ecart);
  for (const g of gens.values()) { g.age += dt; g.don = Math.max(0, g.don - dt); g.ditT = Math.max(0, g.ditT - dt); g.saut = Math.max(0, g.saut - dt * 2.2); const e = Math.min(1, g.age * 4); g.o.scale.setScalar(.64 * e * (1 + .15 * Math.sin(Math.PI * Math.min(1, g.age * 2.5))));
    g.o.position.y = .36 + Math.sin(Math.PI * g.saut) * .7 + Math.abs(Math.sin(h * (5 + peur * 6) + g.i * 1.7)) * .1 * (.3 + peur); g.o.bras.rotation.x = Math.sin(h * (6 + peur * 9) + g.i) * .35 * (.3 + peur); g.o.rotation.y = Math.sin(h * 1.3 + g.i * 2.1) * .3; }

  // requin
  const e = P.ecart, fond = doux(16, 52, e), assomme = P.assomme > 0; let z = -(5.6 + e * .25), y = -.1 - 3.1 * fond, x = xr * .6 + Math.sin(h * .7) * 1.1 * doux(4, 40, e), ouv = .16 + .3 * (1 - doux(4, 30, e)) + (P.phase === 'attaque' ? .16 + .12 * Math.sin(h * 7) : 0), rx = -.08 - .14 * (1 - fond);
  if (etape === 'attaque') { const t = borne(chrono / .95, 0, 1); z = mel(-5.6, -1.6, t * t); y = Math.sin(t * Math.PI * .8) * 3.1; ouv = mel(.5, 1, Math.min(1, t * 1.6)) * (t > .86 ? .25 : 1); rx = -.45 * Math.cos(t * 2.3); x = mel(x, xr, t);
    if (chrono >= .95) { etape = 'mort'; chrono = 0; secousse = 2.2; son('croc', 1); gerbe(xr, 0, 110, 1.9); rad.visible = false; for (const g of gens.values()) g.b.style.opacity = 0; buches.forEach((b, i) => { b.visible = true; b.position.set(xr - 1.6 + i * .5, .6, (i % 3) - 1); b.v = [(i - 3) * 1.5, 6 + al() * 4, (al() - .5) * 5]; b.w = [al() * 6, al() * 6, al() * 6]; }); fin(); } }
  if (etape === 'mort') { const t = chrono; z = -1.6 - t * .6; y = -.2 - t * 1.1 + Math.max(0, .8 - t * 2); ouv = .1 + Math.abs(Math.sin(t * 9)) * .28 * Math.max(0, 1 - t / 1.8); rx = -.1; x = xr; }
  if (etape === 'depart') { z = -(5.6 + R.depart * .25); y = -3.2; }
  y += haut(x, z) * .6; const L = etape === 'attaque' ? 1 : 1 - Math.exp(-dt * 5); vZ = mel(vZ, z, L); req.position.set(mel(req.position.x, x, L), mel(req.position.y, y, L), vZ);
  if (assomme) { rx = .1; ouv = .12; } req.rotation.set(rx + Math.sin(h * 2.2) * .03, (xr - req.position.x) * .08 + Math.sin(h * 3.1) * .05, assomme ? Math.sin(h * 5) * .22 : Math.sin(h * 1.7) * .05);
  req.haut.rotation.x = mel(req.haut.rotation.x, -ouv * .62, .35); req.bas.rotation.x = mel(req.bas.rotation.x, ouv * .85, .35); req.pupille.color.set(P.excite > 0 ? 0xe5142b : 0x0c0f14);
  if (req.position.y > -2.6 && al() < dt * 70 * (1.2 - fond)) { const s = al() < .5 ? -1 : 1; goutte(req.position.x + s * (2.3 + al() * 1), .12, vZ - 3 + al() * 6, .13 + al() * .32, s * .8, 1 + al() * 1.6, -2.5, 1); }
  // baleine
  if (balT >= 0) { balT += dt; const t = balT / 1.5; bal.visible = t < 1.25; bal.position.set(mel(-11, req.position.x, Math.min(1, t)), Math.sin(Math.min(1, t) * Math.PI * .88) * 6.2 - (t > 1 ? (t - 1) * 16 : 0), vZ + 1); bal.rotation.set(0, Math.PI / 2, 0); bal.rotation.x = 0; bal.rotation.z = 0; bal.rotateX(mel(-.7, .7, Math.min(1, t))); if (t >= 1 && !bal.plouf) { bal.plouf = 1; secousse = 1.6; gerbe(req.position.x, vZ + 1, 90, 1.8); } bal.scale.setScalar(bal.geante ? 1.4 : 1); if (t > 1.6) { balT = -1; bal.plouf = 0; bal.visible = false; bal.geante = false; } }
  if (poisT >= 0) { poisT += dt; const t = poisT / .9; poissons.forEach((o, i) => { const u = t - i * .06; o.visible = u > 0 && u < 1; if (o.visible) { o.position.set(mel(xr, req.position.x, u) + (i - 2.5) * .4, .8 + Math.sin(u * Math.PI) * 3.2, mel(-2, vZ + 2, u)); o.rotation.set(u * 9 + i, i, u * 5); } }); if (t > 1.5) poisT = -1; }
  if (buches[0].visible) buches.forEach(b => { b.position.x += b.v[0] * dt; b.position.y += b.v[1] * dt; b.position.z += b.v[2] * dt; b.v[1] -= 11 * dt; if (b.position.y < .1) { b.position.y = .1; b.v = [b.v[0] * .9, 0, b.v[2] * .9]; } b.rotation.x += b.w[0] * dt * (b.v[1] ? 1 : .1); b.rotation.z += b.w[2] * dt * (b.v[1] ? 1 : .1); });
  if (etape === 'mort' && chrono > 5.2) { vider(); etape = 'depart'; chrono = 0; $('mort').classList.remove('on'); rad.visible = true; buches.forEach(b => b.visible = false); obst.forEach(b => b.o.visible = false); obst = []; P = partie(P.record); donneurs.clear(); nbRad++; rad.position.x = 0; but = 0; }
  if (etape === 'depart' && chrono > 1.6) { etape = 'fuite'; chrono = 0; prochain = 6; if (direct) { const c = monter('Capitaine', 'capitaine'); if (c) c.chef = true; } }
  majGouttes(dt);
  // caméra : elle se rapproche quand le requin est tout près
  secousse *= Math.exp(-dt * 3.2); const pr = 1 - doux(5, 34, P.ecart), q = secousse * .28 + (pr > .8 ? .02 : 0); cam.position.set(.9 + (al() - .5) * q, 7.8 + pr * .5 + (al() - .5) * q, 16.4 - pr * 1.1); cam.lookAt(xr * .15, .95 + pr * .1, -2.2);
  sol.position.set(6, 15, 9); ambiance(P.distance); hud(dt);
}
let hudT = 0, astT = 0, astI = 0; const V = new T.Vector3(), ASTUCES = () => ['Écris dans le chat pour monter à bord', 'Les j’aime font avancer le radeau', 'Une rose : un coup de rame', 'Écris « gauche » ou « droite » pour barrer', '10 pièces : le moteur', '99 pièces : la baleine', ...(reglages.sabotage === '0' ? [] : [`${SABOTEURS[reglages.sabotage]} : du poisson pour le requin`])];
function hud(dt) {
  const l = scene.clientWidth, H = scene.clientHeight, pris = [];
  // les donneurs puis les derniers arrivés gardent leur pseudo affiché ; un pseudo qui en cacherait un autre attend son tour
  for (const g of [...gens.values()].sort((a, b) => (b.ditT > 0) - (a.ditT > 0) || (b.don > 0) - (a.don > 0) || b.vu - a.vu)) { g.o.localToWorld(V.set(0, 2.15, 0)).project(cam); const X = (V.x + 1) * l / 2, Y = (1 - V.y) * H / 2, tx = g.ditT > 0 ? `${g.nom} : ${g.dit}` : g.nom, w = 16 + tx.length * 7.6, ok = etape === 'fuite' && !pris.some(p => Math.abs(p[0] - X) < (p[2] + w) / 2 && Math.abs(p[1] - Y) < 19); if (ok) pris.push([X, Y, w]); g.b.style.opacity = ok ? 1 : 0; if (ok) { if (g.b.textContent !== tx) g.b.textContent = tx; const X2 = borne(X, w / 2 + 4, Math.max(w / 2 + 4, l - w / 2 - 4)); g.b.className = (g.don > 0 ? 'd' : '') + (g.ditT > 0 ? ' p' : ''); g.b.style.transform = `translate(${X2.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`; g.b.style.zIndex = Math.round(g.o.position.z * 10) + 40; } }
  if ((astT -= dt) < 0) { astT = 7; const a = ASTUCES(); $('astuce').textContent = etape === 'fuite' ? a[astI++ % a.length] : ''; }
  if ((hudT -= dt) > 0) return; hudT = .1; const e = Math.ceil(P.ecart), n = gens.size + deplus.size;
  $('ecart').textContent = e + ' m'; $('ecart').style.transform = e < 12 ? `scale(${1 + .06 * Math.sin(h * 12)})` : '';
  $('etat').textContent = P.mort ? 'Trop tard…' : etape === 'depart' ? 'Un nouveau radeau arrive' : P.assomme > 0 ? 'Le requin est assommé' : P.excite > 0 ? 'Le requin a senti le poisson' : P.phase === 'attaque' ? 'Le requin attaque !' : P.phase === 'repos' ? 'Le requin souffle un peu' : e < 12 ? 'Il est juste derrière !' : e < 35 ? 'Le requin se rapproche' : 'Le requin est loin';
  $('barre').style.transform = `scaleX(${P.ecart / R.max})`; $('barre').style.background = e < 15 ? '#ff4a3d' : e < 35 ? '#ff9a3c' : '#ffd23f';
  $('parcouru').textContent = nombre(P.distance) + ' m parcourus'; $('abord').textContent = n + ' à bord'; $('record').textContent = 'Record ' + nombre(P.record) + ' m';
}
const nombre = x => Math.floor(x).toLocaleString('fr-FR');
function fin() {
  const n = gens.size + deplus.size, bat = P.distance >= P.record && P.distance > 0, v = [...gens.values()].filter(g => !g.chef).sort((a, b) => b.vu - a.vu).slice(0, 3).map(g => g.nom);
  $('m1').textContent = !v.length ? 'Personne à bord pour aider' : n > v.length + (direct ? 1 : 0) ? `${v.join(', ')} et ${n - v.length} autres` : v.join(', ');
  $('m2').textContent = bat ? `Nouveau record : ${nombre(P.distance)} m` : `${nombre(P.distance)} m, record ${nombre(P.record)} m`;
  const m = [...sauveurs.values()].sort((a, b) => b.v - a.v).slice(0, 3); $('m3').innerHTML = ''; if (m.length) { const t = document.createElement('span'); t.textContent = 'Les sauveurs du live'; $('m3').append(t); m.forEach((x, i) => { const b = document.createElement('b'); b.textContent = `${i + 1}. ${x.nom}`; $('m3').append(b); }); }
  setTimeout(() => etape === 'mort' && $('mort').classList.add('on'), TEST ? 0 : 700); videAnnonces();
  try { localStorage.setItem('requin-record', Math.floor(P.record)); } catch { }
}

// ---------- sons ----------
let ctx, sons = {}, boucles = {}; const GAIN = { poisson: 3.5, baleine: 2.4, choc: 1.4 };
async function chargeSons() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); await Promise.all(['mer', 'tension', 'croc', 'grogne', 'rame', 'monte', 'moteur', 'baleine', 'poisson', 'choc'].map(async n => { try { sons[n] = await ctx.decodeAudioData(await (await fetch(`./sons/${n}.mp3`)).arrayBuffer()); } catch { } })); for (const n of ['mer', 'tension']) if (sons[n]) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = sons[n]; s.loop = true; g.gain.value = 0; s.connect(g).connect(ctx.destination); s.start(); boucles[n] = g; } } catch { } }
const dernier = {};
function son(n, v = 1) { if (muet || !sons[n] || h - (dernier[n] || -9) < .12) return; dernier[n] = h; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = sons[n]; g.gain.value = v * (GAIN[n] || 1) * .7; s.playbackRate.value = .94 + Math.random() * .12; s.connect(g).connect(ctx.destination); s.start(); }
function sonContinu() { if (!ctx) return; const f = etape === 'fuite'; if (muet) { for (const b of Object.values(boucles)) b.gain.setTargetAtTime(0, ctx.currentTime, .1); return; } boucles.mer?.gain.setTargetAtTime(.35, ctx.currentTime, .4); boucles.tension?.gain.setTargetAtTime(f ? .12 + .5 * (1 - doux(8, 55, P.ecart)) : 0, ctx.currentTime, .5); }

// ---------- faux public ----------
const NOMS = 'Nadia,Kevin59,Mamie Jo,Léo,Clara,Sofiane,Titi75,Le Boulanger,Inès,Momo13,Juju,Papy Marcel,Camille,Yanis,La Chouette,Bruno62,Lina,Tonton Rémi,Océane,Karim,Zoé,Le Facteur,Hugo,Mélanie,Samir,Princesse31,Axel,Gégé,Fatou,Romain,Lola,Capitaine Bob,Manon,Idriss,Chloé,Le Grand Max,Sarah,Dédé,Enzo,Maëva'.split(',');
const PHRASES = ['au secours !', 'plus vite', 'il arrive !!', 'gauche', 'droite', 'ramez', 'je veux pas mourir', 'attention', 'mdr', 'une rose vite', 'on va battre le record'];
let public_ = 'normal'; const pseudo = () => NOMS[Math.floor(al() * NOMS.length)] + (public_ === 'foule' && al() < .5 ? Math.floor(al() * 90 + 10) : '');
function fauxPublic(dt) { if (direct || etape !== 'fuite') return; const t = PUBLIC[public_]; for (const k in t) { let n = t[k] * dt; n = Math.floor(n) + (al() < n % 1 ? 1 : 0); if (n) feint(k, pseudo(), n); } }
const feint = (k, nom, n = 1) => recevoir(k === 'message' ? { type: 'message', pseudo: nom, texte: al() < .45 ? PHRASES[Math.floor(al() * PHRASES.length)] : '' } : k === 'jaime' ? { type: 'jaime', nombre: n } : { type: 'cadeau', pseudo: nom, pieces: { rame: 1, moteur: 30, baleine: 199, poisson: 1 }[k], sabotage: k === 'poisson' });

// ---------- réglages et liaison avec le live ----------
const SABOTEURS = { 5827: 'Une glace', 6064: 'Un GG', 5269: 'Un TikTok', 5487: 'Un cœur avec les doigts' };
const reglages = Object.assign({ mode: 'essai', compte: 'sauve.qui.peut1', cle: '', sabotage: '5827' }, lis('requin-reglages'));
function lis(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }
const garde = () => { try { localStorage.setItem('requin-reglages', JSON.stringify(reglages)); } catch { } };
let direct = null, spectateurs = 0, muet = false, surPC = false; const ICI = /claude|anthropic/.test(location.hostname);
if (!ICI && !TEST) fetch('./moteur.json').then(r => r.ok ? r.json() : null).then(m => { surPC = m?.moteur === 'pc'; mode(reglages.mode); }).catch(() => { });
function mode(m) {
  reglages.mode = m; const live = m === 'live';
  $('choixEssai').setAttribute('aria-pressed', !live); $('choixLive').setAttribute('aria-pressed', live);
  $('texteEssai').hidden = live; $('formLive').hidden = !live || ICI; $('texteIci').hidden = !live || !ICI; $('champCle').hidden = surPC;
  $('go').disabled = live && ICI;
}
$('choixEssai').onclick = () => mode('essai'); $('choixLive').onclick = () => mode('live');
$('compte').value = reglages.compte; $('cle').value = reglages.cle;
for (const [k, t] of [...Object.entries(SABOTEURS), ['0', 'Aucun']]) { const o = document.createElement('option'); o.value = k; o.textContent = t; $('sabotage').append(o); }
$('sabotage').value = reglages.sabotage; $('sabotage').onchange = () => { reglages.sabotage = $('sabotage').value; garde(); };
function relie() {
  direct?.ferme(); const p = new URLSearchParams(location.search), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const adresse = local && p.get('ws') || (surPC ? `ws://${location.host}/flux` : undefined);
  direct = lien({ source: surPC ? 'pc' : 'cle', compte: reglages.compte, cle: reglages.cle, adresse, surEvenement: recevoir, surEtat: e => { $('etatLive').textContent = e.texte; $('temoin').dataset.e = e.code; if (e.code === 'refus') ouvreRegie(true); } });
}
function ouvreRegie(o) { $('regie').hidden = !o; }
$('temoin').onclick = () => ouvreRegie($('regie').hidden); $('fermeRegie').onclick = () => ouvreRegie(false);
$('muet').onclick = () => { muet = !muet; $('muet').textContent = muet ? 'Remettre le son' : 'Couper le son'; };
$('zero').onclick = () => { rec = 0; P.record = P.distance; try { localStorage.removeItem('requin-record'); } catch { } };
$('relance').onclick = () => relie(); $('quitte').onclick = () => location.reload();
setInterval(() => { if (!direct || $('regie').hidden) return; const c = direct.etat.compteur; if (c) $('chiffres').textContent = `${nombre(spectateurs)} spectateurs, ${nombre(c.message)} messages, ${nombre(c.jaime)} j’aime, ${nombre(c.cadeau)} cadeaux, ${nombre(c.pieces)} pièces`; }, 500);

// ---------- commandes ----------
for (const [k, t] of [['message', 'Monter à bord'], ['jaime', '20 j’aime'], ['rame', 'Rose : rame'], ['moteur', 'Moteur'], ['baleine', 'Baleine'], ['poisson', 'Saboter']]) { const b = document.createElement('button'); b.textContent = t; if (k === 'poisson') b.className = 'm'; b.onclick = () => { feint(k, 'Capitaine', k === 'jaime' ? 20 : 1); if (k === 'jaime') elan = Math.max(elan, .5); }; $('actions').append(b); }
for (const k of ['personne', 'calme', 'normal', 'foule']) { const b = document.createElement('button'); b.textContent = { personne: 'Personne', calme: 'Calme', normal: 'Normal', foule: 'Foule' }[k]; b.setAttribute('aria-pressed', k === public_); b.onclick = () => { public_ = k; for (const o of $('public').children) o.setAttribute('aria-pressed', o === b); }; $('public').append(b); }
$('cache').onclick = () => { $('essai').hidden = true; $('ouvre').hidden = false; }; $('ouvre').onclick = () => { $('essai').hidden = false; $('ouvre').hidden = true; };
let bouge = false; const vise = ev => { const r = scene.getBoundingClientRect(); but = ((ev.clientX - r.left) / r.width - .5) * 6; touche = h; };
$('c').addEventListener('pointerdown', ev => { bouge = true; vise(ev); }); addEventListener('pointermove', ev => bouge && vise(ev)); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => bouge = false);
addEventListener('keydown', e => { if (e.key === 'ArrowLeft') but -= .8, touche = h; if (e.key === 'ArrowRight') but += .8, touche = h; });
let parti = false; $('go').onclick = () => {
  if (reglages.mode === 'live') {
    reglages.compte = nomDeCompte($('compte').value); reglages.cle = $('cle').value.trim();
    if (!reglages.compte || (!surPC && !reglages.cle && !new URLSearchParams(location.search).get('ws'))) { $('manque').hidden = false; return; }
    $('essai').hidden = $('ouvre').hidden = true; $('temoin').hidden = false; relie();
  }
  garde(); parti = true; scene.classList.remove('attend'); $('debut').hidden = true; vider(); attente.length = 0; P = partie(rec); etape = 'depart'; chrono = 0; chargeSons(); veille();
};
const veille = () => { try { navigator.wakeLock?.request('screen').catch(() => { }); } catch { } };   // l'écran reste allumé (page en https)
document.addEventListener('visibilitychange', () => { if (document.hidden) return; ctx?.resume(); if (parti) veille(); direct?.reveille(); });
$('c').addEventListener('pointerdown', () => ctx?.state !== 'running' && ctx?.resume());

// ---------- boucle ----------
taille(); P.ecart = 14; for (const n of NOMS.slice(0, 11)) monter(n); for (let i = 0; i < 90; i++) { P.ecart = 14; pas(1 / 30); } videAnnonces(); mode(reglages.mode);
let avant = 0, lent = 0, nb = 0;
function boucle(t) { requestAnimationFrame(boucle); const brut = (t - avant) / 1000; avant = t; const dt = Math.min(.05, brut || .016);
  if (parti) fauxPublic(dt); else P.ecart = 14; pas(dt); if (!parti) videAnnonces();
  rendu.render(S, cam);
  if (parti && brut < .5) { lent += brut; if (++nb === 90) { if (lent / nb > .024 && finesse > .9) { finesse = Math.max(.9, finesse * .82); taille(); } else if (lent / nb > .03 && sol.castShadow) sol.castShadow = false; lent = nb = 0; } } }
if (TEST) { parti = false; window.essai = { pas0: pas, etape: () => etape, icone: () => { rad.visible = false; req.position.set(0, .3, 0); req.rotation.set(-.2, 0, 0); cam.fov = 30; cam.position.set(0, 2.2, 15); cam.lookAt(0, 1.1, 0); cam.aspect = 1; cam.updateProjectionMatrix(); rendu.setSize(512, 512, false); rendu.render(S, cam); }, attente: () => attente.length, sauveurs: () => [...sauveurs.values()], pas(n, dt = 1 / 30, pub = true) { for (let i = 0; i < n; i++) { if (pub) fauxPublic(dt); pas(dt); } rendu.render(S, cam); }, feint, set: (k, v) => P[k] = v, etat: () => ({ dessins: rendu.info.render.calls, triangles: rendu.info.render.triangles, etape, ...P, gens: gens.size }), go: () => { $('go').onclick(); } }; rendu.render(S, cam); } else requestAnimationFrame(boucle);
