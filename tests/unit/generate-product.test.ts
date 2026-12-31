import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { scaffoldProduct, toPascalCase, validateProductName } from '../../scripts/generate-product';

describe('generate-product helpers', () => {
  it('accepts valid lowercase and kebab-case names', () => {
    assert.equal(validateProductName('Billing'), 'billing');
    assert.equal(validateProductName('admin-portal-2'), 'admin-portal-2');
  });

  it('rejects path traversal and invalid identifiers', () => {
    for (const invalid of ['../evil', '123app', 'my app', 'foo_bar', '']) {
      assert.throws(() => validateProductName(invalid));
    }
  });

  it('converts kebab-case product names to PascalCase', () => {
    assert.equal(toPascalCase('admin-portal'), 'AdminPortal');
    assert.equal(toPascalCase('saucedemo'), 'Saucedemo');
  });

  it('scaffolds product without false substring collision against saucedemo', () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'playgenie-gen-'));
    try {
      fs.writeFileSync(
        path.join(tmpRoot, 'cucumber.js'),
        'module.exports = {\n  saucedemo: {\n    retry: 0,\n  },\n};\n',
        'utf8',
      );
      fs.writeFileSync(
        path.join(tmpRoot, 'package.json'),
        JSON.stringify({ name: 'tmp', scripts: {} }, null, 2),
        'utf8',
      );

      scaffoldProduct('demo', tmpRoot);
      const updatedCucumber = fs.readFileSync(path.join(tmpRoot, 'cucumber.js'), 'utf8');
      assert.match(updatedCucumber, /\bdemo:\s*\{/);
      assert.match(updatedCucumber, /worldParameters:\s*\{\s*product:\s*'demo'\s*\}/);
      assert.equal(
        fs.existsSync(path.join(tmpRoot, 'products', 'demo', 'pages', 'SamplePage.ts')),
        true,
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
