# VPS deployment

Requirements: a Linux VPS with Docker Engine and Docker Compose plugin. Use an Ubuntu LTS host with at least 2 CPU / 4 GB RAM for the browser process.

1. Clone this repository on the VPS.
2. Copy `server/.env.example` to `server/.env` and set a long random `ADMIN_API_TOKEN` plus permitted source selectors only after inspecting each website's actual DOM and terms.
3. Keep the host firewall closed except SSH and the web port. Put a TLS reverse proxy (Caddy/Traefik) in front before public exposure. Do not expose port 8787.
4. Run `docker compose up -d --build`.
5. Open `http://VPS-IP:8080` for initial private testing.
6. Check `/api/health` and `/api/sources`.

No bookmaker credentials belong in GitHub. Browser profile data is a secret and must be backed up only encrypted. Never expose browser debugging ports. If a source blocks automation or requires CAPTCHA/MFA, stop and use an authorized official feed or manual odds import.

This repo does not contain bookmaker-specific selectors or a verified event mapper because those must be grounded in the actual rendered page and the permitted access method. Until that mapping is implemented and tested, the system intentionally reports raw odds as unverified and shows zero arbitrage opportunities rather than inventing live data.