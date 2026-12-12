# QueueWise

QueueWise is a Smart Clinic Queue Management System. This repository contains a React client and an Express API, with MongoDB persistence through Mongoose.

## Prerequisites

- Node.js 20 or newer and npm
- A MongoDB instance, local or hosted

## Install

Install each project from its own folder. From the repository root, run these in separate terminals:

```sh
cd client
npm install
```

```sh
cd server
npm install
```

Configure the API environment:

```sh
cp server/.env.example server/.env
```

On Windows PowerShell, use `Copy-Item server/.env.example server/.env` instead. Set `MONGODB_URI` in `server/.env` to the connection string for your MongoDB instance.

Before starting the API, generate a random JWT signing secret and set `JWT_SECRET` in `server/.env`. For example, from the `server` folder run `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"` and copy the output into the local `.env` file. Keep this value private and out of version control. `JWT_EXPIRES_IN` defaults to the example value `15m`.

To initialize the first administrator, set `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` in the local `server/.env`, then run:

```sh
npm run init-admin
```

Run this from `server/`. The command creates an active admin if the normalized email is unused. It does not reset an existing admin password or promote a conflicting account. Remove the bootstrap password from the local environment after initialization. There is no public admin-registration endpoint.

## Run in development

In one terminal, start the API:

```sh
cd server
npm run dev
```

In another terminal, start the Vite development server:

```sh
cd client
npm run dev
```

Vite prints the client URL (normally `http://localhost:5173`). The API listens on `http://localhost:5000` by default.

## Verify the setup

- Open the Vite URL to verify the React client loads.
- With MongoDB available and the API running, request `http://localhost:5000/api/v1/health`. On PowerShell, run `Invoke-RestMethod http://localhost:5000/api/v1/health`; a healthy response includes `"status": "ok"` and `"database": "connected"`.
- Build the client from its folder with `npm run build`.

The API connects to MongoDB before it starts listening. If the connection fails or `MONGODB_URI` is missing, startup reports the error and exits instead of serving a misleading healthy response.

Staff authentication uses `POST /api/v1/auth/login` with an email and password. A successful response contains a short-lived bearer access token; send it as `Authorization: Bearer <token>` to `GET /api/v1/auth/me`. JWT secret configuration is required for API startup. The API reloads the staff record on each authenticated request, so inactive accounts cannot continue using an existing token.

Login requests are limited per client IP and normalized account. The initial limiter uses in-memory storage, so production deployments with multiple API instances should configure a shared rate-limit store.

## Project layout

```text
client/  React application built and served in development by Vite
server/  Express API, database configuration, and feature modules
```

The server's `src/modules/` directory is organized by feature. The `health` and `auth` modules demonstrate route/controller separation. Patient registration, queue operations, and clinic-specific workflows are not implemented yet.
