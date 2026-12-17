// Aides communes aux captures du manuel (préfixées à chaque prise de vue)
const ds = async (o, ms = 800) => { const b = document.createElement('button'); Object.assign(b.dataset, o); document.body.appendChild(b); b.click(); b.remove(); await w(ms); };
const nav = id => ds({ act: 'es-nav', id });
const pill = async t => { const p = $$('.es-pill').find(x => x.textContent.trim().startsWith(t)); if (!p) throw new Error('sous-page introuvable : ' + t + ' / ' + $$('.es-pill').map(x => x.textContent.trim()).join(', ')); p.click(); await w(800); };
const fermer = async () => { $('#esPalInput')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); $('#modal [data-act=close-modal]')?.click(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await w(400); };
const haut = async () => { window.scrollTo(0, 0); await w(200); };
const vers = async (e, dy = 0) => { e = typeof e === 'string' ? trouver(e) : e; if (!e) throw new Error('élément introuvable'); const y = e.getBoundingClientRect().top + scrollY - 16 - dy; window.scrollTo(0, Math.max(0, y)); await w(300); };
const X = (s, txt) => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length && (!txt || e.textContent.includes(txt))).sort((a, b) => a.textContent.length - b.textContent.length)[0];
