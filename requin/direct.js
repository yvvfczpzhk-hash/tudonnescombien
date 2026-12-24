// Liaison avec le live : ouvre le flux, le traduit, et se reconnecte tout seul.
// Deux sources, même format de messages :
//  - « cle » : service Euler Stream, joint directement par le téléphone avec sa clé personnelle
//  - « pc »  : le petit serveur du dossier moteur/, qui sert aussi la page
import { traducteur } from './traduire.js';

const EULER = 'wss://ws.eulerstream.com';
const RAISONS = {   // code de fermeture -> [texte, délai avant nouvel essai en secondes ; 0 = on arrête]
  4005: ['Le live est terminé', 20], 4006: ['Flux silencieux, je relance', 1], 4400: ['Nom du compte ou clé incorrects', 0],
  4401: ['Clé refusée', 0], 4403: ['Cette clé ne permet pas de lire ce compte', 0], 4404: ['Le live n’a pas encore commencé', 20],
  4429: ['Trop de connexions, je patiente', 60], 4555: ['Je renouvelle la connexion', 1],
};
const SILENCE = 60;   // un live envoie au moins le nombre de spectateurs toutes les quelques secondes

export function lien({ source, compte, cle, adresse, surEvenement, surEtat, Prise = WebSocket }) {
  compte = nomDeCompte(compte);
  // On garde le même traducteur d'une connexion à l'autre : rien n'est perdu ni compté deux fois.
  const traduire = traducteur({ depuis: Date.now() - 30000 });
  const compteur = { message: 0, jaime: 0, cadeau: 0, pieces: 0 };
  let prise, voulu = true, essais = 0, minuteur, garde, dernier = 0, etat = {};

  const dire = (code, texte) => surEtat?.(etat = { code, texte, compteur });
  const url = () => {
    const q = new URLSearchParams({ uniqueId: compte });
    if (source === 'cle') q.set('apiKey', cle);
    return `${adresse || EULER}?${q}`;
  };
  function ouvre() {
    clearTimeout(minuteur); if (!voulu) return;
    dire('cherche', essais ? 'Reconnexion…' : 'Connexion…');
    let p; try { p = prise = new Prise(url()); } catch { return plusTard('Adresse injoignable', 10); }
    dernier = Date.now();
    clearInterval(garde); garde = setInterval(() => { if (Date.now() - dernier > SILENCE * 1000) lache(p, 4006); }, 5000);
    p.onmessage = m => {
      if (p !== prise) return;
      dernier = Date.now(); let lot; try { lot = JSON.parse(m.data); } catch { return; }
      if (etat.code !== 'ok') { essais = 0; dire('ok', 'Relié au live'); }
      for (const brut of lot.messages || [lot]) {
        let e; try { e = traduire(brut); } catch { continue; }   // un message inconnu ne doit jamais arrêter le jeu
        if (!e) continue;
        if (e.type in compteur) compteur[e.type] += e.type === 'jaime' ? e.nombre : 1;
        if (e.type === 'cadeau') compteur.pieces += e.pieces * e.nombre;
        surEvenement(e);
      }
    };
    p.onclose = c => lache(p, c.code);
  }
  function lache(p, code) {
    if (p !== prise) return;
    prise = null; clearInterval(garde); try { p.close(); } catch { }
    if (!voulu) return;
    const [texte, delai] = RAISONS[code] || ['Connexion coupée, je relance', Math.min(30, 2 ** Math.min(5, essais))];
    if (!delai) { voulu = false; return dire('refus', texte); }
    plusTard(texte, delai, code === 4404 || code === 4005);
  }
  function plusTard(texte, delai, attente) { essais++; dire(attente ? 'attente' : 'coupe', texte); clearTimeout(minuteur); minuteur = setTimeout(ouvre, delai * 1000); }

  ouvre();
  return {
    // Au retour sur la page (l'iPhone coupe les connexions en arrière-plan), on n'attend pas le prochain essai.
    reveille() { if (voulu && !prise) ouvre(); else if (prise && prise.readyState > 1) lache(prise, 4006); },
    ferme() { voulu = false; clearTimeout(minuteur); clearInterval(garde); const p = prise; prise = null; try { p?.close(); } catch { } },
    get etat() { return etat; },
  };
}
export const nomDeCompte = s => String(s || '').trim().replace(/^.*tiktok\.com\/@?/i, '').replace(/[/?].*$/, '').replace(/^@/, '');
