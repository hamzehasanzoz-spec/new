// nativeMediaStore.js — تخزين وسائط R2 في نظام ملفات التطبيق عبر Capacitor Filesystem.
// يُستورد ديناميكياً فقط على المنصات الأصلية (isNativePlatform) فلا يدخل الحزمة الأولية،
// وحزمة Filesystem نفسها تُستورد ديناميكياً هنا لتبقى خارج أي حزمة ويب.
import { sha256HexBytes } from '../lib/sha256.js';
import { mimeFromPath } from './mediaStore.js';

const ROOT = 'meddy-media';

function pathFor(key) {
  const hash = sha256HexBytes(new TextEncoder().encode(String(key)));
  let ext = '';
  try {
    const pathname = new URL(String(key), 'https://local.invalid').pathname;
    const match = /\.([A-Za-z0-9]{1,8})$/.exec(pathname);
    if (match) ext = `.${match[1].toLowerCase()}`;
  } catch {}
  return `${ROOT}/${hash.slice(0, 2)}/${hash}${ext}`;
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
    reader.onerror = () => reject(reader.error || new Error('read blob failed'));
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64, type) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}

/** مخزن وسائط أصلي (Filesystem) بنفس واجهة مخزن الويب. */
export async function createNativeMediaStore() {
  const { Directory, Filesystem } = await import('@capacitor/filesystem');
  return {
    async read(key) {
      try {
        const { data } = await Filesystem.readFile({ path: pathFor(key), directory: Directory.Data });
        if (typeof data !== 'string') return data || null;
        return base64ToBlob(data, mimeFromPath(key));
      } catch {
        return null;
      }
    },
    async write(key, blob) {
      const data = await blobToBase64(blob);
      await Filesystem.writeFile({ path: pathFor(key), data, directory: Directory.Data, recursive: true });
    },
    async remove(key) {
      try {
        await Filesystem.deleteFile({ path: pathFor(key), directory: Directory.Data });
      } catch {}
    },
    async has(key) {
      try {
        await Filesystem.stat({ path: pathFor(key), directory: Directory.Data });
        return true;
      } catch {
        return false;
      }
    },
    async url(key) {
      try {
        const { uri } = await Filesystem.getUri({ path: pathFor(key), directory: Directory.Data });
        const convert = globalThis.Capacitor?.convertFileSrc;
        return typeof convert === 'function' ? convert(uri) : uri;
      } catch {
        return null;
      }
    },
    async clear() {
      try {
        await Filesystem.rmdir({ path: ROOT, directory: Directory.Data, recursive: true });
      } catch {}
    },
  };
}
