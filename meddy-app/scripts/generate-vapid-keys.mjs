#!/usr/bin/env node
// generate-vapid-keys.mjs — يولّد زوج مفاتيح VAPID لـ Web Push دون أي حزم خارجية.
//
// الاستخدام:
//   npm run vapid
//
// ثم انسخ المفتاح العام إلى VITE_VAPID_PUBLIC_KEY (متغير عام وقت البناء)
// والخاص إلى VAPID_PRIVATE_KEY في أسرار الخادم فقط (Cloudflare Pages → Variables and Secrets).
import { generateKeyPairSync } from 'node:crypto';

const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });

// SPKI DER لـ P-256 = 26 بايت ترويسة + 65 بايت نقطة غير مضغوطة.
const spki = publicKey.export({ type: 'spki', format: 'der' });
const publicRaw = spki.subarray(spki.length - 65);

// PKCS8 DER لـ P-256 = مفتاح خاص بطول 32 بايت في نهاية البنية.
const pkcs8 = privateKey.export({ type: 'pkcs8', format: 'der' });
const privateRaw = pkcs8.subarray(pkcs8.length - 32);

const b64url = (buf) => Buffer.from(buf).toString('base64')
  .replace(/\+/g, '-')
  .replace(/\//g, '_')
  .replace(/=+$/, '');

console.log('# أضف هذين المتغيرين إلى .env.local (ولا ترفعهما إلى Git):\n');
console.log(`VITE_VAPID_PUBLIC_KEY=${b64url(publicRaw)}`);
console.log(`VAPID_PRIVATE_KEY=${b64url(privateRaw)}`);
console.log('\n# المفتاح العام وحده يُرسَل إلى المتصفح. الخاص يبقى على الخادم.');
