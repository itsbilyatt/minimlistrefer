# minimalistrefer

A free peer-to-peer referral network. Job seekers find verified employees who are open to internal referrals and send them a short request. Free for candidates and employees, supported by native ads.

Built on AWS Amplify Gen 3: the React app is hosted on Amplify, and its backend (managed Postgres, sign-in and a Data API) is defined in the same folder. There is no separate server.

## Layout

```text
frontend/               React 19 app (Vite, TypeScript, React Router, Tailwind CSS v4)
  amplify.jsonc         Amplify app config: build settings, sign-in settings
  migrations/           Database schema, grants and row level security, applied in order
```

## Run locally

Needs Node.js 22.12 or later, the AWS CLI v2 and Docker Desktop running.

```powershell
cd frontend
npm ci
aws amplifygen3 local run
```

`local run` starts the local backend in Docker, applies `migrations/`, and starts the dev server on the port it prints. Confirmation emails go to the local mail catcher it prints. See [`frontend/README.md`](./frontend/README.md).

## Deploy

```powershell
cd frontend
aws amplifygen3 deploy                  # preview environment
aws amplifygen3 deploy -e production    # production
```

Each environment has its own database and users. `deploy` applies new migrations to the environment it deploys to.

## Status

Sign-up, sign-in, sign-out, password reset, the referrer directory, public profiles, the workspace, referral requests, notifications and settings all run on the Amplify backend. The directory shows 100 sample referrers, labeled "Sample profile"; every person and company in them is fictional (see [`frontend/README.md`](./frontend/README.md#sample-data)). Resume uploads (up to 2 MB, stored in Postgres) work. Request emails are not available yet.
