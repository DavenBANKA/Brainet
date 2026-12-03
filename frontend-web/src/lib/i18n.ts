/**
 * Langue de l'interface (français par défaut, anglais disponible partout).
 * L'anglais est appliqué à l'affichage : textes, placeholders, libellés d'accessibilité et titres,
 * à partir d'un dictionnaire et de règles pour les textes à valeurs (compteurs, durées…).
 * Les contenus des membres (publications, commentaires, messages, champs de saisie) ne sont jamais traduits.
 */
import EN from './i18n-en.json'
import { prefStorage } from './consent'

export type Lang = 'fr' | 'en'
const KEY = 'brainet_lang'
const DICT = EN as Record<string, string>

/** Langue choisie dans Paramètres > Langue ; sinon celle du navigateur (français s'il est en français, anglais sinon). */
export function getLang(): Lang {
  const choisie = prefStorage.get(KEY)
  if (choisie === 'en' || choisie === 'fr') return choisie
  const langues = navigator.languages?.length ? navigator.languages : [navigator.language || 'fr']
  return langues[0]?.toLowerCase().startsWith('fr') ? 'fr' : 'en'
}

export function setLang(lang: Lang) {
  prefStorage.set(KEY, lang)
  document.documentElement.lang = lang
  window.location.reload()
}

const plural = (n: string, one: string, many: string) => (n === '1' ? one : many)
const RULES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Il y a (\d+) min$/i, (m) => `${m[1]} min ago`],
  [/^il y a (\d+) (min|h|j|s)$/i, (m) => `${m[1]}${m[2] === 'j' ? 'd' : m[2]} ago`],
  [/^il y a (\d+) (minute|minutes|heure|heures|jour|jours|semaine|semaines|mois|an|ans|seconde|secondes)$/i, (m) => {
    const u: Record<string, string> = { minute: 'minute', minutes: 'minutes', heure: 'hour', heures: 'hours', jour: 'day', jours: 'days', semaine: 'week', semaines: 'weeks', mois: m[1] === '1' ? 'month' : 'months', an: 'year', ans: 'years', seconde: 'second', secondes: 'seconds' }
    return `${m[1]} ${u[m[2].toLowerCase()]} ago`
  }],
  [/^hier$/i, () => 'yesterday'],
  [/^(Modifié|Publié) (.+)$/, (m) => `${m[1] === 'Modifié' ? 'Edited' : 'Posted'} ${tr(m[2])}`],
  [/^(\d+) membres?$/, (m) => `${m[1]} ${plural(m[1], 'member', 'members')}`],
  [/^(\d+) mentions? J’aime( · dont vous)?$/, (m) => `${m[1]} ${plural(m[1], 'like', 'likes')}${m[2] ? ' · including you' : ''}`],
  [/^(\d+) publications?$/, (m) => `${m[1]} ${plural(m[1], 'post', 'posts')}`],
  [/^(\d+) abonnés?$/, (m) => `${m[1]} ${plural(m[1], 'follower', 'followers')}`],
  [/^(\d+) parties?$/i, (m) => `${m[1]} ${plural(m[1], 'part', 'parts')}`],
  [/^(\d+) PARTIES$/, (m) => `${m[1]} PARTS`],
  [/^(\d+) médias?$/, (m) => `${m[1]} media`],
  [/^(\d+) invitations?$/, (m) => `${m[1]} ${plural(m[1], 'invitation', 'invitations')}`],
  [/^Commentaires · (\d+)$/, (m) => `Comments · ${m[1]}`],
  [/^Demandes \((\d+)\)$/, (m) => `Requests (${m[1]})`],
  [/^Tout marquer lu \((\d+)\)$/, (m) => `Mark all as read (${m[1]})`],
  [/^Vous suivez (.+)$/, (m) => `You’re following ${m[1]}`],
  [/^Vous ne suivez plus (.+)$/, (m) => `You unfollowed ${m[1]}`],
  [/^Ne plus suivre (.+)$/, (m) => `Unfollow ${m[1]}`],
  [/^Suivre (@.+)$/, (m) => `Follow ${m[1]}`],
  [/^Suivre (.+)$/, (m) => `Follow ${m[1]}`],
  [/^Profil de (.+)$/, (m) => `${m[1]}’s profile`],
  [/^Moment de (.+)$/, (m) => `${m[1]}’s Moment`],
  [/^Publication de (.+)$/, (m) => `Post by ${m[1]}`],
  [/^Commentaire de (.+)$/, (m) => `Comment by ${m[1]}`],
  [/^(.+) a été ajouté$/, (m) => `${m[1]} was added`],
  [/^(.+) a rejoint$/, (m) => `${m[1]} joined`],
  [/^(.+) est débloqué$/, (m) => `${m[1]} is unblocked`],
  [/^(.+) est de nouveau bloqué$/, (m) => `${m[1]} is blocked again`],
  [/^Langue : (.+)$/, (m) => `Language: ${m[1]}`],
  [/^Modifié (.+)$/, (m) => `Edited ${tr(m[1])}`],
  [/^Aucun compte bloqué ne correspond à « (.+) »\.$/, (m) => `No blocked account matches “${m[1]}”.`],
  [/^Lire le Combiné (.*)$/, (m) => `Read the Combo ${m[1]}`],
  [/^(.+) : (Tout le monde|Abonnés|Comptes suivis|Mutuels|Personne)$/, (m) => `${tr(m[1])}: ${tr(m[2])}`],
  [/^Ouvrir la photo : (.*)$/, (m) => `Open photo: ${m[1]}`],
  [/^Couverture du Combiné « (.*) »$/, (m) => `Cover of the Combo “${m[1]}”`],
  [/^(.+) sur Yann$/, (m) => `${m[1]} on Yann`],
  [/^Partie (\d+) sur (\d+)$/, (m) => `Part ${m[1]} of ${m[2]}`],
  [/^(\d+) min de lecture$/, (m) => `${m[1]} min read`],
]

const cache = new Map<string, string>()
export function tr(text: string): string {
  const key = text.trim()
  if (!key || !/[A-Za-zÀ-ÿ]/.test(key)) return text
  const hit = cache.get(key)
  let out = hit
  if (out === undefined) {
    out = DICT[key]
    if (out === undefined) for (const [re, f] of RULES) { const m = key.match(re); if (m) { out = f(m); break } }
    if (out === undefined && key.includes(' · ')) {
      const parts = key.split(' · ')
      const done = parts.map((p) => DICT[p.trim()] ?? p)
      if (done.some((p, i) => p !== parts[i])) out = done.join(' · ')
    }
    if (out === undefined && /[.!?…]$/.test(key)) { const base = DICT[key.slice(0, -1)]; if (base) out = base + key.slice(-1) }
    cache.set(key, out ?? key)
    out = out ?? key
  }
  if (out === key) return text
  const lead = text.match(/^\s*/)?.[0] || ''
  const trail = text.match(/\s*$/)?.[0] || ''
  return lead + out + trail
}

/** Zones de contenu des membres : jamais traduites. */
const SKIP = 'textarea, input, [contenteditable], script, style, code, pre, [data-no-i18n], .bn-post__text, .bn-post__caption, .bn-post__excerpt, .bn-post__quote, .bn-lc__text, .bn-lc__name, .bn-wa-bubble__text, .bn-mcap__text, .bn-quoted__text, .bn-quote__main, .bn-mv__textonly, .bn-post-combined__title, .bn-rail__body, .bn-rail__account-name, .bn-ig__bio, .bn-ig__name, .bn-draft__text strong, .bn-wa-row__name, .bn-wa-row__preview'
const ATTRS = ['placeholder', 'aria-label', 'title']

function translateNode(node: Node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const el = node.parentElement
    if (!el || el.closest(SKIP)) return
    const v = node.nodeValue || ''
    const t = tr(v)
    if (t !== v) node.nodeValue = t
    return
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return
  const el = node as Element
  if (el.matches(SKIP) && !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return
  for (const a of ATTRS) {
    const v = el.getAttribute(a)
    if (v) { const t = tr(v); if (t !== v) el.setAttribute(a, t) }
  }
  if (el.closest(SKIP)) return
  for (const child of Array.from(el.childNodes)) translateNode(child)
}

export function startI18n() {
  const lang = getLang()
  document.documentElement.lang = lang
  if (lang !== 'en') return
  const run = () => {
    translateNode(document.body)
    if (!document.title.startsWith('Yann')) document.title = tr(document.title)
  }
  run()
  new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') translateNode(r.target)
      else if (r.type === 'attributes' && r.target instanceof Element) {
        const v = r.target.getAttribute(r.attributeName || '')
        if (v) { const t = tr(v); if (t !== v) r.target.setAttribute(r.attributeName!, t) }
      } else r.addedNodes.forEach(translateNode)
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS })
}

/** Locale des dates et durées. */
export const locale = () => (getLang() === 'en' ? 'en' : 'fr')
