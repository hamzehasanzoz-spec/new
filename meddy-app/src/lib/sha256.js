// sha256.js — SHA-256 تزايدي (بدون WebCrypto) لتحقّق الوسائط الكبيرة أثناء البثّ.
// يسمح بمواصلة التنزيل دون إعادة قراءة الملف كاملاً في الذاكرة.
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const rotr = (x, n) => (x >>> n) | (x << (32 - n));

function compress(h, w, block, offset) {
  for (let i = 0; i < 16; i += 1) {
    const j = offset + i * 4;
    w[i] = ((block[j] << 24) | (block[j + 1] << 16) | (block[j + 2] << 8) | block[j + 3]) >>> 0;
  }
  for (let i = 16; i < 64; i += 1) {
    const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
    const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
    w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
  }
  let a = h[0]; let b = h[1]; let c = h[2]; let d = h[3];
  let e = h[4]; let f = h[5]; let g = h[6]; let hh = h[7];
  for (let i = 0; i < 64; i += 1) {
    const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
    const ch = (e & f) ^ (~e & g);
    const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
    const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
    const maj = (a & b) ^ (a & c) ^ (b & c);
    const t2 = (S0 + maj) >>> 0;
    hh = g; g = f; f = e; e = (d + t1) >>> 0;
    d = c; c = b; b = a; a = (t1 + t2) >>> 0;
  }
  h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0;
  h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
  h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0;
  h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
}

/** ينشئ هاش SHA-256 تزايدياً: update(bytes) ثم hex(). */
export function createSha256() {
  const state = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  const buffer = new Uint8Array(64);
  let buffered = 0;
  let total = 0;

  const api = {
    update(data) {
      const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
      total += bytes.length;
      let index = 0;
      if (buffered) {
        const take = Math.min(64 - buffered, bytes.length);
        buffer.set(bytes.subarray(0, take), buffered);
        buffered += take;
        index += take;
        if (buffered === 64) {
          compress(state, w, buffer, 0);
          buffered = 0;
        }
      }
      while (index + 64 <= bytes.length) {
        compress(state, w, bytes, index);
        index += 64;
      }
      if (index < bytes.length) {
        buffer.set(bytes.subarray(index), 0);
        buffered = bytes.length - index;
      }
      return api;
    },
    hex() {
      const h = new Uint32Array(state);
      const finalBlock = new Uint8Array(64);
      const highBits = Math.floor(total / 0x20000000) >>> 0; // total*8 >> 32
      const lowBits = (total << 3) >>> 0;
      let remaining = buffered;
      if (buffered) finalBlock.set(buffer.subarray(0, buffered), 0);
      finalBlock[remaining] = 0x80;
      remaining += 1;
      if (remaining > 56) {
        compress(h, w, finalBlock, 0);
        finalBlock.fill(0);
        remaining = 0;
      }
      finalBlock[56] = highBits >>> 24;
      finalBlock[57] = (highBits >>> 16) & 0xff;
      finalBlock[58] = (highBits >>> 8) & 0xff;
      finalBlock[59] = highBits & 0xff;
      finalBlock[60] = lowBits >>> 24;
      finalBlock[61] = (lowBits >>> 16) & 0xff;
      finalBlock[62] = (lowBits >>> 8) & 0xff;
      finalBlock[63] = lowBits & 0xff;
      compress(h, w, finalBlock, 0);
      let out = '';
      for (let i = 0; i < 8; i += 1) out += h[i].toString(16).padStart(8, '0');
      return out;
    },
  };
  return api;
}

export function sha256HexBytes(data) {
  return createSha256().update(data).hex();
}
