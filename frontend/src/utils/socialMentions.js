/**
 * Normalise un libellé (nom de communauté, org.) en identifiant @mention [a-z0-9_].
 */
export function sanitizeMentionHandle(raw) {
    const s = String(raw || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '')
        .slice(0, 48);
    return s || 'mention';
}

/**
 * Identifiant texte @mention aligné sur RichTextEditor.
 * @param {{ id?: string, first_name?: string, last_name?: string, firstName?: string, lastName?: string, name?: string }} user
 */
export function generateMentionUsername(user) {
    const fn = user.first_name || user.firstName;
    const ln = user.last_name || user.lastName;
    if (fn && ln) {
        return sanitizeMentionHandle(`${String(fn)}${String(ln)}`);
    }
    if (user.name) {
        return sanitizeMentionHandle(user.name);
    }
    return user.id != null ? `user${String(user.id).replace(/[^a-z0-9_]/gi, '')}` : 'user';
}

/**
 * Ajoute des @username en fin de brouillon, sans dupliquer une mention déjà présente.
 * @param {string} draft
 * @param {string[]} usernames
 */
export function appendMentionTokens(draft, usernames) {
    const existing = new Set(
        (String(draft).match(/@([a-zA-Z0-9_]+)/g) || []).map((m) => m.slice(1).toLowerCase())
    );
    const additions = usernames.filter((u) => u && !existing.has(String(u).toLowerCase()));
    if (additions.length === 0) return String(draft);
    const chunk = additions.map((u) => `@${u}`).join(' ');
    const t = String(draft).trimEnd();
    return t ? `${t} ${chunk}` : chunk;
}
