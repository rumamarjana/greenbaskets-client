# GreenBasket Client

The client is the customer-facing GreenBasket web application, built with Next.js App
Router and TypeScript. It also provides role-specific customer, store manager, and admin
dashboards.

## Requirements

- Node.js 20.9 or later
- npm
- The GreenBasket server running locally or an accessible API server

## Local setup

```sh
npm ci
cp .env.example .env
npm run dev
```

In PowerShell, use `Copy-Item .env.example .env` for the copy step. The example points
to the local API at `http://localhost:5000`. Change it in `client/.env` when using a
different server origin.

Open `http://localhost:3000`.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SERVER_URL` | Yes | Public origin of the API and Better Auth server, e.g. `http://localhost:5000`. This is exposed in the browser; do not put credentials here. |

Copy `.env.example` to `.env` for local development. Set production client variables
when building the application, as `NEXT_PUBLIC_*` values are embedded into the client
bundle.

## Useful scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript without emitting files |
| `npm test` | Run client tests |
| `npm run format` | Format TypeScript and TSX files |

Run `npm run build` after configuring the API origin to verify a production build.
