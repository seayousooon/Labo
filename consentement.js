/* Panneau local de Bac à sable. Aucun service facultatif installé actuellement. */
(() => {
  'use strict';
  const VERSION = '2026-12-14';
  const PROOF_URL = 'https://labo-contact-public.allonsalaplage.workers.dev/api/consentement';
  const KEY = 'labo.consentement';
  const informationPage = /\/cookies(?:\.html)?\/?$/.test(location.pathname);
  const usages = Object.freeze((window.LaboConsentUsages || []).filter(u =>
    u && /^[a-z][a-z0-9-]*$/.test(u.id) && typeof u.label === 'string'
  ).map(u => Object.freeze({ id: u.id, label: u.label, description: String(u.description || '') })));
  let current = null, dialog, choices, notice, returnFocus;
  const services = new Map();
  const pendingProofs = new Map();
  let retryProof;
  const denied = () => Object.fromEntries(usages.map(u => [u.id, false]));
  function deadline(date) {
    const result = new Date(date);
    const day = result.getUTCDate();
    result.setUTCDate(1);
    result.setUTCMonth(result.getUTCMonth() + 6);
    const last = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
    result.setUTCDate(Math.min(day, last));
    return result;
  }
  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY));
      const date = new Date(value?.date), expires = new Date(value?.expires);
      if (!value || value.version !== VERSION || !Number.isFinite(+date) || !Number.isFinite(+expires)
        || +date > Date.now() || +expires <= Date.now() || +expires !== +deadline(date)
        || !value.choices || usages.some(u => typeof value.choices[u.id] !== 'boolean')
        || Object.keys(value.choices).some(id => !usages.some(u => u.id === id))) return null;
      return { version: VERSION, date: date.toISOString(), expires: expires.toISOString(),
        choices: Object.fromEntries(usages.map(u => [u.id, value.choices[u.id]])) };
    } catch { return null; }
  }
  function permits(id) { return Boolean(current && +new Date(current.expires) > Date.now() && current.choices[id] === true); }
  function apply() {
    for (const [id, service] of services) {
      const enabled = permits(id);
      if (enabled === service.active) continue;
      try { (enabled ? service.start : service.stop)(); service.active = enabled; }
      catch { if (notice) notice.textContent = 'Un service n’a pas pu appliquer votre choix. Rechargez la page.'; }
    }
    document.dispatchEvent(new CustomEvent('labo:consentement', { detail: { choices: { ...(current?.choices || denied()) } } }));
  }
  function close() {
    if (dialog.open) dialog.close();
    if (returnFocus?.isConnected) returnFocus.focus();
  }
  async function sendProof(payload) {
    pendingProofs.set(payload.id, payload);
    try {
      const response = await fetch(PROOF_URL, {
        method: 'POST', credentials: 'omit', keepalive: true, signal: AbortSignal.timeout(8000),
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Preuve non enregistrée');
      const saved = await response.json();
      if (saved.id !== payload.id) throw new Error('Réponse invalide');
      pendingProofs.delete(payload.id);
      if (!pendingProofs.size) notice.textContent += ' Preuve serveur enregistrée.';
    } catch {
      notice.textContent = 'Vos choix restent appliqués localement, mais une preuve n’a pas pu être enregistrée sur le serveur. Vous pouvez réessayer.';
    }
    retryProof.hidden = pendingProofs.size === 0;
  }
  function save(values) {
    const date = new Date();
    current = { version: VERSION, date: date.toISOString(), expires: deadline(date).toISOString(),
      choices: Object.fromEntries(usages.map(u => [u.id, values[u.id] === true])) };
    let persisted = true;
    try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { persisted = false; }
    apply(); close();
    notice.textContent = persisted ? 'Vos choix sont enregistrés pour six mois maximum.'
      : 'Choix appliqués pour cette page. Le stockage est indisponible : ils seront redemandés au prochain chargement.';
    void sendProof({ id: crypto.randomUUID(), version: VERSION, choix: { ...current.choices } });
  }
  function element(tag, text, attrs = {}) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  }
  function open(personalize = false) {
    if (!dialog.open) returnFocus = document.activeElement;
    choices.hidden = !personalize;
    dialog.querySelector('[data-consent-first]').hidden = personalize;
    for (const input of choices.querySelectorAll('input')) input.checked = current?.choices[input.value] === true;
    if (!dialog.open) dialog.show();
    (personalize ? choices.querySelector('input, button') : dialog.querySelector('button')).focus();
  }
  function register(id, start, stop) {
    if (!usages.some(u => u.id === id) || typeof start !== 'function' || typeof stop !== 'function') throw new TypeError('Usage et fonctions de démarrage/arrêt requis.');
    if (services.has(id)) throw new TypeError('Un service est déjà enregistré pour cet usage.');
    services.set(id, { start, stop, active: false }); apply();
  }
  function init() {
    current = read();
    notice = element('p', '', { role: 'status', 'aria-live': 'polite', class: 'consent-notice' });
    document.body.append(notice);
    retryProof = element('button', 'Réessayer l’envoi des preuves', { type:'button', class:'consent-proof-retry' });
    retryProof.hidden = true;
    retryProof.addEventListener('click', () => { for (const payload of pendingProofs.values()) void sendProof(payload); });
    document.body.append(retryProof);
    dialog = element('dialog', '', { class: 'consent-panel', 'aria-labelledby': 'consent-title', 'aria-describedby': 'consent-description', 'aria-modal': 'false' });
    dialog.append(element('h2', 'Paramétrer vos choix', { id: 'consent-title' }));
    dialog.append(element('p', usages.length ? 'Les services facultatifs restent désactivés sans votre accord.'
      : 'Ce site n’utilise actuellement ni statistiques, ni vidéos intégrées, ni service facultatif à activer.', { id: 'consent-description' }));
    dialog.append(element('a', 'Lire la liste des cookies et services', { href: './cookies.html', 'data-consent-information': '' }));
    const first = element('div', '', { 'data-consent-first': '', class: 'consent-actions' });
    for (const [label, action] of [
      ['Tout refuser', () => save(denied())], ['Personnaliser', () => open(true)],
      ['Tout accepter', () => save(Object.fromEntries(usages.map(u => [u.id, true])))]] ) {
      const button = element('button', label, { type: 'button' }); button.addEventListener('click', action); first.append(button);
    }
    dialog.append(first);
    choices = element('form'); choices.hidden = true;
    if (!usages.length) choices.append(element('p', 'Aucun usage facultatif : les trois choix n’activent aucun service tiers. Les fonctions de sécurité sont expliquées sur la page Cookies.'));
    for (const usage of usages) {
      const label = element('label', '', { class: 'consent-usage' });
      const input = element('input', '', { type: 'checkbox', role: 'switch', value: usage.id, id: 'consent-' + usage.id });
      label.append(input, document.createTextNode(usage.label)); choices.append(label);
      if (usage.description) choices.append(element('p', usage.description));
    }
    const actions = element('div', '', { class: 'consent-actions' });
    actions.append(element('button', 'Enregistrer mes choix', { type: 'submit' }));
    const back = element('button', 'Retour', { type: 'button' }); back.addEventListener('click', () => open()); actions.append(back);
    choices.append(actions); choices.addEventListener('submit', event => { event.preventDefault();
      save(Object.fromEntries([...choices.querySelectorAll('input')].map(i => [i.value, i.checked]))); });
    dialog.append(choices); document.body.append(dialog);
    dialog.addEventListener('cancel', event => { event.preventDefault(); save(denied()); });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && dialog.open) { event.preventDefault(); save(denied()); }
    });
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const nodes = [...dialog.querySelectorAll('a[href], button:not([disabled]), input:not([disabled])')]
        .filter(node => node.getClientRects().length > 0);
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    document.addEventListener('click', event => {
      if (informationPage && event.target.closest('[data-consent-information]')) {
        event.preventDefault(); close();
        const heading = document.querySelector('main h1');
        if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus(); }
        return;
      }
      if (event.target.closest('[data-consent-open]')) { event.preventDefault(); open(); }
    });
    window.LaboConsentement = Object.freeze({ open, permits, register, version: VERSION });
    // Les futurs médias doivent avoir data-consent-src, jamais src, avant accord.
    const media = [...document.querySelectorAll('iframe[data-consent-src][data-consent-usage]')];
    for (const usage of usages) {
      const frames = media.filter(frame => frame.dataset.consentUsage === usage.id);
      if (!frames.length) continue;
      const placeholders = frames.map(frame => {
        frame.hidden = true;
        const button = element('button', 'Afficher la vidéo', { type: 'button', class: 'consent-media' });
        button.addEventListener('click', () => open(true)); frame.before(button); return button;
      });
      register(usage.id, () => frames.forEach((frame, i) => {
        const url = new URL(frame.dataset.consentSrc, document.baseURI);
        if (url.protocol !== 'https:' || !['www.youtube-nocookie.com', 'www.youtube.com'].includes(url.hostname) || !url.pathname.startsWith('/embed/')) return;
        frame.src = url.href; frame.hidden = false; placeholders[i].hidden = true;
      }), () => frames.forEach((frame, i) => { frame.removeAttribute('src'); frame.hidden = true; placeholders[i].hidden = false; }));
    }
    window.addEventListener('storage', event => { if (event.key === KEY || event.key === null) { current = read(); apply(); if (!current) open(); } });
    function revalidate() { if (current && +new Date(current.expires) <= Date.now()) { current = null; apply(); open(); } }
    document.addEventListener('visibilitychange', revalidate);
    setInterval(revalidate, 60000);
    apply();
    // La page d’information reste lisible sans obligation de choisir.
    if (!current && !informationPage) open();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
