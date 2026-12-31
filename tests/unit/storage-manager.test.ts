import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import config from '../../config/global.config';
import { StorageManager } from '../../core/auth/storage-manager';

describe('StorageManager', () => {
  it('lowercases product, env, and persona in file path', () => {
    const filePath = StorageManager.getStoragePath('SauceDemo', 'QA', 'AdminUser');
    assert.equal(path.basename(filePath), 'saucedemo_qa_adminuser.json');
  });

  it('does not create stateDir as a side effect of getStoragePath', () => {
    const originalDir = config.stateDir;
    const tempDir = path.join(process.cwd(), '.state-unit-test-tmp');
    config.stateDir = tempDir;
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
      const filePath = StorageManager.getStoragePath('demo', 'qa', 'default');
      assert.ok(filePath.startsWith(tempDir));
      assert.equal(fs.existsSync(tempDir), false);
    } finally {
      config.stateDir = originalDir;
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
