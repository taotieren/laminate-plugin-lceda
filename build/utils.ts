import path from 'node:path';
import fs from 'fs-extra';
import ignore from 'ignore';
import JSZip from 'jszip';

function multiLineStrToArray(str: string): Array<string> {
  return str.split(/[\r\n]+/);
}

function testUuid(uuid?: string): uuid is string {
  const regExp = /^[a-z0-9]{32}$/;
  return Boolean(uuid && uuid !== '00000000000000000000000000000000' && regExp.test(uuid.trim()));
}

function fixUuid(uuid?: string): string {
  const value = uuid?.trim() || undefined;
  return testUuid(value) ? value.trim() : crypto.randomUUID().replaceAll('-', '');
}

export function getPackageFileList(rootDir: string): Array<string> {
  const all = fs.readdirSync(rootDir, { encoding: 'utf-8', recursive: true });
  const lines = multiLineStrToArray(fs.readFileSync(path.join(rootDir, '.edaignore'), { encoding: 'utf-8' }));
  const patterns = lines
    .map((line) => (line.endsWith('/') || line.endsWith('\\') ? line.slice(0, -1) : line))
    .filter((line) => line.length > 0);
  const matcher = ignore().add(patterns);
  const kept = matcher.filter(all);
  return kept
    .filter((file) => fs.lstatSync(path.join(rootDir, file)).isFile())
    .map((file) => file.replace(/\\/g, '/'));
}

export async function packageExtension(rootDir: string, outputPath: string): Promise<void> {
  const fileList = getPackageFileList(rootDir);
  const zip = new JSZip();
  for (const file of fileList) {
    zip.file(file, fs.createReadStream(path.join(rootDir, file)));
  }
  const nodeStream = zip.generateNodeStream({
    type: 'nodebuffer',
    streamFiles: true,
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });
  const writeStream = fs.createWriteStream(outputPath);
  return new Promise((resolve, reject) => {
    nodeStream.pipe(writeStream);
    writeStream.on('finish', resolve);
    writeStream.on('error', reject);
    nodeStream.on('error', reject);
  });
}

export function ensureValidUuid(configPath: string, config: { uuid?: string }): void {
  if (testUuid(config.uuid)) {
    return;
  }
  const updated = { ...config, uuid: fixUuid(config.uuid) };
  fs.writeJsonSync(configPath, updated, { spaces: 2, EOL: '\n', encoding: 'utf-8' });
}
