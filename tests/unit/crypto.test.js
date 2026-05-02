'use strict';

const { encrypt, decrypt } = require('../../src/utils/crypto');

describe('crypto util', () => {
  test('encrypt + decrypt round-trips arbitrary strings', () => {
    const inputs = ['hello', 'sk-abc-123-xyz', '🌍 unicode chars', 'a'.repeat(2000)];
    for (const v of inputs) {
      const enc = encrypt(v);
      expect(enc).not.toBe(v);
      expect(decrypt(enc)).toBe(v);
    }
  });

  test('empty / null inputs return empty string', () => {
    expect(encrypt('')).toBe('');
    expect(encrypt(null)).toBe('');
    expect(encrypt(undefined)).toBe('');
    expect(decrypt('')).toBe('');
  });

  test('two encryptions of the same plaintext produce different ciphertexts', () => {
    expect(encrypt('same')).not.toBe(encrypt('same'));
  });

  test('decrypt rejects tampered ciphertext', () => {
    const enc = encrypt('hello');
    const tampered = enc.slice(0, -2) + 'XX';
    expect(() => decrypt(tampered)).toThrow();
  });
});
