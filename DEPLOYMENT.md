# Production hardening and release checklist

This release retains React/Vite, native PHP and MySQL, and does not require a schema migration or re-import. The SQL dumps now contain **unusable** initial passwords and are for empty databases only.

## Test before merging

Use Node.js 22.12 or newer (Vite 8 requires Node 20.19+ or 22.12+). Run `cd frontend && npm ci && npm test && npm run build`. The GitHub Actions workflow also provisions MySQL 8.4 and PHP 8.2, lints every PHP file, seeds a new `bibliouniv_test` database, assigns random test passwords, exercises student/admin workflows via HTTP, then runs Chromium, Firefox, WebKit and emulated mobile browser tests. Never point those tests at production. The browser suite uses a loopback API proxy equivalent to the production routing; production TLS and Vercel proxy behaviour must still be verified on a real deployment.

## Release sequence

1. Back up the production database and uploaded images using the hosting provider's existing capabilities. Do not import either SQL dump on an existing installation.
2. Push the feature branch and run the CI workflow; review all results before merging. Ensure branch deployments are not automatically promoted to production.
3. In Vercel, use Node.js 22.x (22.12+), or 24.x, and verify the project root is `frontend`. The production client calls relative `/api` routes; `frontend/vercel.json` proxies them to the existing HTTPS EthioDeploy backend. `VITE_API_BASE` remains a local-development setting. If the backend changes hostname, update that rewrite destination. No passwords or database credentials belong in any Vite environment variable.
4. In EthioDeploy, use `backend` as root and rebuild its Dockerfile (including mbstring, upload restrictions and Apache security configuration). Retain existing MySQL credentials in environment variables (`DATABASE_URL` or `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`). Do not overwrite the production database.
5. Only the known production frontend origin is allowed by default. If a preview or custom domain genuinely needs API access, set `CORS_ORIGINS` to an explicit comma-separated list of trusted HTTPS origins. Never wildcard an entire shared hosting domain. Verify HTTPS is forwarded correctly to PHP.
6. Coordinate deployments: deploy the frontend proxy first, then the compatible backend promptly. Users should sign in again; old sessions are intentionally invalidated by missing credential-version metadata. Roll both services back together if necessary.
7. Verify `https://bibliouniv.vercel.app/api/health.php`, catalogue search, book detail, and actual cookie attributes through the proxy. Check student and admin sign-in, reload, logout, and role restrictions on real Chrome, Firefox, Safari, and mobile devices. Use authorized test accounts for production smoke tests; do not borrow or alter real student records just for testing.

## Rotate exposed passwords

Previously published credentials may remain in Git history, cached copies, or screenshots. Removing them from the current revision does not revoke them. Rotate **every previously exposed admin and demo account** using a unique strong password through a trusted provider shell, not GitHub or Vercel client variables. Do not share passwords in chat or commit them. In a trusted Bash shell on the PHP host, after confirming the intended database:

```bash
read -rsp 'New unique password: ' BIBLIO_NEW_PASSWORD; echo
export BIBLIO_NEW_PASSWORD
BIBLIO_ROTATE_CONFIRM=1 php tools/rotate-password.php 'account-email@example.edu'
unset BIBLIO_NEW_PASSWORD
```

The script updates only that account's password hash; repeat separately for each account. Existing sessions for a changed password are invalidated on the next authenticated request. Inspect and secure any unexpected admin accounts, rotate any compromised database credentials via the provider, and consider coordinated Git history cleanup only after rotation (history rewriting is deliberately not performed by this release).

## Covers and operational limits

The catalogue prefers existing uploaded images, then requests edition covers using validated ISBNs from the Open Library Covers API. It lazy-loads these images and falls back to the original cloth-style artwork for missing or invalid results. The Open Library API is attributed in the footer. ISBN checksum validation does not guarantee that a catalogue entry's ISBN matches its title; manually validate catalogue metadata and rights for individual covers. The integration links to the documented cover endpoint rather than copying images. Set `VITE_OPEN_LIBRARY_COVERS=false` at build time to disable external covers; use publisher-approved uploaded artwork for titles with rights concerns.

PHP uses host-only HttpOnly cookies, SameSite=Lax, Secure on HTTPS, 30 minutes idle and 12 hours absolute expiry. Session and upload files require persistence if the hosting platform restarts containers. The file-based login throttle is bounded and only coordinated within one backend instance (hash-bucket collisions can occasionally share a limit); a shared distributed rate limiter and session store are needed if horizontally scaling. Verify EthioDeploy persistent storage before accepting uploads in production. This is a targeted hardening pass, not a formal penetration test.
