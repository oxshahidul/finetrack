# FineTrack — Oracle Cloud Always Free VM-এ Deploy Guide

**Target:**frontend + backend + MongoDB — সব একই VM-এ, কোনো sleep/cold-start ছাড়াই, ডাটা persistent volume-এ নিরাপদ।

---

## ১. Oracle Cloud account + VM তৈরি

1. https://www.oracle.com/cloud/free/ → Sign up (card verify লাগবে; always-free resources-এ টাকা কাটা হয় না)।
2. Console → **Create a VM Instance**:
   - Image: **Ubuntu 22.04 / 24.04**
   - Shape: **VM.Standard.A1.Flex** (Always Free ARM) → 4 OCPU / 24 GB RAM (capacity না পেলে অন্য region/chapter চেষ্টা করুন)
   - Networking: public IP自动 দেওয়া হবে — সেটা নোট করে রাখুন (`YOUR_VM_IP`)
3. VM-এ SSH:
   - Windows → PowerShell: `ssh ubuntu@YOUR_VM_IP` (private key `.ssh`-এ রাখতে হবে)
   - Oracle console → **VM → Workstation → SSH connection** থেকে সহজ কমান্ডও পাওয়া যায়
4. ** firewall (Oracle VCN Security List)** → Ingress Rules-এ এই port গুলো open করুন:
   - `22` (SSH), `80`, `5000` (API), `5173` (frontend)
   - Source: `0.0.0.0/0`

---

## ২. কোড VM-এ আনুন

VM-এ (SSH-এর ভেতরে):

```bash
sudo apt update && sudo apt install -y git curl
git clone https://github.com/cseshahidulbd-it/finetrack.git
cd finetrack
```

> **আগে Windows-এ সব কাজ commit+push করে নিতে হবে** — নিচের ধাপ ৬ দেখুন।

---

## ৩. Setup script চালান

```bash
bash scripts/setup-vm.sh
```

Script টি কাজ করবে:
- Docker install (না থাকলে)
- `.env` তৈরি (`.env.deploy.example` থেকে)
- **আপনাকে `.env` edit করতে বলবে** — এখানে দিতে হবে:
  - `JWT_SECRET=` → কিছু random string (`openssl rand -hex 32` দিয়ে বানানো যায়)
  - `CLIENT_URL=http://YOUR_VM_IP:5173`
- `docker compose up -d --build` → frontend + backend + mongo চলে যাবে

Verify:
```bash
curl http://localhost:5000/api/health
docker compose ps
```

Browser-এ যান: `http://YOUR_VM_IP:5173`

---

## ৪. বর্তমান ডাটা VM-এ migrate করুন (আপনার ৬৭ student + banner + photo)

### 4a. Windows host-এ MongoDB dump নিন

MongoDB Database Tools ইনস্টল থাকতে হবে (`mongodump`, `mongorestore`):
```powershell
winget install MongoDB.Database.Tools
```
তারপর:
```powershell
mongodump --uri="mongodb://127.0.0.1:27017/finetrack" --out=finetrack-dump
```

### 4b. VM-এ copy করুন

Windows PowerShell-এ:
```powershell
scp -r finetrack-dump ubuntu@YOUR_VM_IP:~/
scp -r D:\finetrack\backend\uploads\* ubuntu@YOUR_VM_IP:~/finetrack-uploads\
```

### 4c. VM-এ restore করুন

```bash
cd ~/finetrack
docker cp ~/finetrack-dump/finetrack finetrack-mongo:/tmp/finetrack-seed
docker exec finetrack-mongo mongorestore --uri="mongodb://127.0.0.1:27017/finetrack" --drop /tmp/finetrack-seed
docker exec finetrack-mongo rm -rf /tmp/finetrack-seed

# Uploaded files (banners, student photos)
docker run --rm \
  -v finetrack_backend_uploads:/uploads \
  -v "$HOME/finetrack-uploads:/src" \
  alpine sh -c "cp -a /src/. /uploads/"

docker compose restart backend
```

**Admin login:** `admin@finetrack.edu` / `Admin@123`
**Student login:** Student ID / `Bu@1234`

---

## ৫. Backup / Restore (নিয়মিত করুন)

```bash
# Backup (MongoDB + uploads → tar.gz, শেষ 10টা রাখে)
bash scripts/backup.sh

# Restore
bash scripts/restore.sh backups/finetrack-YYYYMMDD-HHMMSS.tar.gz
```

Cron দিয়ে每天 automatic backup (VM-এ):
```bash
crontab -e
# Add: 0 3 * * * cd /home/ubuntu/finetrack && bash scripts/backup.sh >> /home/ubuntu/finetrack/backups/backup.log 2>&1
```

---

## ৬. Windows-এ কোড commit + push (একবারই)

VM ক্লোন করার আগে সম্পূর্ণ কোড GitHub-এ পাঠাতে হবে:

```powershell
cd D:\finetrack
git add -A
git commit -m "Docker deployment ready: compose env, nginx upload limit, backup scripts"
git push origin main
```

> ⚠️ `.env` ফাইল **কখনো commit করবেন না** — `.gitignore`-এ আছে। শুধু `.env.deploy.example` commit হবে।

---

## ৭. সাধারণ কমান্ড

| কাজ | কমান্ড |
|---|---|
| Start | `docker compose up -d` |
| Stop | `docker compose down` |
| Restart | `docker compose restart` |
| Logs | `docker compose logs -f backend` |
| Status | `docker compose ps` |
| Rebuild frontend | `docker compose up -d --build frontend` |

---

## সমস্যা হলে

- **Frontend খুলছে না** → VCN ingress-এ `5173` open আছে কিনা দেখুন; `docker compose logs frontend`
- **Backend 500/Network error** → `docker compose logs backend`, `.env`-এ `MONGODB_URI`/`JWT_SECRET` ঠিক আছে কিনা
- **Student login invalid** → কোডে default password `Bu@1234`; dump-এ dates hashes আছে কিনা যাচাই করুন
- **Port already in use** → VM-এ কিছু চলছে: `sudo lsof -i :5000`
- **Out of capacity (ARM shape)** → অন্য region বেছে নিন অথবা AMD VM (`VM.Standard.E2.1.Micro` — 1 OCPU/1GB) ব্যবহার করুন (কম RAM, কিন্তু free)।
