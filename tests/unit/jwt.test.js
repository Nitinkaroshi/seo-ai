'use strict';

const { sign, verify } = require('../../src/utils/jwt');

describe('jwt util', () => {
  test('sign + verify round-trip preserves payload', () => {
    const token = sign({ sub: 'user-123', email: 'a@b.com' });
    const decoded = verify(token);
    expect(decoded.sub).toBe('user-123');
    expect(decoded.email).toBe('a@b.com');
    expect(decoded.exp).toBeGreaterThan(decoded.iat);
  });

  test('verify throws on tampered token', () => {
    const token = sign({ sub: 'x' });
    const tampered = token.slice(0, -2) + 'AA';
    expect(() => verify(tampered)).toThrow();
  });

  test('verify throws on garbage input', () => {
    expect(() => verify('not-a-jwt')).toThrow();
  });
});
