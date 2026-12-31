import * as fs from 'fs';
import * as path from 'path';
import config from '@config/global.config';

/**
 * Manages Playwright storageState files for auth session reuse.
 *
 * Storage state files are saved in .state/ directory with the naming convention:
 *   {product}_{env}_{persona}.json
 *
 * This allows different products, environments, and user personas
 * to maintain separate authentication states.
 */
export class StorageManager {
  static ensureStateDir(): void {
    if (!fs.existsSync(config.stateDir)) {
      fs.mkdirSync(config.stateDir, { recursive: true });
    }
  }

  static getStoragePath(product: string, env: string, persona: string): string {
    const safeProduct = product.trim().toLowerCase();
    const safeEnv = env.trim().toLowerCase();
    const safePersona = persona.trim().toLowerCase();
    return path.join(config.stateDir, `${safeProduct}_${safeEnv}_${safePersona}.json`);
  }

  static hasStorageState(product: string, env: string, persona: string): boolean {
    return fs.existsSync(this.getStoragePath(product, env, persona));
  }
}
