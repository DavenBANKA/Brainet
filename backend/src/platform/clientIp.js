/**
 * Adresse IP réelle du visiteur.
 *
 * Derrière Cloudflare, toutes les requêtes arrivent depuis les adresses de
 * Cloudflare : sans correction, les limites de tentatives s'appliqueraient à
 * tout le monde à la fois. Cloudflare pose `CF-Connecting-IP`, que le client ne
 * peut pas falsifier tant que le pare-feu du serveur n'accepte que Cloudflare.
 * Désactivable avec TRUST_CLOUDFLARE_IP=false.
 */
import net from 'node:net';

export function cloudflareClientIp(req, _res, next) {
  if (process.env.TRUST_CLOUDFLARE_IP !== 'false') {
    const cf = String(req.headers['cf-connecting-ip'] || '').trim();
    if (cf && net.isIP(cf)) {
      Object.defineProperty(req, 'ip', { value: cf, configurable: true, enumerable: true });
    }
  }
  next();
}
