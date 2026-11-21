#!/usr/bin/env python3
"""Produit un docker-compose autonome (Caddy + site intégré) pour le VPS Hostinger.
Usage : python3 deploy/vps-compose.py dist-hostinger > /tmp/brainet-admin.compose.yml
Le site est embarqué (tar.gz en base64) : aucun accès au dépôt privé n'est nécessaire sur le VPS."""
import base64, io, sys, tarfile, textwrap, pathlib
dist = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist-hostinger')
buf = io.BytesIO()
with tarfile.open(fileobj=buf, mode='w:gz') as t:
    for p in sorted(dist.rglob('*')):
        if p.is_file() and p.name != '.htaccess':
            t.add(p, arcname=str(p.relative_to(dist)))
b64 = '\n'.join(textwrap.wrap(base64.b64encode(buf.getvalue()).decode(), 120))
caddy = (pathlib.Path(__file__).parent / 'Caddyfile').read_text()
ind = lambda s: textwrap.indent(s, '      ')
print(f"""services:
  caddy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
      - "443:443/udp"
    configs:
      - source: site
        target: /site.b64
      - source: caddyfile
        target: /etc/caddy/Caddyfile
    command: ["sh", "-c", "rm -rf /srv/* && base64 -d /site.b64 | tar xz -C /srv && exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile"]
    volumes:
      - caddy_data:/data
      - caddy_config:/config
configs:
  caddyfile:
    content: |
{ind(caddy)}
  site:
    content: |
{ind(b64)}
volumes:
  caddy_data:
  caddy_config:
""")
