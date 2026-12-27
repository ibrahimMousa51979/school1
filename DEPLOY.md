# نشر نظام المدرسة على سيرفر (VPS)

المشروع جزأين: `backend` (Node/Express + MongoDB) و`frontend` (React/Vite).
الطريقة الأبسط: الباك إند شغال بـpm2 على بورت 3100، والفرونت إند ملفات
ثابتة بعد البناء، وNginx قدّامهم كـreverse proxy مع HTTPS.

## المتطلبات على السيرفر

- Node.js 20 أو أحدث، وMongoDB (محلي أو Atlas).
- `npm install -g pm2` (اختياري لكن مفضّل).

## 1) الباك إند

```bash
cd backend
npm install --omit=dev
cp .env.example .env
# عدّل .env: JWT_SECRET طويل عشوائي (openssl rand -hex 32)،
# DB_URI، وFRONTEND_URL = رابط موقع الفرونت إند (من غير / في الآخر)
npm run seed:admin        # مرة واحدة لإنشاء أول مدير (من قيم ADMIN_* في .env)
pm2 start index.js --name school-api
pm2 save
```

من غير pm2: `NODE_ENV=production npm start`.

متغيرات البيئة المطلوبة: `PORT`، `DB_URI`، `JWT_SECRET`، `FRONTEND_URL`.
الاختيارية: `ATTENDANCE_DEVICE_TOKEN`، وقيم `ADMIN_*` لأول تشغيل،
و`RESEND_API_KEY`/`PASSWORD_RESET_FROM` أو قيم Twilio لاستعادة كلمة المرور،
وقيم `SAP_*` لو هتستخدم تكامل SAP. كلها موثقة في `backend/.env.example`.

## 2) الفرونت إند

```bash
cd frontend
npm install
cp .env.example .env
# حط VITE_API_URL = رابط الـAPI الحقيقي، مثال https://api.school.example.com
npm run build
```

الناتج في `frontend/dist`. ملحوظة مهمة: Vite بيحط `VITE_API_URL` جوه
الملفات وقت البناء، فلو غيّرت رابط الـAPI لازم تعيد `npm run build`.

## 3) Nginx (مثال مختصر)

```nginx
server {
    listen 80;
    server_name school.example.com;
    root /var/www/school/frontend/dist;
    location / { try_files $uri /index.html; }
}
server {
    listen 80;
    server_name api.school.example.com;
    location / {
        proxy_pass http://127.0.0.1:3100;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;   # للشات (Socket.IO)
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

بعدها فعّل HTTPS بـCertbot: `certbot --nginx`. الكاميرا (صورة الملف
الشخصي) بتشتغل بس على HTTPS أو localhost.

## ملحوظات

- ما ترفعش ملف `.env` على GitHub أبداً، وخلي `JWT_SECRET` سرّي وطويل.
- لو الفرونت والباك على نفس الدومين بمسارات مختلفة، اضبط
  `FRONTEND_URL` و`VITE_API_URL` على نفس الأساس.
- الدفع بالبطاقة مش مربوط ببوابة دفع لسه: الدفعات بتتسجل "قيد الانتظار"
  والحسابات بتأكدها يدوياً بعد مراجعة التحويل.
