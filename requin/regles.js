// Règles du jeu, sans affichage : on peut les simuler toutes seules (voir essai-regles.mjs).
export const R = {
  depart: 70, max: 100,          // écart radeau-requin, en mètres
  vitesse: 4,                    // mètres parcourus par seconde
  poursuite: .8, durcit: .7, dureeDurcit: 420,   // vitesse de rapprochement, puis son augmentation
  adapte: .6, adapteFin: 1.35, dureeAdapte: 1500,                    // le requin suit l'aide moyenne reçue : la tension tient avec 5 ou 500 spectateurs
  attaque: { tousLes: 26, duree: 8, force: 1.9 }, repos: { duree: 7, gain: 1.1 },
  jaime: .05, message: .3,
  rame: 3, soutien: 3, moteur: { duree: 8, gain: 3.5 }, baleine: { gain: 60, assomme: 8 }, geante: 20,
  poisson: { perte: 6, duree: 6, force: 1.1 },
  bouee: 4, rocher: 7,
};
export function partie(record = 0) {
  return { ecart: R.depart, distance: 0, t: 0, record, moteur: 0, assomme: 0, excite: 0, cycle: 8, aide: 0, mort: false };
}
const zone = e => e > 60 ? 1.5 : e > 25 ? 1 : e > 8 ? .55 : .32;   // plus il est près, plus il a du mal : le suspense dure
export function avance(p, dt) {
  if (p.mort) return p;
  p.t += dt; p.cycle += dt;
  const a = R.attaque, phase = p.cycle % a.tousLes;
  p.phase = p.assomme > 0 ? 'assomme' : phase < a.duree && p.cycle > a.tousLes ? 'attaque' : phase > a.tousLes - R.repos.duree ? 'repos' : 'poursuite';
  let v = zone(p.ecart) * (R.poursuite + R.durcit * Math.min(1, p.t / R.dureeDurcit) + (R.adapte + (R.adapteFin - R.adapte) * Math.min(1, p.t / R.dureeAdapte)) * p.aide);
  if (p.phase === 'attaque') v *= a.force;
  if (p.phase === 'repos') v = -R.repos.gain;
  if (p.phase === 'assomme') v = 0;
  if (p.excite > 0 && p.assomme <= 0) v += R.poisson.force;
  if (p.moteur > 0) aider(p, R.moteur.gain * dt);
  for (const k of ['moteur', 'assomme', 'excite']) p[k] = Math.max(0, p[k] - dt);
  p.aide *= Math.exp(-dt / 35);
  p.ecart = Math.min(R.max, p.ecart - v * dt);
  p.distance += (R.vitesse + (p.moteur > 0 ? 3 : 0)) * dt;
  p.record = Math.max(p.record, p.distance);
  if (p.ecart <= 0) { p.ecart = 0; p.mort = true; }
  return p;
}
export function aider(p, m) { p.ecart = Math.min(R.max, p.ecart + m); p.aide += m / 35; }
export function action(p, nom, n = 1) {
  if (p.mort) return;
  if (nom === 'jaime') aider(p, R.jaime * n);
  if (nom === 'message') aider(p, R.message);
  if (nom === 'rame') aider(p, R.rame * n);
  if (nom === 'moteur') { aider(p, 1); p.moteur = Math.min(60, p.moteur + R.moteur.duree * n); }
  if (nom === 'baleine') { aider(p, R.baleine.gain); p.assomme = Math.min(30, p.assomme + R.baleine.assomme * n); }
  if (nom === 'geante') { p.ecart = R.max; p.assomme = Math.min(45, p.assomme + R.geante); p.aide += 2; }
  if (nom === 'soutien') aider(p, R.soutien);
  if (nom === 'poisson') { p.ecart = Math.max(.5, p.ecart - R.poisson.perte); p.excite = Math.min(30, p.excite + R.poisson.duree); }
  if (nom === 'bouee') aider(p, R.bouee);
  if (nom === 'rocher') p.ecart = Math.max(.5, p.ecart - R.rocher);
}
// Faux public : événements par seconde
export const PUBLIC = {
  personne: {},
  calme:  { message: .2, jaime: 1, rame: .03, moteur: .004, baleine: 0, poisson: .01 },
  normal: { message: .7, jaime: 6, rame: .15, moteur: .02, baleine: .004, poisson: .04 },
  pluie:  { message: 3, jaime: 90, rame: 1, moteur: .14, baleine: .03, poisson: .2 },
  foule:  { message: 2.2, jaime: 40, rame: .7, moteur: .08, baleine: .014, poisson: .18 },
};
