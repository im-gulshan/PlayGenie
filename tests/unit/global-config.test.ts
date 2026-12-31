import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import config, { validateGlobalConfig } from '../../config/global.config';

describe('validateGlobalConfig', () => {
  it('accepts the default global config', () => {
    assert.deepEqual(validateGlobalConfig({ ...config }), config);
  });

  it('rejects unsupported browser values', () => {
    assert.throws(
      () => validateGlobalConfig({ ...config, browser: 'opera' }),
      /Invalid BROWSER="opera"/,
    );
  });

  it('rejects unsupported trace modes', () => {
    assert.throws(
      () => validateGlobalConfig({ ...config, trace: 'sometimes' as typeof config.trace }),
      /Invalid TRACE="sometimes"/,
    );
  });

  it('rejects unsupported screenshot modes', () => {
    assert.throws(
      () => validateGlobalConfig({ ...config, screenshot: 'always' as typeof config.screenshot }),
      /Invalid SCREENSHOT="always"/,
    );
  });

  it('rejects non-positive timeouts', () => {
    assert.throws(
      () => validateGlobalConfig({ ...config, actionTimeout: 0 }),
      /Invalid timeout actionTimeout=0/,
    );
  });
});
