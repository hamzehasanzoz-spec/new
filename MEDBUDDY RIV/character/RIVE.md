# البناء داخل Rive — دليل إعادة الشخصية كملف `.riv`

هذا الملف يوضّح كيف تُنقل نفس الطبقات والحالات من `character/` إلى **Rive editor**
لإنتاج ملف `.riv` حقيقي يعمل في تطبيقك.

---

## 1) استيراد الأصول

استورد من `character/assets/` بالترتيب، وضعها في **Image Draw Order** هذا:

```
Layer 0  torso.webp            (ز)  body + labcoat + stethoscope + AI badge
Layer 1  head.webp             (ز)  ← bone: neck
Layer 2  blush.webp            (ز)  ← bone: neck  (z-index 2)
Layer 3  <state>__brows.webp   (ز)  ← bone: neck  (z-index 3)
Layer 4  <state>__eyes.webp    (ز)  ← bone: neck  (z-index 3)
Layer 5  <state>__mouth.webp   (ز)  ← bone: neck  (z-index 3)
```

**كل الصور بنفس المقاس:** `495 × 700` → لا حاجة لأي محاذاة، الوضع الافتراضي هو `x:0 y:0`.

> استبدل `<state>` بـ: `happy`, `sad`, `angry`, `thinking`, … (32 مجموعة).

---

## 2) الهيكل العظمي (Bones)

```
Root (empty object)  — y = 0
 └── body   (y: 0)
 └── neck   bone  → x: 256.5   y: 310      ← نقطة دوران الرأس
      └── head (head.webp, blush, brows, eyes, mouth)
```

**نقاط مهمة:**

- الرأس مفصول عن الجسم بمنطقة تلاشٍ من `y = 310` إلى `y = 350`
  (يظهر `headCut` في `manifest.js`). الرأس يغطي الجسم في هذه النطاق،
  فلا يظهر خط عند الإمالة.
- نقطة دوران الرأس = مركز العنق = **(256.5, 310)**.
- سبب فصل الصور: `head.webp` يبدأ عند y=310 (مع تدرّج شفاف)،
  `torso.webp` مقطوع عند نفس الموضع.

---

## 3) الصوت البصري (Live Parameters)

كل هذه قيم عددية تُحقن في الـ State Machine:

| المدخل | النوع | الوظيفة في Rive |
|---|---|---|
| `gaze` | vec2 | تحريك طبقتي العينين داخل العينين + إمالة الرأس |
| `blink` | number 0→1 | إغلاق العيون (scaleY للطبقة على محور منتصف العين) |
| `mouth` | number 0→1 | فتح الفم أثناء الكلام |
| `breath` | number | تمدّد رأسي للجسم (breathing) |
| `tilt` | number (deg) | إمالة الرأس لكل حالة |

### مفاتيح الحركة الجاهزة (مأخوذة من `index.html`)

```js
/* التتابع الهرمي (Hierarchy) — نفس الذي يحقنه الكود في DOM */
neck.rotation   = tiltFor(state) + gazeX * 3.4
neck.x          = gazeX * 0.006 * canvasW
eyes layer x   = gazeX * 0.05 * eyesWidth      (±5% من عرض العين)
eyes layer y   = gazeY * 0.05 * eyesHeight
blink scaleY    = 1 - blink
mouth scaleY    = 0.35 + mouth * 0.65          (منتصف الفم)
body scaleY     = 1 + breath * 0.014
shadow scale    = 1 - breath * 0.05
```

`tiltFor(state)` من `manifest.json` → الحقل `tilt`.

---

## 4) رسم التحويلات (Transitions)

```
                     ┌────────────── idle
                     │                │
   pointer hover ────┤                ├─► blink (2.2s–6s random, 15% double)
                     │                │
   click ────────────┤                ├─► talk (mouth random open/close)
                     │                │
   auto ─────────────┘                └─► state change (crossfade 240ms)
```

في Rive:
- **Condition** واحدة لكل تبديل حالة، مثل `isHappy == true`.
- **Mixing**: اجعل الـ Animation فيها `blend` لمدة 240ms (أو استخدم `State`
  مع `Mix` value).
- الـ `talk` يمكن توليده كـ **One-Shot** يُشغّل عند `isTalking = true`.

---

## 5) توليد ملف `.riv` (خطوات)

1. افتح **Rive Editor** → `New File` → اختر `495 × 700` كـ Canvas Size.
2. أنشئ الـ Bones أعلاه (Body / Neck).
3. اسحب الصور، ورتّبها في **Draw Order**.
4. أنشئ `State Machine` → أضف المدخلات من الجدول.
5. اربط كل مدخل بـ **Constraint** (Translation / Scale / Rotation) على العنصر المناسب.
6. أنشئ أنيميشن `idle` (breath + float) وشغّله تلقائياً.
7. `File → Export → .riv`.

> ملاحظة: الأصول المُنتَجة هنا **جاهزة تماماً** للاستيراد — لا تحتاج أي تعديل.
> كل ما في الأمر: استيراد، ترتيب، وربط المدخلات.

---

## 6) التكامل مع React (من `rive guidline.html`)

```bash
npm i @rive-app/react-canvas
```

```jsx
import { useRive } from '@rive-app/react-canvas';

function MedBuddy() {
  const { rive, RiveComponent } = useRive({
    src: '/medbuddy.riv',
    stateMachines: 'MainStateMachine',
    autoplay: true,
    layout: new Rive.Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
  });

  const setGaze = (x, y) => rive?.setInput('gaze', { x, y });

  return <RiveComponent style={{ width: '100%', height: '100%' }} />;
}
```

أو عبر `<rive-player src="/medbuddy.riv" />` بدون أي كود.

---

## 7) التحقق من البناء

```bash
cd build
python rig_layers.py     # 32 حالة × 4 طبقات
python build_head.py     # head + torso + manifest
python make_qc.py        # character/qc.html (32 خانة)
python make_assets.py    # نسخ + WebP إلى character/assets
```

ثم افتح `character/index.html` للمعاينة الحية، و`character/qc.html` لفحص الطبقات.
