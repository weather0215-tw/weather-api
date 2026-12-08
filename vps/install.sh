#!/usr/bin/env bash
set -euo pipefail

if [[ ${EUID} -ne 0 ]]; then
  echo "Run this script as root." >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required. Install Node 22 first." >&2
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if (( NODE_MAJOR < 22 )); then
  echo "Node.js 22 or newer is required (found $(node --version))." >&2
  exit 1
fi

if ! id weather >/dev/null 2>&1; then
  useradd --system --home /opt/weather --shell /usr/sbin/nologin weather
fi

install -d -o weather -g weather /opt/weather
install -d -m 0750 /etc/weather

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
install -m 0644 "${SCRIPT_DIR}/systemd/"*.service /etc/systemd/system/
install -m 0644 "${SCRIPT_DIR}/systemd/"*.timer /etc/systemd/system/

systemctl daemon-reload

if [[ -f /opt/weather/vps/fetch-realtime.mjs && -f /etc/weather/weather.env ]]; then
  systemctl enable --now weather-realtime.timer weather-temperature.timer
  echo "Timers enabled."
else
  echo "Units installed but timers are not enabled yet."
  echo "Next:"
  echo "  1. Clone this repository to /opt/weather (weather user must be able to read it)."
  echo "  2. Create /etc/weather/weather.env with mode 0600."
  echo "  3. Run: systemctl enable --now weather-realtime.timer weather-temperature.timer"
fi
