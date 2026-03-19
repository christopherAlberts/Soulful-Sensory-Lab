# Cloudflare Tunnel Setup for soulfulsensorylab.streblainnovations.com

## Current Status

- **Frontend:** http://192.168.0.251:3010 ✓
- **Backend:** http://192.168.0.251:3011 ✓
- **API proxy:** Vite proxies `/api` → http://192.168.0.251:3011 ✓

## Quick Test (temporary URL)

A quick tunnel is running. Test at: **https://crest-nails-periodic-term.trycloudflare.com**

This proves your app works through a tunnel. Use it to verify login and admin access.

## Custom Domain (soulfulsensorylab.streblainnovations.com)

For your custom domain, you need a **named tunnel** in Cloudflare:

### 1. Create tunnel in Cloudflare Zero Trust

1. Go to [Cloudflare Zero Trust](https://one.dash.cloudflare.com) → **Networks** → **Tunnels**
2. Click **Create a tunnel** → **Cloudflared**
3. Name it (e.g. `soulful-sensory`)
4. Copy the **Tunnel ID** and run the install command shown
5. Download the credentials JSON to `~/.cloudflared/<TUNNEL_ID>.json`

### 2. Create config file

```bash
mkdir -p ~/.cloudflared
```

Create `~/.cloudflared/config.yml`:

```yaml
tunnel: <YOUR_TUNNEL_ID>
credentials-file: /home/admin/.cloudflared/<YOUR_TUNNEL_ID>.json

ingress:
  - hostname: soulfulsensorylab.streblainnovations.com
    service: http://192.168.0.251:3010
  - service: http_status:404
```

Replace `<YOUR_TUNNEL_ID>` with your actual tunnel ID.

### 3. Add DNS route

In the tunnel setup, add a **Public Hostname**:
- **Subdomain:** soulfulsensorylab (or full domain)
- **Domain:** streblainnovations.com
- **Service:** HTTP, `192.168.0.251:3010`

### 4. Run the tunnel

```bash
cloudflared tunnel run
```

Or as a service so it starts on boot.

## Start order

1. `docker compose up -d backend postgres`
2. `cd frontend && npm run dev`
3. `cloudflared tunnel run` (or your named tunnel)
