# VPS ingestion node

This directory contains the scripts and systemd units for the Phase 2
architecture: a VPS fetches the CWA and MOENV data, then posts the raw data to
the Cloudflare Workers. The Workers still normalize, compute, and store data.

## Target host

- Lazco Cloud TPE `1c-2g-60g`
- Debian 13 minimal
- Node.js 22+
- Timezone `Asia/Taipei`
- Only SSH inbound is required; outbound HTTPS to the CWA, MOENV, and the Worker.

## 1. Prepare the host

```bash
sudo apt update
sudo apt install -y ca-certificates curl git ufw
# Install Node.js 22 with NodeSource or nvm. systemd needs an absolute node path.
node --version
```

```bash
sudo timedatectl set-timezone Asia/Taipei
sudo timedatectl set-ntp true
sudo ufw allow 22/tcp
sudo ufw enable
```

Do not open inbound HTTP/HTTPS ports. This host is not a public web server.

## 2. Clone the repository

Use a read-only deploy key for the private `weather-api` repository.

```bash
sudo install -d -o weather -g weather /opt/weather
sudo -u weather git clone git@github.com:weather0215-tw/weather-api.git /opt/weather
```

## 3. Create the environment file

```bash
sudo install -d -m 0750 /etc/weather
sudo install -m 0600 -o root -g weather /dev/null /etc/weather/weather.env
sudoedit /etc/weather/weather.env
```

Fill in:

```ini
WORKER_BASE_URL=https://damp-term-b600.weather0215.workers.dev
INGEST_TOKEN=
CWA_API_KEY=
MOENV_API_KEY=
HEALTHCHECK_URL=
```

The Worker secrets must contain the same `INGEST_TOKEN` value.

## 4. Install the units

```bash
cd /opt/weather
sudo ./vps/install.sh
```

If the environment file already exists, the script enables the timers.
Otherwise, enable them after creating the file.

```bash
sudo systemctl enable --now weather-realtime.timer weather-temperature.timer
```

## 5. Test

```bash
sudo systemctl start weather-realtime.service
sudo systemctl start weather-temperature.service
sudo journalctl -u weather-realtime -n 100 --no-pager
sudo journalctl -u weather-temperature -n 100 --no-pager
```

Check the Worker health endpoints:

```bash
curl -s https://damp-term-b600.weather0215.workers.dev/health
curl -s https://weather-temperature-worker.weather0215.workers.dev/health
```

`lastIngest.source` should become `vps` and `lastGeneratedAt` should advance.

## 6. Update

```bash
sudo -u weather git -C /opt/weather pull --ff-only
```

The next timer run uses the new code. No restart is needed for `oneshot`
services.

## 7. Switching the Workers from Cron to VPS

1. Verify the VPS with `dryRun=1`:

   ```bash
   curl -s -X POST \
     -H "Authorization: Bearer $INGEST_TOKEN" \
     "https://damp-term-b600.weather0215.workers.dev/internal/run?job=realtime&dryRun=1"
   ```

2. Set `INGEST_MODE=vps` in both Wrangler configs and deploy. The Cron handlers
   will skip their work.
3. Remove the Cron triggers by setting `"crons": []` and deploying again.
4. Keep `POST /internal/run` as the manual emergency fallback.

## Notes

- `flock` prevents overlapping runs.
- `RandomizedDelaySec` prevents all VPS instances from hitting CWA at the same
  second.
- `Persistent=true` catches up after a reboot. Stale data is rejected by the
  Worker with `409`.
- Rotate `INGEST_TOKEN` on both the Worker and the VPS at the same time.
- The VM is a single point of failure. Keep the Worker's manual `/internal/run`
  and a `/health` monitor.
