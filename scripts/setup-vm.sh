#!/usr/bin/env bash
# ============================================================
# FineTrack - one-time setup on a fresh Ubuntu VM
# Usage (on VM): bash scripts/setup-vm.sh
# ============================================================
set -euo pipefail

echo "============================================"
echo " FineTrack VM setup"
echo "============================================"

if ! command -v docker >/dev/null 2>&1; then
  echo "[..] Installing Docker ..."
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
  echo "[OK] Docker installed. You may need to log out and back in for group changes."
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "[ERROR] docker compose plugin not found. Install: sudo apt-get install docker-compose-plugin"
  exit 1
fi

if [ ! -f docker-compose.yml ]; then
  echo "[ERROR] Run this script from the project root (where docker-compose.yml lives)."
  exit 1
fi

if [ ! -f .env ]; then
  echo "[..] Creating .env from example ..."
  cp .env.deploy.example .env
  echo "[!!] EDIT .env NOW: set JWT_SECRET and CLIENT_URL (your VM public IP)."
  echo "     Run: nano .env"
  read -r -p "Press Enter after editing .env ..." _
fi

echo "[..] Building and starting containers ..."
docker compose up -d --build

echo "[..] Waiting for backend health ..."
for i in $(seq 1 30); do
  if curl -fsS http://localhost:5000/api/health >/dev/null 2>&1; then
    echo "[OK] Backend healthy."
    break
  fi
  sleep 2
done

echo ""
echo "============================================"
echo " FineTrack is running."
echo " Frontend: http://$(curl -fsS ifconfig.me 2>/dev/null || echo '<VM-IP>'):5173"
echo " Backend : http://localhost:5000/api/health"
echo " Admin   : admin@finetrack.edu / Admin@123"
echo " Student : Student ID / Bu@1234"
echo ""
echo " Next: import your existing data (see DEPLOY.md), then run backup.sh"
echo "============================================"
