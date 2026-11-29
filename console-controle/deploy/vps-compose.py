#!/usr/bin/env python3
"""Produit un docker-compose autonome (Caddy + site embarqué) pour le Docker Manager de Hostinger.
Usage : python3 deploy/vps-compose.py dist-hostinger > brainet-admin-compose-autonome.yml
Format volontairement simple (ASCII, sans « configs ») : le site est découpé en variables d'environnement
de moins de 100 Ko (limite Linux de 128 Ko par variable), puis reconstitué au démarrage du conteneur."""
import base64, io, sys, tarfile, textwrap, pathlib
dist = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist-hostinger')
buf = io.BytesIO()
with tarfile.open(fileobj=buf, mode='w:gz') as t:
    for p in sorted(dist.rglob('*')):
        if p.is_file() and p.name != '.htaccess':
            t.add(p, arcname=str(p.relative_to(dist)))
b64 = base64.b64encode(buf.getvalue()).decode()
size = 96000
parts = [b64[i:i + size] for i in range(0, len(b64), size)]
caddy = '\n'.join(l for l in (pathlib.Path(__file__).parent / 'Caddyfile').read_text().splitlines() if not l.lstrip().startswith('#'))
assert caddy.isascii() and '$' not in caddy
ind = lambda s, n: textwrap.indent(s, ' ' * n)
names = [f'SITE_{i}' for i in range(len(parts))]
join = ' '.join(f'"$${n}"' for n in names)
cmd = (f"printf '%s\\n' \"$$CADDYFILE\" > /etc/caddy/Caddyfile && rm -rf /srv/* && "
       f"printf '%s\\n' {join} | base64 -d | tar xz -C /srv && exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile")
out = ["services:", "  brainet-admin:", "    image: caddy:2-alpine", "    restart: unless-stopped",
       "    ports:", '      - "80:80"', '      - "443:443"', '      - "443:443/udp"',
       "    volumes:", "      - caddy_data:/data", "      - caddy_config:/config",
       "    entrypoint:", "      - /bin/sh", "      - -c", "      - |", ind(cmd, 8),
       "    environment:", "      CADDYFILE: |", ind(caddy, 8)]
for n, p in zip(names, parts):
    out += [f"      {n}: |", ind('\n'.join(textwrap.wrap(p, 100)), 8)]
out += ["volumes:", "  caddy_data:", "  caddy_config:"]
print('\n'.join(out))
