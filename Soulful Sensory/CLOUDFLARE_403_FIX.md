# Fixing 403 Errors with Cloudflare Tunnel

If you get **403 Forbidden** when accessing https://soulfulsensorylab.streblainnovations.com/admin:

## 1. Cloudflare WAF may be blocking the request

Cloudflare's Web Application Firewall (WAF) often blocks paths like `/admin` by default.

**Fix:** In [Cloudflare Dashboard](https://dash.cloudflare.com) → your domain → **Security** → **WAF** → **Custom rules**:

- Add a new rule: **Skip** or **Allow** when URI Path contains `admin`
- Or create a rule to disable specific WAF rules for your domain

Alternatively: **Security** → **Settings** → set Security Level to "Essentially Off" (for development only).

## 2. Ensure you're logged in as Admin

The admin page requires an ADMIN account. Use:

- **Email:** admin@soulfulsensory.com  
- **Password:** password123  

Log in at https://soulfulsensorylab.streblainnovations.com/login first, then go to /admin.

## 3. Verify tunnel and services are running

- Frontend: `cd frontend && npm run dev` (port 3010)
- Backend: `docker compose up -d backend postgres`
- Tunnel: `cloudflared tunnel run`
