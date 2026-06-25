# AWA

Plateforme web pour commerces, vitrine, catalogue et contact client.

## Base posée

- `apps/web` : frontend `Next.js`
- `apps/api` : backend `NestJS`
- `infra/docker-compose.yml` : dev local avec `PostgreSQL` + `Redis`
- `infra/docker-compose.prod.yml` : socle prod
- `.env.example` / `.env.prod.example` : variables centralisées
- médias : `local` en dev, `Cloudflare R2` en prod
- sécurité : `JWT`, rôles, `CORS`, secrets hors code

## Démarrage

- copier `.env.example` vers `.env`
- lancer `docker compose -f infra/docker-compose.yml up --build`

## Arborescence

- `apps/web/app` : page et layout de départ
- `apps/api/src` : bootstrap et healthcheck
- `apps/*/src/config` : accès env typé
