import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { sanitizeErrorMessage } from '../../core/utils/error-sanitizer';

describe('sanitizeErrorMessage', () => {
  it('strips ANSI escape codes', () => {
    const raw = '\x1b[31mAssertionError: boom\x1b[39m';
    assert.equal(sanitizeErrorMessage(raw), 'AssertionError: boom');
  });

  it('filters out node_modules stack frames while keeping project frames', () => {
    const raw = [
      'Error: Expected true to be false',
      '    at expect (D:\\repo\\node_modules\\playwright\\lib\\expect.js:10:5)',
      '    at LoginPage.login (D:\\repo\\products\\saucedemo\\pages\\LoginPage.ts:27:5)',
    ].join('\n');

    const clean = sanitizeErrorMessage(raw);
    assert.ok(!clean.includes('node_modules'));
    assert.ok(clean.includes('LoginPage.ts:27:5'));
  });

  it('redacts SAUCE_PASSWORD when length >= 4', () => {
    const prev = process.env.SAUCE_PASSWORD;
    process.env.SAUCE_PASSWORD = 'MySecretValue123!';
    try {
      const clean = sanitizeErrorMessage('Expected "MySecretValue123!" got "other"');
      assert.equal(clean, 'Expected "***REDACTED***" got "other"');
    } finally {
      if (prev === undefined) delete process.env.SAUCE_PASSWORD;
      else process.env.SAUCE_PASSWORD = prev;
    }
  });
});
