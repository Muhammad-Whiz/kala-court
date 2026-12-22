# KALA COURT: DEPLOYMENT LOG

## Deployment 001: production launch

**Date:** 16 November 2026
**Target:** https://kalacourt.vercel.app

### Infrastructure

| Component | Value |
|---|---|
| Application | Vercel, Next.js 16, project `kalacourt` (prj_GzgnzxpnZtKxgxoFGoMrXiS2GWjY) |
| Database | Turso libSQL, `all-pinehills-data-muhammadwhiz.aws-ap-southeast-1.turso.io` |
| Repository | github.com/Muhammad-Whiz/kala-court (private) |

### Steps completed

1. Schema pushed to Turso: 113 DDL statements applied, 51 tables total including pre-existing tables that were left untouched.
2. Turso seeded: 5 subscription plans, 12 practice areas, 8 courts, 25 research entries. Zero user data.
3. Environment variables configured on Vercel for production, preview and development targets: USE_TURSO, TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, AUTH_SECRET, SESSION_COOKIE_NAME, DATABASE_URL, NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_APP_NAME. Secrets are encrypted at rest and never committed to the repository.
4. Production deployment completed and aliased to https://kalacourt.vercel.app.
5. Live verification: homepage 200 with brand content, login 200, find a lawyer 200, library 200, unauthenticated dashboard redirects correctly, auth me returns null user, research API serves seeded entries, registration round trip completed and the smoke test account was removed afterwards.

### Deployment configuration notes

- Build uses the standard Next.js output on Vercel. The standalone output flag only activates when SANDBOX_STANDALONE is set, which never happens on Vercel.
- postinstall runs prisma generate so serverless builds always have a fresh client.
- Fonts are self-hosted woff2 so builds do not depend on runtime font fetching.

### Operations pending

- Connect Git on Vercel for automatic deployments on push (manual CLI deploys are currently used).
- Add uptime monitoring and error tracking.
- Configure Turso backup schedule verification.
- Custom domain DNS when ready to move from kalacourt.vercel.app.
### Provisioning the first production administrator

The production database ships with zero accounts by design. Create the first administrator with:

```bash
USE_TURSO=true bun run scripts/create-admin.ts admin@yourdomain.com "StrongPassword2026" "Your Name"
```

Ordinary users register themselves through the website. Elevated roles are never self-assignable.

## Build cycle 002 deployment

**Date:** 17 November 2026
**Target:** https://kalacourt.vercel.app

### Steps completed

1. Cycle 002 code committed and pushed to github.com/Muhammad-Whiz/kala-court at commit 60de52d.
2. Production deployment executed with the Vercel CLI against project `kalacourt` (prj_GzgnzxpnZtKxgxoFGoMrXiS2GWjY). The local `.vercel` link had drifted to a different project (`my-project`); it was corrected to `kalacourt` before deploying. That stray project deployment (my-project-nu-nine-43.vercel.app) has no custom domain attached and lacks the Turso environment variables, so it serves nothing relevant and can be deleted.
3. No database changes were required: the Court and Notification models already existed in Turso from cycle 001. Production state verified read-only: 8 courts, Notification table empty and ready, zero user rows.
4. Live verification: `/courts` returns 200 with all eight courts and jurisdiction notes, `/api/courts` returns 8 items, the `?province=Punjab` filter returns 2 (Lahore High Court and its Rawalpindi Bench), the homepage header carries the Courts link and the EN/اردو toggle, and the self-hosted Noto Nastaliq Urdu font is served from the deployment.

### Operations pending

- Unchanged from cycle 001: connect Git for automatic deployments, uptime monitoring, error tracking, Turso backup schedule verification, custom domain.
