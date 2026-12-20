# Cloudflare Tunnel DNS Investigation Report

**Date:** 2026-12-18  
**System:** Windows 11, PowerShell  
**cloudflared:** 2026.12.1 (built 2026-12-16T11:17 UTC)  
**Symptom:** `kennedy-achieving-carpet-freebsd.trycloudflare.com` returns `DNS_PROBE_FINISHED_NXDOMAIN` via 1.1.1.1 and 8.8.8.8

---

## Summary Answer

**The root cause is by design, not a bug.** Quick Tunnel hostnames are ephemeral: Cloudflare only registers the DNS record while the `cloudflared` process is actively running and the tunnel connection is live. The moment the process exits—or the connection drops—Cloudflare removes the DNS entry with zero TTL grace period. The hostname `kennedy-achieving-carpet-freebsd.trycloudflare.com` returned NXDOMAIN because the `cloudflared` process that created it was no longer running when the DNS lookup was made.

There are two additional compounding factors specific to late 2026:

1. **Quick Tunnel provisioning rate-limiting:** The `api.trycloudflare.com` provisioning endpoint has been returning intermittent HTTP 429 errors to multiple users since approximately December 10–12, 2026. When provisioning fails with 429, cloudflared may print a success-looking message but no DNS record is ever registered. Source: [Cloudflare Community #989587](https://community.cloudflare.com/t/quick-tunnel-provisioning-repeatedly-fails-with-http-429/989587); [Automattic/Jetpack CI reports](https://community.cloudflare.com/t/elevated-level-of-429s-when-provisioning-tunnels-despite-consistent-runs/986407).

2. **Post-December-3 QUIC regression:** A Cloudflare network incident on December 3, 2026 left QUIC (UDP 7844) sessions stuck on older `cloudflared` builds. Using `--protocol http2` (which you already do) is the documented workaround. The current version 2026.12.1 (built December 16) is likely already patched. Source: [Community #987079](https://community.cloudflare.com/t/tunnel-quic-connections-silently-died-after-dec-3-incident-fix-inside/987079).

**The fix is to stop using Quick Tunnels for n8n integration and create a named (persistent) Cloudflare Tunnel.** Named tunnels give a stable DNS record backed by your own domain and survive process restarts.

---

## Evidence

### 1. Live DNS State (observed on this machine)

```
> Resolve-DnsName kennedy-achieving-carpet-freebsd.trycloudflare.com
# Result: no output / NXDOMAIN — hostname does not exist in DNS

> Resolve-DnsName trycloudflare.com
# Result: resolves to 104.16.230.132, 104.16.231.132 — base domain is healthy

> Test-NetConnection -ComputerName region1.v2.argotunnel.com -Port 7844
# TcpTestSucceeded: True — Cloudflare edge is reachable on TCP 7844

> Resolve-DnsName _v2-origintunneld._tcp.argotunnel.com -Type SRV
# Result: returns SRV records — cloudflared's edge discovery DNS works
```

**Interpretation:** The base domain is healthy, edge connectivity is healthy, and SRV records resolve. The specific tunnel subdomain simply does not exist. This is consistent with the process having stopped.

### 2. Quick Tunnel DNS Lifecycle (Cloudflare Docs)

From [developers.cloudflare.com/tunnel/get-started/quick-tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/):

> "The URL stops working when you stop the `cf` or `cloudflared` process."  
> "Quick Tunnels have no uptime guarantee."  
> "The hostname changes each time you create a Quick Tunnel."  
> "For stable hostnames and production traffic, create a Cloudflare Tunnel."

The docs explicitly classify Quick Tunnels as testing-only tools. Cloudflare does not guarantee DNS persistence, and [multiple community reports](https://community.cloudflare.com/t/can-cloudflare-restore-an-expired-quick-tunnel-hostname-or-redirect-it-to-pages/965612) confirm that expired hostnames cannot be recovered.

### 3. Quick Tunnel Limitations Relevant to n8n

From the official docs and community reports:

| Limitation | Impact for n8n |
|---|---|
| No uptime guarantee | n8n Cloud loses connectivity if your machine reboots |
| Hostname changes on every restart | Must update n8n HTTP Request node URL after every restart |
| 200 in-flight request cap; excess returns HTTP 429 | n8n parallel branch executions could hit this |
| No SSE support | Not relevant for REST API calls |
| Provisioning endpoint itself rate-limited (Dec 2026) | Tunnel may silently fail to register DNS |
| Cannot restore an expired hostname | Any n8n workflow URL hardcoded to the old hostname breaks permanently |

### 4. Network Diagnostic: Local Machine Is Not the Problem

```powershell
# TCP port 7844 to Cloudflare edge: SUCCESS
Test-NetConnection -ComputerName region1.v2.argotunnel.com -Port 7844
# TcpTestSucceeded : True

# SRV records for cloudflared edge discovery: RESOLVES
Resolve-DnsName _v2-origintunneld._tcp.argotunnel.com -Type SRV
# Returns: 2 SRV records

# Default DNS on active interface (WiFi 2): 192.168.29.1 (router)
# Ethernet interface DNS: 8.8.8.8, 8.8.4.4
```

There is no local firewall or DNS block. The router DNS (192.168.29.1) could theoretically strip SRV records, but SRV resolution succeeds, so it is not the issue here.

---

## Conclusions

| Question | Answer |
|---|---|
| Root cause of NXDOMAIN | Quick Tunnel process was stopped; DNS record was removed immediately |
| Cloudflare service issue? | Possibly compounded by Dec 2026 429 rate-limiting on provisioning, but fundamental cause is ephemeral DNS |
| DNS propagation delay? | No. Quick Tunnels have no propagation delay in either direction; the record is live only while the process runs |
| cloudflared version issue? | Version 2026.12.1 is current as of this date; `--protocol http2` flag already applied |
| Local network/firewall issue? | No. TCP 7844 and SRV DNS both succeed |
| Are Quick Tunnels reliable in 2025–2026? | No, by design. They are explicitly testing tools with no SLA, and the provisioning endpoint experienced additional reliability issues in December 2026 |

---

## Recommendations

### Option A — Named Cloudflare Tunnel (Recommended)

Requires a domain managed by Cloudflare (free Cloudflare account + any domain on Cloudflare DNS). Gives a stable `https://api.yourdomain.com` URL that survives restarts.

#### Prerequisites

- A domain added to Cloudflare (free plan works). Example: `yourdomain.com`
- Cloudflare account at dash.cloudflare.com

#### Step 1: Authenticate cloudflared

```powershell
# Opens browser to log in to your Cloudflare account
& "C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel login
```

This generates `C:\Users\SAMSUNG\.cloudflared\cert.pem`.

#### Step 2: Create the named tunnel

```powershell
& "C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel create meena-ledger-api
```

Output includes a Tunnel UUID (e.g., `abc123...`). Note it.

#### Step 3: Create the configuration file

Create `C:\Users\SAMSUNG\.cloudflared\config.yml`:

```yaml
tunnel: <TUNNEL-UUID>
credentials-file: C:\Users\SAMSUNG\.cloudflared\<TUNNEL-UUID>.json

ingress:
  - hostname: api.yourdomain.com
    service: http://localhost:8000
  - service: http_status:404
```

Replace `<TUNNEL-UUID>` with the actual UUID from Step 2, and `api.yourdomain.com` with your subdomain.

#### Step 4: Create the DNS CNAME record

```powershell
& "C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel route dns meena-ledger-api api.yourdomain.com
```

This creates a CNAME record `api.yourdomain.com → <UUID>.cfargotunnel.com` in Cloudflare DNS. The record persists even when the tunnel is offline.

#### Step 5: Validate ingress rules

```powershell
& "C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel ingress validate
```

#### Step 6: Run the tunnel (manual, for testing)

```powershell
& "C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel run meena-ledger-api
```

#### Step 7: Install as a Windows service (for auto-start)

The Windows service approach requires the `config.yml` to be in the system profile. Run these commands as **Administrator**:

```powershell
# 1. Create system-profile config directory
mkdir "C:\Windows\System32\config\systemprofile\.cloudflared" -ErrorAction SilentlyContinue

# 2. Copy credentials and cert to system profile
Copy-Item "$env:USERPROFILE\.cloudflared\cert.pem" `
  "C:\Windows\System32\config\systemprofile\.cloudflared\cert.pem"

Copy-Item "$env:USERPROFILE\.cloudflared\<TUNNEL-UUID>.json" `
  "C:\Windows\System32\config\systemprofile\.cloudflared\<TUNNEL-UUID>.json"

# 3. Write the config to system profile
# Edit config.yml to use system-profile path for credentials-file, then copy:
# credentials-file: C:\Windows\System32\config\systemprofile\.cloudflared\<TUNNEL-UUID>.json
Copy-Item "$env:USERPROFILE\.cloudflared\config.yml" `
  "C:\Windows\System32\config\systemprofile\.cloudflared\config.yml"

# 4. Install the service
& "C:\Program Files (x86)\cloudflared\cloudflared.exe" service install

# 5. Start the service
Start-Service cloudflared

# 6. Verify service started
Get-Service cloudflared | Select-Object Name, Status, StartType
```

After this, the tunnel starts automatically on Windows boot and restarts on failure. The DNS record stays active as long as the service is running.

Source: [developers.cloudflare.com/tunnel/features/locally-managed-tunnels/as-a-service/windows](https://developers.cloudflare.com/tunnel/features/locally-managed-tunnels/as-a-service/windows/)

#### Security notes

- Cloudflare Tunnel uses mTLS outbound connections only; no inbound ports are opened.
- The URL `https://api.yourdomain.com` accepts both unauthenticated `GET /health` and authenticated `POST /invoices/` with `X-API-Key` header — the tunnel forwards all headers transparently; authentication is handled entirely by the FastAPI backend.
- Do not add Cloudflare Access rules unless you want additional authentication on top of your existing `X-API-Key` layer.

---

### Option B — ngrok Free Tier (No Domain Required)

If you do not have a domain, ngrok's free tier gives one **static dev domain** (e.g., `abc123.ngrok-free.app`) that is stable across restarts — unlike Quick Tunnels.

#### Install via Windows Package Manager

```powershell
winget install ngrok.ngrok
# or via Chocolatey:
choco install ngrok
# or via Scoop:
scoop install ngrok
```

#### Authenticate and claim your static domain

```powershell
# Authenticate (requires free account at ngrok.com)
ngrok config add-authtoken <YOUR_NGROK_TOKEN>

# Start tunnel on your static dev domain
# (find your domain in the ngrok dashboard under Domains)
ngrok http 8000 --domain <your-static-domain>.ngrok-free.app
```

#### n8n compatibility note — interstitial warning page

ngrok free tier shows a browser interstitial on the first visit. For API calls (n8n HTTP Request node), this page never appears because ngrok bypasses it for non-browser `User-Agent` headers and for requests that include the header `ngrok-skip-browser-warning: true`. Add this header to your n8n HTTP Request node's Headers section.

```
ngrok-skip-browser-warning: true
```

This header has no effect on your FastAPI backend — it is consumed by ngrok's edge, not forwarded.

#### ngrok free tier limits (2025–2026)

| Limit | Value |
|---|---|
| Data transfer | 1 GB / month |
| HTTP requests | 20,000 / month |
| Concurrent endpoints | 3 |
| Static dev domains | 1 |
| Tunnel time limit | None |
| Uptime guarantee | None (SLA on paid plans only) |

Source: [ngrok.com/docs/pricing-limits/free-plan-limits](https://ngrok.com/docs/pricing-limits/free-plan-limits)

For a development workflow with n8n testing, 20,000 requests/month is typically sufficient. For production use, upgrade to a paid plan.

---

### Option C — Tailscale Funnel

Tailscale Funnel exposes a local port at a stable `https://<machine-name>.<tailnet>.ts.net` URL. The URL is tied to your machine name, not a process, so it is fully stable across restarts.

```powershell
# Install Tailscale (free personal account)
winget install tailscale.tailscale

# Start Tailscale and log in, then:
tailscale funnel 8000
```

**Limitation:** Funnel only exposes ports 443, 8443, and 10000. Port 8000 is not directly exposed; Tailscale Funnel proxies it to port 443 on the public URL. The URL is of the form `https://samsung-laptop.<tailnet>.ts.net`. This works with n8n but requires that your machine stay online — Funnel is not a persistent edge service.

**Advantage:** No third-party data transfer limits. The connection is peer-to-peer through Tailscale's encrypted network.

---

### Option D — localhost.run / bore.pub / Pinggy (SSH-based, zero install)

These services tunnel via SSH and require no install beyond a standard SSH client (already present on Windows 11).

```powershell
# localhost.run — free, 60-min sessions (paid for persistent domains)
ssh -R 80:localhost:8000 nokey@localhost.run

# bore.pub — open source, free, random port
# Requires bore CLI: winget install bore  (or cargo install bore-cli)
bore local 8000 --to bore.pub
```

These are suitable for quick one-off tests but not for persistent n8n integration. `localhost.run` free sessions expire after 60 minutes.

---

### Recommended solution for this project

**Use a named Cloudflare Tunnel (Option A)** if you have or can register any domain with Cloudflare. The tunnel is free, the DNS record is stable, there are no request limits, and the Windows service installs in under five minutes.

**Use ngrok free tier (Option B)** if you need something working in the next five minutes without a domain. Use the static dev domain and add `ngrok-skip-browser-warning: true` to your n8n HTTP Request headers.

---

## DNS and HTTP Verification Commands

Run these **while the tunnel process is active** to confirm connectivity before configuring n8n.

### Verify DNS resolves

```powershell
# Replace <tunnel-hostname> with your actual hostname
Resolve-DnsName <tunnel-hostname> -Server 1.1.1.1

# Should return an A or CNAME record. NXDOMAIN = tunnel process is not running.
```

### Verify HTTP health endpoint

```powershell
# Using Invoke-WebRequest
Invoke-WebRequest -Uri "https://<tunnel-hostname>/health" -UseBasicParsing |
  Select-Object StatusCode, Content

# Expected: StatusCode 200, Content: {"status":"healthy","application":"Meena Ledger"}
```

### Verify authenticated POST endpoint

```powershell
# Replace <YOUR_API_KEY> — do not log or commit this value
$headers = @{
    "X-API-Key"    = "<YOUR_API_KEY>"
    "Content-Type" = "application/json"
}
Invoke-WebRequest -Uri "https://<tunnel-hostname>/invoices/" `
    -Method POST `
    -Headers $headers `
    -Body '{"customer_id": 1, "amount": 100}' `
    -UseBasicParsing |
  Select-Object StatusCode, Content
```

### Full connectivity check sequence (run before trusting the URL in n8n)

```powershell
function Test-TunnelReady {
    param([string]$Host)

    Write-Host "1. DNS check..."
    $dns = Resolve-DnsName $Host -ErrorAction SilentlyContinue
    if (-not $dns) { Write-Warning "DNS NXDOMAIN — tunnel process not running"; return }
    Write-Host "   DNS OK: $($dns[0].IPAddress ?? $dns[0].NameHost)"

    Write-Host "2. HTTPS health check..."
    try {
        $r = Invoke-WebRequest -Uri "https://$Host/health" -UseBasicParsing -TimeoutSec 10
        Write-Host "   HTTP $($r.StatusCode): $($r.Content)"
    } catch {
        Write-Warning "   HTTP failed: $_"
    }
}

Test-TunnelReady -Host "api.yourdomain.com"
# or for ngrok:
Test-TunnelReady -Host "abc123.ngrok-free.app"
```

---

## Configuring n8n HTTP Request Node

Once DNS resolves and the health endpoint returns 200:

1. In your n8n workflow, open the **HTTP Request** node.
2. Set **Method** to `GET` and **URL** to `https://<tunnel-hostname>/health` to verify connectivity.
3. For authenticated requests:
   - Set **Authentication** to **Generic Credential Type → Header Auth**
   - **Name:** `X-API-Key`
   - **Value:** your API key (stored as an n8n credential, never hard-coded)
4. If using ngrok free tier, add a custom header:
   - **Name:** `ngrok-skip-browser-warning`
   - **Value:** `true`
5. Test the node with **Execute Node** before activating the workflow.

---

*Sources: [Cloudflare Quick Tunnels docs](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/), [Cloudflare Tunnel troubleshooting](https://developers.cloudflare.com/tunnel/troubleshooting/), [Create a locally-managed tunnel](https://developers.cloudflare.com/tunnel/features/locally-managed-tunnels/create-local-tunnel/), [Run as a service on Windows](https://developers.cloudflare.com/tunnel/features/locally-managed-tunnels/as-a-service/windows/), [ngrok free plan limits](https://ngrok.com/docs/pricing-limits/free-plan-limits), [Tailscale Funnel docs](https://tailscale.com/docs/features/tailscale-funnel), [Cloudflare Community — Quick Tunnel provisioning 429 (Dec 2026)](https://community.cloudflare.com/t/quick-tunnel-provisioning-repeatedly-fails-with-http-429/989587)*
