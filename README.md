# Hearth

Local CMS API. One NestJS service, one Postgres database, JWT auth, and typed content entries.

`docker compose up --build` is the local definition of working. The API runs migrations and seeds an admin when it starts.

## Run

```bash
docker compose up --build
```

- API index: http://localhost:3000/api
- Swagger UI: http://localhost:3000/api/docs
- OpenAPI: http://localhost:3000/api/openapi.json and [`openapi.json`](openapi.json) in this repo

The seeded admin exists only for this local Compose stack:

- email: `admin@hearth.local`
- password: `local-admin-pass`

Those values are set in `docker-compose.yml`. Change them before using the stack anywhere else. Copy `.env.example` to `.env` when you run the API on the host instead of in Compose.

## Roles

| Role | Access |
| --- | --- |
| `admin` | Users, roles, and all content, including delete |
| `content_manager` | Create and edit any entry, publish and unpublish |
| `user` | Read published entries only |

Register always creates a `user`. An admin changes roles with `PATCH /api/users/:id`. New entries are drafts. `POST /api/entries/:id/publish` and `POST /api/entries/:id/unpublish` are the only status changes.

## Sample type

Phase 1 ships one content type, `page`. Later features add types without adding roles. `GET /api/content-types` lists them.

## Publish a page

These examples use `jq`.

```bash
TOKEN=$(curl -s http://localhost:3000/api/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"admin@hearth.local","password":"local-admin-pass"}' \
  | jq -r .accessToken)

ENTRY=$(curl -s http://localhost:3000/api/entries \
  -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' \
  -d '{"type":"page","title":"Hello","slug":"hello","body":"Hi"}')

curl -s -X POST "http://localhost:3000/api/entries/$(jq -r .id <<<"$ENTRY")/publish" \
  -H "authorization: Bearer $TOKEN"

curl -s http://localhost:3000/api/public/entries
curl -s http://localhost:3000/api/public/entries/page/hello
```

The public routes do not take a token. Drafts are absent from `GET /api/public/entries`, and a draft slug returns 404.

## CI

Every push installs dependencies, runs the tests, and builds the API image.

## Tests

Start Postgres, then run the suite. Tests use the `hearth_test` database on that server and do not write to `hearth`.

```bash
docker compose up postgres -d
npm ci
npm test
```

## OpenAPI

Regenerate the committed spec after a contract change, with Postgres running and `.env` in place (or the same variables exported):

```bash
npm run openapi:generate
```
