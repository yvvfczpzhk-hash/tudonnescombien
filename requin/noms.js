// Ce qui s'affiche à l'écran vient d'inconnus : on retire liens, insultes et caractères piégés.
const INTERDITS = ['connard', 'connasse', 'salope', 'salaud', 'pute', 'putain', 'encule', 'enculer', 'batard', 'nique', 'niquer', 'ntm', 'fdp', 'bite', 'couille', 'chatte', 'branle', 'suce', 'sucer', 'pedophile', 'pedo', 'pd', 'tapette', 'tarlouze', 'gouine', 'negre', 'negro', 'bougnoule', 'bamboula', 'youpin', 'chinetoque', 'raton', 'feuj', 'nazi', 'hitler', 'viol', 'violeur', 'suicide', 'daesh', 'porno', 'porn', 'sexe', 'sex', 'nude', 'nudes', 'onlyfans', 'fuck', 'fucker', 'fucking', 'bitch', 'cunt', 'dick', 'cock', 'pussy', 'whore', 'slut', 'rape', 'rapist', 'nigger', 'nigga', 'faggot', 'retard', 'kys'];
const PARTOUT = ['connard', 'salope', 'encul', 'niquetamere', 'niktamere', 'negro', 'bougnoul', 'hitler', 'pedophil', 'nigger', 'nigga', 'faggot', 'fuck', 'onlyfan', 'tarlouz', 'youpin', 'filsdepute'];
const LIEN = /(https?:|www\.|\.(com|fr|net|gg|io|me|ru|xyz)\b|t\.me|discord|whatsapp|telegram|snap\s*:)/i;

const aplatit = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[0134578@$!]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' })[c]);
export function choque(s) {
  const plat = aplatit(s).replace(/(?<![a-z])[a-z](?:[^a-z]+[a-z](?![a-z])){2,}/g, m => m.replace(/[^a-z]/g, '')), mots = plat.split(/[^a-z]+/), colle = plat.replace(/[^a-z]/g, ''), serre = colle.replace(/(.)\1+/g, '$1');
  return LIEN.test(s) || /\d[\d .-]{7,}\d/.test(s) || mots.some(m => INTERDITS.includes(m) || INTERDITS.includes(m.replace(/s$/, ''))) || PARTOUT.some(p => colle.includes(p) || serre.includes(p.replace(/(.)\1+/g, '$1')));
}
// Retire les caractères invisibles, les changements de sens d'écriture et les accents empilés
const lisse = s => String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/gu, c => c === '\u200d' ? c : '').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim();
const coupe = (s, n) => { const c = [...new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(s)].map(x => x.segment); return c.length > n ? c.slice(0, n - 1).join('').trim() + '…' : s; };

export function nettoie(pseudo, id = '') {
  const s = lisse(pseudo);
  return !s || !/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(s) || choque(s) ? 'Passager ' + (String(id).replace(/\D/g, '').slice(-3) || Math.floor(Math.random() * 900 + 100)) : coupe(s, 16);
}
export function propre(texte) { const s = lisse(texte).replace(/\[[a-z]+\]/gi, '').trim(); return !s || choque(s) ? '' : coupe(s, 28); }
