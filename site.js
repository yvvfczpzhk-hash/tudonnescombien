{
const $ = i => document.getElementById(i);
const eur = v => v.toFixed(2).replace('.', ',') + '\u00a0€';
const nombre = s => parseFloat(String(s).replace(/\s/g, '').replace(',', '.'));
const colle = t => t.replace(/ (?=[?!:%€])|(?<=\d) (?=g\b)/g, '\u00a0');
const entier = v => Math.round(v).toLocaleString('fr-FR').replace(/\s/g, '\u00a0');

/* ---------- compteur de visites : ni cookie, ni identifiant, envoyé une fois la page affichée ---------- */
const NON = 'tdc-non', refuse = () => { try { return !!localStorage.getItem(NON); } catch { return false; } };
const compter = (q, plus) => {
  if (!/(^|\.)tudonnescombien\.fr$/.test(location.hostname) || navigator.webdriver || refuse()) return;
  /* en GET et sans cookie : un POST ferait poser un cookie anti-robot par l'hébergeur */
  try { fetch('/compteur.php?' + new URLSearchParams({ q, p: location.pathname, e: matchMedia('(max-width:900px)').matches ? 'mobile' : 'ordi', ...plus }), { keepalive: true, credentials: 'omit', cache: 'no-store', priority: 'low' }).catch(() => {}); } catch {}
};
const arrivee = () => {
  let s = new URLSearchParams(location.search).get('utm_source') || '', a = 1;
  try { const h = document.referrer && new URL(document.referrer).hostname.replace(/^www\./, ''); if (h === location.hostname) { a = 0; s = ''; } else s ||= h; } catch {}
  if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate') a = 0;
  compter('vue', { s: a ? s || 'direct' : '', a });
};
const calme = () => (window.requestIdleCallback || setTimeout)(arrivee);
const lancer = () => document.readyState === 'complete' ? calme() : addEventListener('load', calme, { once: true });
document.prerendering ? document.addEventListener('prerenderingchange', lancer, { once: true }) : lancer();
if ($('compteur-non')) {
  const b = $('compteur-non'), dire = () => b.textContent = refuse() ? 'Compter à nouveau mes visites' : 'Ne pas compter mes visites';
  b.addEventListener('click', () => { try { refuse() ? localStorage.removeItem(NON) : localStorage.setItem(NON, '1'); } catch {} dire(); }); dire(); b.hidden = false;
}

/* ---------- aperçu : une page à la fois, selon l'ancre ---------- */
const pages = [...document.querySelectorAll('[data-page]')];
if (pages.length) {
  const aller = () => {
    const c = location.hash.slice(1), p = pages.find(x => x.dataset.page === c) || pages.find(x => x.dataset.page === 'jeu');
    pages.forEach(x => x.hidden = x !== p); scrollTo(0, 0); dispatchEvent(new Event('resize'));
  };
  addEventListener('hashchange', aller); aller();
}

/* ---------- jeu ---------- */
if ($('donnees')) {
  const D = JSON.parse($('donnees').textContent), ESSAIS = 5, CLE = 'tdc-1', JOUR = 864e5;
  /* la date de Paris fait foi, partout dans le monde */
  const paris = () => { const [a, m, j] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date()).split('-').map(Number); return Date.UTC(a, m - 1, j); };
  const debut = Date.parse(D.debut + 'T00:00:00Z'), auj = Math.max(0, Math.round((paris() - debut) / JOUR));
  let jour = auj, E = { parties: {} };
  try { const v = JSON.parse(localStorage.getItem(CLE)); if (v && v.parties) E = v; } catch {}
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(E)); } catch {} };
  const question = j => { const [slug, an] = D.cal[j % D.cal.length], p = D.produits[slug]; return { ...p, slug, an, prix: p.s.find(x => x[0] === an)[1] }; };
  const partie = j => E.parties[j] || [];
  const juge = (g, p) => { const r = Math.abs(g - p) / p + (Math.abs(g - p) < .011 ? -1 : 0); return r <= .05 ? 4 : r <= .15 ? 3 : r <= .35 ? 2 : r <= .7 ? 1 : 0; };
  const MOT = ['et c’est froid.', 'et c’est tiède.', 'mais tu chauffes.', 'mais tu brûles !'], RESTE = ['', 'Dernier essai !', 'Encore 2 essais.', 'Encore 3 essais.', 'Encore 4 essais.'];
  const gagne = j => partie(j).some(x => juge(x, question(j).prix) === 4), finie = j => gagne(j) || partie(j).length >= ESSAIS;
  const smic = (v, a) => Math.round(v / D.smic[a] * 60), duree = n => n >= 60 ? `${Math.floor(n / 60)}\u00a0h\u00a0${String(n % 60).padStart(2, '0')}` : `${n}\u00a0minutes`;
  const date = (j, o) => new Date(debut + j * JOUR).toLocaleDateString('fr-FR', { timeZone: 'UTC', ...o });
  function serie() { let n = 0, j = finie(auj) ? auj : auj - 1; while (j >= 0 && gagne(j) && (E.leJour || {})[j]) { n++; j--; } return n; }

  const ici = f => `calc(27px + ${f} * (100% - 54px))`;
  function bouger() {
    const q = question(jour), v = +$('curseur').value, svg = $('heros').firstElementChild; $('piste').style.setProperty('--v', v / q.max);
    $('prix').textContent = eur(v); $('prix').classList.toggle('long', v >= 10); $('curseur').setAttribute('aria-valuetext', eur(v));
    if (!svg) return; const f = finie(jour), c = $('piste').getBoundingClientRect(), o = innerWidth / 2 + (q.img === 'baguette' ? -60 : innerWidth > 700 ? innerWidth * .22 : 0);
    svg.style.setProperty('--x', f ? 0 : Math.max(-1, Math.min(1, (c.left + 32 + v / q.max * (c.width - 64) - o) / (innerWidth * .3))).toFixed(2)); svg.style.setProperty('--y', f ? 0 : .7);
  }
  function dessiner(place) {
    const q = question(jour), g = partie(jour), f = finie(jour), z = $('accueil').style, passe = q.an !== D.an, x = g.at(-1);
    q.t.forEach((c, i) => z.setProperty(['--c1', '--c2', '--k', '--kl', '--p'][i], c));
    $('nom').textContent = passe ? `${q.nom} en ${q.an}` : q.nom;
    $('det').textContent = colle((q.det ? q.det[0].toUpperCase() + q.det.slice(1) + '. ' : '') + `Son prix moyen en France${passe ? ` en ${q.an}` : ''}${f ? '.' : ' ?'}`);
    const h = $('heros'), k = q.img === 'baguette' ? 'baguette-large' : q.img; if (h.dataset.k !== k) { h.dataset.k = k; h.innerHTML = D.heros[k]; h.firstElementChild.classList.toggle('large', k === 'baguette-large'); }
    h.className = 'heros' + (f ? gagne(jour) ? ' gagne' : ' perdu' : x !== undefined && juge(x, q.prix) === 0 ? ' perdu' : '');
    const c = $('curseur'); if (place) { c.max = q.max; c.step = q.pas; c.value = x ?? q.max / 2; }
    const bas = Math.max(-1, ...g.filter(v => v < q.prix)), haut = Math.min(Infinity, ...g.filter(v => v > q.prix)), pres = bas >= 0 && haut < Infinity && (haut - bas) / q.max < (innerWidth > 700 ? .3 : .62);
    $('rail').innerHTML = (bas >= 0 ? `<i style="left:0;width:${ici(bas / q.max)}"></i>` : '') + (haut < Infinity ? `<i style="right:0;left:${ici(haut / q.max)}"></i>` : '');
    const drap = (v, t, d) => `<b style="left:${v / q.max * 100}%;--d:${d}">${eur(v).replace(',00', '')} : ${t}</b>`, bord = (v, d) => v / q.max < .1 ? '-15%' : v / q.max > .9 ? '-85%' : d;
    $('repere').innerHTML = [0, 1, 2, 3, 4].map(i => { const v = q.max * i / 4; return `<s style="left:${i * 25}%">${Number.isInteger(v) ? v + '\u00a0€' : eur(v)}</s>`; }).join('') + (bas >= 0 ? drap(bas, 'plus', bord(bas, pres ? '-88%' : '-50%')) : '') + (haut < Infinity ? drap(haut, 'moins', bord(haut, pres ? '-12%' : '-50%')) : '');
    const dire = x === undefined ? 'Fais glisser. Tu as cinq essais, à 5 % près.' : f ? (gagne(jour) ? (g.length === 1 ? 'Du premier coup, chapeau !' : `Trouvé en ${g.length} essais. C’était :`) : 'Perdu ! C’était :') : `${eur(x)} ? C’est ${x < q.prix ? 'plus' : 'moins'}, ${MOT[juge(x, q.prix)]} ${RESTE[ESSAIS - g.length]}`;
    $('msg').textContent = colle(dire); $('msgfin').textContent = f ? colle(dire) : '';
    $('accueil').classList.toggle('fini', f); bouger();
    if (f) {
      const [a, v] = passe ? [D.an, q.s.at(-1)[1]] : q.s[0];
      $('vrai').textContent = eur(q.prix);
      $('avant').textContent = passe
        ? `Aujourd’hui, c’est ${eur(v)}. En temps de travail au Smic, on est passé de ${duree(smic(q.prix, q.an))} à ${duree(smic(v, a))}.`
        : `En ${a}, c’était ${eur(v)}. En temps de travail au Smic, on est passé de ${duree(smic(v, a))} à ${duree(smic(q.prix, q.an))}.`;
      courbe(q); const n = serie();
      $('serie').textContent = n > 1 ? `Série : ${n} jours` : n ? 'Série : 1 jour' : 'Série : 0 jour';
      const h = $('histoire'), u = h.getAttribute('href'); h.setAttribute('href', u.startsWith('#') ? '#prix-' + q.slug : '/prix/' + q.slug + '/');
    }
    const L = []; for (let j = auj; j >= Math.max(0, auj - 7); j--) L.push(`<button data-j="${j}" aria-pressed="${j === jour}">${j === auj ? 'Aujourd’hui' : j === auj - 1 ? 'Hier' : date(j, { day: 'numeric', month: 'short' })}${finie(j) ? (gagne(j) ? ', gagné' : ', perdu') : ''}</button>`);
    $('passes').innerHTML = L.length > 1 ? '<span>Rejouer un jour passé</span>' + L.join('') : '';
    horloge();
  }
  function courbe(q) {
    const c = $('courbe'), S = q.s, w = c.clientWidth || 340, h = 132, mx = Math.max(...S.map(p => p[1])), a0 = S[0][0], a1 = S.at(-1)[0];
    const X = a => 6 + (w - 12) * (a - a0) / (a1 - a0), Y = v => h - 24 - (h - 50) * v / mx, t = S.map(([a, v], i) => `${i ? 'L' : 'M'}${X(a).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
    c.setAttribute('viewBox', `0 0 ${w} ${h}`); c.setAttribute('aria-label', `Prix ${q.de} de ${a0} à ${a1}`);
    c.innerHTML = `<path d="${t}L${X(a1)} ${h - 24}L${X(a0)} ${h - 24}z" fill="#fff1dc" opacity=".55"/><path d="${t}" fill="none" stroke="#1d2a4f" stroke-width="4.5" stroke-linejoin="round"/><circle cx="${X(q.an)}" cy="${Y(q.prix)}" r="8" fill="#ffd23f" stroke="#1d2a4f" stroke-width="4"/><text x="4" y="${h - 5}">${a0}</text><text x="${w - 4}" y="${h - 5}" text-anchor="end">${a1}</text><text x="4" y="${Y(S[0][1]) - 10}">${eur(S[0][1])}</text>`;
  }
  function horloge() {
    const p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()), n = t => +p.find(x => x.type === t).value, r = 1440 - n('hour') * 60 - n('minute');
    $('suivant').textContent = `Prochain dans ${Math.floor(r / 60)}\u00a0h\u00a0${String(r % 60).padStart(2, '0')}`;
  }
  function proposer() {
    const v = Math.round($('curseur').value * 100) / 100; if (finie(jour)) return;
    if (partie(jour).includes(v)) { $('msg').textContent = `Tu as déjà dit ${eur(v)}. Déplace le curseur.`; return; }
    if (!(v > 0)) { $('msg').textContent = 'Rien n’est gratuit ici ! Déplace le curseur.'; return; }
    (E.parties[jour] ??= []).push(v); if (jour === auj) (E.leJour ??= {})[jour] = 1; garder(); dessiner();
    if (finie(jour)) { $('fin').focus({ preventScroll: true }); if (jour === auj) compter(gagne(jour) ? 'gagne' : 'perdu'); }
  }
  $('curseur').addEventListener('input', bouger);
  $('curseur').addEventListener('keydown', e => { if (e.key === 'Enter') proposer(); });
  for (const [i, n] of [['moins', -1], ['plus', 1]]) $(i).addEventListener('click', () => { const c = $('curseur'); n < 0 ? c.stepDown() : c.stepUp(); bouger(); });
  $('ok').addEventListener('click', proposer);
  $('passes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; jour = +b.dataset.j; dessiner(true); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); });
  $('partager').addEventListener('click', async () => {
    compter('partage');
    const q = question(jour), g = partie(jour), n = g.map(x => ['🟦', '🟨', '🟧', '🟥', '🟩'][juge(x, q.prix)]).join('');
    const t = `Tu donnes combien ? ${date(jour, { day: 'numeric', month: 'long' })}, ${gagne(jour) ? g.length : 'X'}/5\n${n}${D.base ? '\n' + D.base : ''}`, b = $('partager');
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ text: t }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(t); b.textContent = 'Score copié'; } catch { b.textContent = n; }
    setTimeout(() => b.textContent = 'Partager', 2500);
  });
  let W = innerWidth; addEventListener('resize', () => { if (finie(jour)) courbe(question(jour)); if (innerWidth !== W) { W = innerWidth; bouger(); } });
  setInterval(() => { if (Math.round((paris() - debut) / JOUR) > auj) location.reload(); else horloge(); }, 30000);
  dessiner(true);
}

/* ---------- calculateurs ---------- */
if ($('prime')) {
  const f = () => {
    const r = nombre($('pa-net').value), o = $('pa-res');
    if (!(r >= 0)) { o.innerHTML = 'Écris ton salaire net, par exemple 1 500.'; return; }
    if (r === 0) { o.innerHTML = 'Il faut un revenu d’activité pour avoir droit à la prime.'; return; }
    const b = r <= 738.09 ? 0 : Math.min(1, (r - 738.09) / 988.29) * 240.63, fl = $('pa-apl').checked ? 76.59 : 0, x = 638.28 + .5985 * r + b - r - fl;
    o.innerHTML = x < 15 ? '<b>0\u00a0€</b>À ce niveau de revenu, la prime n’est pas versée dans cette situation.' : `<b>${entier(x)}\u00a0€ par mois</b>Soit environ ${entier(x * 12)}\u00a0€ sur un an. C’est une estimation${fl ? ', avec le forfait logement au maximum' : ''}.`;
  };
  $('prime').addEventListener('input', f); f();
}
if ($('timbre')) {
  const f = () => {
    const v = nombre($('ti-v').value) / 6.55957, n = Math.floor(nombre($('ti-n').value)), o = $('ti-res'), t = new Date() < new Date('2027-01-01T00:00:00+01:00') ? 1.52 : 1.67;
    if (!(v > 0 && n > 0)) { o.innerHTML = 'Écris le prix du timbre et le nombre de timbres.'; return; }
    const k = Math.ceil(t / v - 1e-9), l = Math.floor(n / k);
    o.innerHTML = `<b>${eur(v * n)}</b>de timbres. Pour une lettre verte à ${eur(t)}, colle ${k > 1 ? `${k} de ces timbres` : 'un seul de ces timbres'}. ${l > 1 ? `Tu peux envoyer ${l} lettres.` : l ? 'Tu peux envoyer une lettre.' : `Il te manque ${eur(t - v * n)} pour une lettre.`}`;
  };
  $('timbre').addEventListener('input', f); f();
}
if ($('banque')) {
  const f = () => {
    const v = ['t', 'c', 'n', 'r', 'a'].map(k => nombre($('bq-' + k).value)), o = $('bq-res');
    if (!v.every(x => x >= 0)) { o.innerHTML = 'Remplis les cinq cases avec des chiffres (0 si rien).'; return; }
    const i = v[2] * 6.45 + v[3] * 20, x = v[0] + v[1] + i + v[4];
    o.innerHTML = `<b>${entier(x)}\u00a0€ par an</b>${i > 0 ? `dont ${entier(i)}\u00a0€ d’incidents.` : 'sans aucun incident.'}`;
  };
  $('banque').addEventListener('input', f); f();
}
if ($('eau')) {
  const f = () => {
    const l = nombre($('eau-n').value) * nombre($('eau-l').value) * 365, p = nombre($('eau-p').value), o = $('eau-res');
    if (!(l > 0 && p >= 0)) { o.innerHTML = 'Remplis les trois cases avec des chiffres.'; return; }
    const r = l * .00489, d = l * p - r;
    o.innerHTML = `<b>${entier(l * p)}\u00a0€ par an</b>en bouteille, contre ${r < 10 ? eur(r) : entier(r) + '\u00a0€'} au robinet. ${d > 0 ? `Tu gardes ${entier(d)}\u00a0€ en changeant.` : ''}`;
  };
  $('eau').addEventListener('input', f); f();
}
}
