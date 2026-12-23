# ميدي (Meddy) — الترخيص وخطة Rive

## ما في داخل مجلد `release/`

| الملف | الوظيفة |
| --- | --- |
| `meddy-character.riv` | ملف Rive النهائي (الشخصية + الـ State Machine + الـ View Model) |
| `demo/` | ديمو تجربة كامل (`index.html` + `meddy.riv` + `vendor/rive.js` + `vendor/rive.wasm`) — شغّله بسيرفر محلي: `python -m http.server 8765 --bind 127.0.0.1` جوّا `release/demo/` |
| `README.md` | دليل المشروع: الـ View Model، السيناريوهات، لوحة الأعراض، إعادة البناء |
| `LICENSE-PLAN.md` | هذا الملف: الترخيص وحالة خطة Rive |
| `character-bible.md` | دستور الشخصية: الألوان، المزاجات، أشكال الفم |

## الترخيص

- **الشخصية وملفات المشروع** (`scene.rml` · `data.rml` · `meddy-character.riv` · `demo/index.html`): ملكك، وتقدر تستعملها وتوزّعها وتعدّلها داخل تطبيقك بدون قيود من المشروع.
- **Rive runtime** المضمّن بالديمو (`demo/vendor/rive.js` و`rive.wasm`): من Rive، ورخصته MIT (حسب ما بيوزّعها Rive مع الـ runtime).
- **Rive CLI**: أداة بناء فقط، ما بتنزل مع التطبيق.

## خطة Rive وحالة النشر (آخر تحديث: ٢٣ كانون الأول ٢٠٢٦)

- الحساب: `zeee` · الـ Workspaces: `zee` (id `1725886`، مجاني، حصته 50/50 خلصت لـ 1 كانون الثاني 2027 UTC) و`meddy` (id `1771943`، مجاني، منشأ ٢٣ كانون الأول 2026، وهو الحالي — كل Workspace إله 50 نشر/رفع بالشهر، وباقي فيه 48/50).
- **شاشة Rive السودا (Boot splash)**: أي `.riv` منشور على الخطة المجانية بيجي فيه watermark، يعني شاشة Rive سودا ~ثانيتين أول ما يتحمّل بالويب. `rive.yaml` فيه `alwaysWatermark: true` (بيجبر الشاشة تطلع دايمًا) وما في خيار بالـ CLI لإطفائها.
- **إزالتها**: ترقية الـ Workspace يلي بيتحسب عليه النشر على https://rive.app/pricing من حساب المستخدم، وبعدها إعادة البناء (`bash tools/build.sh` ثم `bash tools/release.sh`). ما في ملف ترخيص ينرفع ولا خطوة تانية.
- **الحصة الشهرية**: ٥٠ عملية `--publish` / `rive push` بالشهر على الخطة المجانية لكل Workspace.
  - Workspace `zee`: `Monthly CLI allowance used up in zee: 50 of 50 publishes and pushes. Resets Jan 1, 2027 (UTC)`.
  - Workspace `meddy`: جديد (٢٣ كانون الأول ٢٠٢٦)، استعملنا منه نشرتين لبناء `.riv` الجديد، وباقي 48 نشر/رفع لحد 1 كانون الثاني 2027 (UTC).
- **النشر للويب** (`rive . --publish=web`) ما استعملناه: بيعمل صفحة عامة على الحساب وبيستهلك وحدة من الحصة.
- **ملاحظة عن Rive MCP**: ما استعملناه لأنه متوفر بس ببرنامج Rive Desktop (ويندوز/ماك) ولازم يكون مفتوح (سيرفر محلي على `127.0.0.1:9791`)، وبرنامج Rive Desktop مش منزّل على الجهاز.

## حالة الإصدار الحالي

- `scene.rml` / `data.rml` فيهن ١٨ مزاج (١٤ القديمة + `verySleepy` · `hungry` · `agree` · `disagree`)، والفحص `rive . --verify` و`python tools/check.py` ناجحين (١٠٠/١٠٠ لقطة، ٠ أخطاء).
- **`.riv` محدّث ومبني من نفس الـ RML**: `meddy-character.riv` = ٧٢٬٨٧٢ بايت (md5 `90c19b68be341d7b8768e5b34104cce6`)، تاريخ ٢٣ كانون الأول ٢٠٢٦، 0 errors 0 warnings. نفس النسخة موجودة بـ `build/` و`demo/meddy.riv` و`release/`.
- **الفحص بمتصفح حقيقي (Playwright + Chrome)**: الديمو اتحمّل (`متصل ✓`) والمزاجات الـ ٤ الجداد اشتغلوا من الأزرار: `verySleepy` → `verySleepy / smallO` · `hungry` → `hungry / w` · `agree` → `agree / smileOpen` · `disagree` → `disagree / flat`، وأعراض «تعب / نعسان» و«جوع / عطشان» و«بخير / موافق» و«لأ / رافض» اشتغلوا من الأزرار ومن `Meddy.symptom('...')`، وصفر أخطاء صفحة.
- لإعادة البناء لاحقًا (بعد ترقية الخطة مثلًا): `bash tools/build.sh` ثم `bash tools/release.sh` — والحصة بتنحسب على الـ Workspace الحالي (`meddy`).
