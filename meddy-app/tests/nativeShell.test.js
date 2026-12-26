import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead, walkSources } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('إعداد Capacitor: appId وأصول ويب مضمّنة بلا server.url', () => {
  const cfg = read('capacitor.config.ts');
  assert.match(cfg, /appId: 'com\.meddybuddy\.app'/);
  assert.match(cfg, /webDir: 'dist'/);
  assert.match(cfg, /appName: 'MEDDY BUDDY'/);
  assert.equal(cfg.includes('server.url'), false, 'لا تحميل من خادم بعيد');
  assert.match(cfg, /SplashScreen:/);
  assert.match(cfg, /backgroundColor: '#EAF3FF'/);
  assert.match(cfg, /LocalNotifications:/);
  assert.match(cfg, /smallIcon: 'ic_stat_meddy'/);
  assert.match(cfg, /SystemBars:/);
  assert.match(cfg, /initialViewportFitValueHint: 'cover'/);
});

test('حزم Capacitor لا تُستورد ثابتاً في حزمة الويب الأولية', () => {
  const files = walkSources(join(root, 'src'));
  for (const file of files) {
    const rel = file.slice(root.length + 1).replace(/\\/g, '/');
    if (rel === 'src/lib/nativeRuntime.js') continue;
    const text = safeRead(file);
    assert.equal(
      /from ['"]@capacitor\//.test(text),
      false,
      `${rel} يستورد حزمة Capacitor ثابتاً`,
    );
  }
  const main = read('src/main.jsx');
  assert.match(main, /import\('\.\/lib\/nativeRuntime'\)/);
  assert.match(main, /if \(isNativePlatform\(\)\)/);
  // الويب فقط: SW وإنشاء التثبيت داخل فرع غير الأصلي
  assert.match(main, /registerServiceWorker\(\{[\s\S]*?\}\);/);
  assert.equal(/navigator\.serviceWorker\.register\('\/sw\.js'\)/.test(main), false);
});

test('nativeRuntime يهيّئ شريط النظام والبداية ولوحة المفاتيح وزر الرجوع', () => {
  const rt = read('src/lib/nativeRuntime.js');
  for (const token of [
    "from '@capacitor/app'", "from '@capacitor/core'", "from '@capacitor/keyboard'",
    "from '@capacitor/splash-screen'", 'SystemBars.setStyle', 'SplashScreen.hide',
    "Keyboard.addListener('keyboardDidShow'", "App.addListener('backButton'",
    'App.minimizeApp()', 'closeTopDialog', 'subscribeTheme', 'resolveTheme',
    'role="dialog"', "'Escape'",
  ]) {
    assert.ok(rt.includes(token), `nativeRuntime ينقصه: ${token}`);
  }
});

test('Android manifest وأصول العلامة: لا نسخ احتياطي، لا HTTP صريح، أيقونات وشاشات بداية', () => {
  const manifest = read('android/app/src/main/AndroidManifest.xml');
  assert.match(manifest, /android:allowBackup="false"/);
  assert.match(manifest, /android:usesCleartextTraffic="false"/);
  assert.match(manifest, /android:fullBackupContent="false"/);
  assert.match(manifest, /android:dataExtractionRules="@xml\/data_extraction_rules"/);
  assert.match(manifest, /android:supportsRtl="true"/);
  assert.match(manifest, /android\.permission\.INTERNET/);
  assert.match(manifest, /SCHEDULE_EXACT_ALARM[\s\S]*tools:node="remove"/);

  for (const rel of [
    'android/app/src/main/res/values/colors.xml',
    'android/app/src/main/res/xml/data_extraction_rules.xml',
    'android/app/src/main/res/drawable/ic_stat_meddy.xml',
    'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png',
    'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    'android/app/src/main/res/drawable-port-xxxhdpi/splash.png',
    'android/app/src/main/java/com/meddybuddy/app/MainActivity.java',
  ]) {
    assert.ok(existsSync(join(root, rel)), `missing ${rel}`);
  }

  const styles = read('android/app/src/main/res/values/styles.xml');
  assert.match(styles, /postSplashScreenTheme">@style\/AppTheme\.NoActionBar/);
  assert.match(styles, /windowSplashScreenBackground">@color\/splash_background/);
  const strings = read('android/app/src/main/res/values/strings.xml');
  assert.match(strings, /<string name="app_name">MEDDY BUDDY<\/string>/);
  assert.match(strings, /<string name="package_name">com\.meddybuddy\.app<\/string>/);

  const build = read('android/app/build.gradle');
  assert.match(build, /versionName "1\.0\.0"/);
  assert.equal(build.includes('google-services'), false, 'لا FCM في v1');
  const gradle = readFileSync(join(root, 'android/variables.gradle'), 'utf8');
  assert.match(gradle, /minSdkVersion = 26/);
  assert.match(gradle, /compileSdkVersion = 37/);
  assert.match(gradle, /targetSdkVersion = 37/);
});
