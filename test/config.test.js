import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the e-mail and coerces the interval', () => {
  const config = normalizeConfig({ email: ' a@b.c ', password: 'x', poll_frequency: '600' });
  assert.equal(config.email, 'a@b.c');
  assert.equal(config.poll_frequency, 600);
});

test('an interval below one minute falls back to the default', () => {
  assert.equal(
    normalizeConfig({ poll_frequency: 5 }).poll_frequency,
    DEFAULT_CONFIG.poll_frequency,
  );
});
