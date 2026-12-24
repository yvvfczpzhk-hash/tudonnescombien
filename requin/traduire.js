// Transforme ce que TikTok envoie pendant un live en événements simples pour le jeu.
// Accepte les deux formats connus (gift.name / giftDetails.giftName).
import { nettoie, propre } from './noms.js';

const net = v => Number(v) || 0;

export function traducteur({ depuis = 0 } = {}) {
  const vus = new Set(), series = new Map();   // messages déjà lus, séries de cadeaux en cours

  function dejaVu(id) {
    if (!id || id === '0') return false;
    if (vus.has(id)) return true;
    vus.add(id);
    if (vus.size > 6000) for (const k of vus) { vus.delete(k); if (vus.size <= 4000) break; }
    return false;
  }

  return function traduire({ type, data: d } = {}) {
    if (!type || !d) return null;
    const id = d.common?.msgId;
    if (dejaVu(id)) return null;
    // À la connexion, TikTok renvoie les derniers messages : on ignore ceux d'avant la partie.
    const quand = net(d.common?.createTime);
    if (depuis && quand > 1e12 && quand < depuis) return null;
    const u = d.user, base = u ? { cle: String(u.id || u.displayId || u.nickname || ''), pseudo: nettoie(u.nickname || u.displayId, u.id) } : null;

    switch (type) {
      case 'WebcastChatMessage':
        return base && { type: 'message', ...base, texte: propre(d.comment ?? d.content) };
      case 'WebcastEmoteChatMessage':
        return base && { type: 'message', ...base, texte: '' };
      case 'WebcastLikeMessage':
        return { type: 'jaime', ...base, nombre: Math.max(1, net(d.likeCount ?? d.count)) };
      case 'WebcastSocialMessage':
        // 1 = abonnement, 3 = partage (vérifié par le texte quand il est présent)
        return base && (net(d.action) === 1 ? { type: 'abonne', ...base } : net(d.action) === 3 ? { type: 'partage', ...base } : null);
      case 'WebcastRoomUserSeqMessage':
        return { type: 'public', nombre: net(d.total ?? d.viewerCount) };
      case 'WebcastControlMessage':
        return net(d.action) === 3 ? { type: 'fin' } : null;
      case 'WebcastGiftMessage': {
        if (!base) return null;
        const g = d.gift || d.giftDetails || {}, cadeau = String(d.giftId ?? g.id ?? '');
        const total = Math.max(1, net(d.repeatCount), net(d.comboCount)) * Math.max(1, net(d.groupCount));
        // Une série (rose ×8) arrive en plusieurs messages qui donnent le total : on ne compte que le nouveau.
        const serie = d.groupId && d.groupId !== '0' ? `${base.cle}|${cadeau}|${d.groupId}` : null;
        let nombre = total;
        if (serie) {
          nombre = total - (series.get(serie) || 0);
          if (nombre <= 0) return null;
          series.set(serie, total);
          if (series.size > 3000) for (const k of series.keys()) { series.delete(k); if (series.size <= 2000) break; }
        }
        return { type: 'cadeau', ...base, cadeau, nom: g.name || g.giftName || 'cadeau', pieces: Math.max(1, net(g.diamondCount)), nombre };
      }
    }
    return null;
  };
}
