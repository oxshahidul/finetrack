# FineTrack — 100% Free, No Credit Card (Vercel + Render + MongoDB Atlas + Cloudinary)

এই পথে **কোনো card লাগবে না**। frontend → Vercel, backend → Render, database → MongoDB Atlas, images → Cloudinary।

> ⚠️ Render free plan-এ সার্ভার ১৫ মিনিট inactive-এর পর sleep করে — পরের request-এ ~৩০ সেকেন্ড লাগে। নিচে解决的 উপায়ও আছে।

---

## ১. MongoDB Atlas (database) — card ছাড়াই

1. https://www.mongodb.com/atlas → Sign up (Google account দিয়েও করা যায়) → **M0 Free** cluster বেছে নিন (512 MB)।
2. **Database Access** → Add New Database User → username/password (নোট করে রাখুন)।
3. **Network Access** → Add IP Address → `0.0.0.0/0` (Allow access from anywhere)।
4. **Connect** → Drivers → connection URI কপি করুন:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/finetrack?retryWrites=true&w=majority
   ```
   (中将 `USER`/`PASSWORD` বদলে দিন)

---

## ২. Cloudinary (images) — card ছাড়াই

1. https://cloudinary.com/users/register_free → free signup।
2. Dashboard-এ পাবেন: **Cloud Name**, **API Key**, **API Secret**।
3. Render-এ এই env var দিতে হবে (এক line-এ):
   ```
   CLOUDINARY_URL=cloudinary://API_KEY:API_SECRET@CLOUD_NAME
   ```

---

## ৩. GitHub (কোড)

কোড আগেই push করা আছে ✅ → https://github.com/oxshahidul/finetrack

---

## ৪. Render-এ Backend deploy

1. https://render.com → **Sign up with GitHub** (card চাইবে না)।
2. **New + → Blueprint** → repo `oxshahidul/finetrack` select → `render.yaml` auto-detect হবে।
   - অথবা **New Web Service** manually:
     - Root Directory: `backend`
     - Build Command: `npm install`
     - Start Command: `npm start`
     - Plan: **Free**
3. Environment variables (Blueprint-এ `sync: false` ones manual-এ দিতে হবে):

   | Key | Value |
   |---|---|
   | `MONGODB_URI` | ধাপ ১-এর Atlas URI |
   | `JWT_SECRET` | `openssl rand -hex 32` বা যেকোনো long random string |
   | `CLIENT_URL` | `https://<your-app>.vercel.app` (ধাপ ৫-এর পর update করুন) |
   | `CLOUDINARY_URL` | `cloudinary://API_KEY:API_SECRET@CLOUD_NAME` |

4. Deploy হলে backend URL পাবেন: `https://finetrack-backend.onrender.com`
5. Verify: `https://finetrack-backend.onrender.com/api/health` → `{"success":true,...}`

---

## ৫. Vercel-এ Frontend deploy

1. https://vercel.com → **Sign up with GitHub** (card ছাড়াই)।
2. **Add New → Project** → `oxshahidul/finetrack` import → Root Directory: `frontend` (vercel.json auto-detect) → Deploy।
3. **Settings → Environment Variables**:
   ```
   VITE_API_URL = https://finetrack-backend.onrender.com/api
   ```
4. **Redeploy** (env বদলানোর পর নতুন build লাগবে)।
5. Site live: `https://<your-app>.vercel.app`
6. 📌 এখন Render-এ `CLIENT_URL` update করুন → Vercel URL দিয়ে আবার deploy করুন (CORS + cookie-র জন্য ক্রিটিকাল)।

---

## ৬. ডাটা migrate (আপনার ৬৭ student + banner + photos)

### 6a. Local MongoDB → Atlas
Windows PowerShell-এ:
```powershell
winget install MongoDB.Database.Tools
mongodump --uri="mongodb://127.0.0.1:27017/finetrack" --out=finetrack-dump
```
Atlas-এ cluster → **Connect → mongorestore** বা Atlas UI দিয়ে import।  
অথবা local mongosh দিয়ে:
```powershell
mongorestore --uri="mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/finetrack" --drop finetrack-dump/finetrack
```

### 6b. Banner image → Cloudinary
Cloudinary env set থাকা অবস্থায় Render **Shell**-এ (বা local-এ `CLOUDINARY_URL` দিয়ে):
```bash
npm run seed:banner
```
এটা `image/bu-university.jpeg` কে Cloudinary-তে upload করে DB-তে প্রথম slide হিসেবে set করবে।

### 6c. Student photos / penalty attachments
পুরনো local `/uploads/...` path-গুলো Cloudinary URL-এ বদলাতে হবে — Admin panel থেকে ছবি আবার upload করলেই হবে (Settings/Students)।

**Login test:** Admin `admin@finetrack.edu` / `Admin@123` · Student: Student ID / `Bu@1234`

---

## ৭. Sleep-এর সমস্যা এড়ানো (optional)

Render free sleep-এর কারণে প্রথম request ধীর হয়। সমাধান:
- **UptimeRobot** (free) → ৫ মিনিটে একবার `/api/health` ping → server awake থাকবে
- অথবা Render-এ $7/mo starter plan (card লাগবে) — sleep নেই

---

## ⚠️ সীমাবদ্ধতা
- Render free: 750 hours/month, sleep, cold start
- Atlas M0: 512 MB (আপনার ডাটার জন্য যথেষ্ট)
- Cloudinary free: 25 GB storage/bandwidth
- সবই **free**, কিন্তু ৩টি আলাদা service manage করতে হবে

---

## সাধারণ সমস্যা
| সমস্যা | সমাধান |
|---|---|
| Frontend-এ Network Error | `VITE_API_URL` ঠিক আছে কিনা + Render awake কিনা |
| CORS error | Render-এ `CLIENT_URL` = exact Vercel URL |
| Login cookie কাজ করছে না | `CLIENT_URL` https:// দিয়ে শুরু হতে হবে |
| Banner ছবি দেখাচ্ছে না | `npm run seed:banner` (Cloudinary URL) |
| Student login invalid | default password `Bu@1234` |
