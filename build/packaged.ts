import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import fs from 'fs-extra';

import extensionConfig from '../extension.json' with { type: 'json' };
import { ensureValidUuid, packageExtension } from './utils.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function main(): void {
  const rootDir = path.join(__dirname, '..');
  const configPath = path.join(rootDir, 'extension.json');
  ensureValidUuid(configPath, extensionConfig);

  const name = extensionConfig.name ?? 'extension';
  const version = extensionConfig.version ?? '1.0.0';
  const outputPath = path.join(__dirname, 'dist', `${name}_v${version}.eext`);
  fs.ensureDirSync(path.dirname(outputPath));

  packageExtension(rootDir, outputPath)
    .then(() => {
      console.log(`Packaging complete: ${outputPath}`);
    })
    .catch((err) => {
      console.error('Packaging failed:', err);
      process.exit(1);
    });
}

main();
