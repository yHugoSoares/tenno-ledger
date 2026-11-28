#!/usr/bin/env node
// Builds the Chrome and Firefox downloads for the optional helper extension
// without external tools or dependencies.
//
// Usage: npm run package:extension
//
// Outputs:
//   public/downloads/tenno-ledger-helper-chrome.zip
//   public/downloads/tenno-ledger-helper-firefox.zip

import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(root, 'extension');
const outputDir = path.join(root, 'public', 'downloads');

const TARGETS = [
  { name: 'chrome', manifest: 'manifest.json' },
  { name: 'firefox', manifest: 'manifest.firefox.json' },
];

const CRC_TABLE = new Uint32Array(256);
for (let index = 0; index < 256; index += 1) {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  CRC_TABLE[index] = value >>> 0;
}

function crc32(buffer) {
  let value = 0xffffffff;
  for (const byte of buffer) {
    value = CRC_TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
  }
  return (value ^ 0xffffffff) >>> 0;
}

async function collectFiles(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name === '.DS_Store' || entry.name === 'dist') continue;
    const absolute = path.join(directory, entry.name);
    const name = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...(await collectFiles(absolute, name)));
    else if (entry.isFile()) files.push({ name, absolute });
  }
  return files;
}

function localHeader({ name, crc, compressedSize, uncompressedSize }) {
  const nameBuffer = Buffer.from(name, 'utf8');
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0x0800, 6);
  header.writeUInt16LE(8, 8);
  header.writeUInt16LE(0, 10);
  header.writeUInt16LE(0, 12);
  header.writeUInt32LE(crc, 14);
  header.writeUInt32LE(compressedSize, 18);
  header.writeUInt32LE(uncompressedSize, 22);
  header.writeUInt16LE(nameBuffer.length, 26);
  header.writeUInt16LE(0, 28);
  return Buffer.concat([header, nameBuffer]);
}

function centralHeader({ name, crc, compressedSize, uncompressedSize, offset }) {
  const nameBuffer = Buffer.from(name, 'utf8');
  const header = Buffer.alloc(46);
  header.writeUInt32LE(0x02014b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(20, 6);
  header.writeUInt16LE(0x0800, 8);
  header.writeUInt16LE(8, 10);
  header.writeUInt16LE(0, 12);
  header.writeUInt16LE(0, 14);
  header.writeUInt32LE(crc, 16);
  header.writeUInt32LE(compressedSize, 20);
  header.writeUInt32LE(uncompressedSize, 24);
  header.writeUInt16LE(nameBuffer.length, 28);
  header.writeUInt16LE(0, 30);
  header.writeUInt16LE(0, 32);
  header.writeUInt16LE(0, 34);
  header.writeUInt16LE(0, 36);
  header.writeUInt32LE(0, 38);
  header.writeUInt32LE(offset, 42);
  return Buffer.concat([header, nameBuffer]);
}

function buildZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const compressed = deflateRawSync(entry.data, { level: 9 });
    const crc = crc32(entry.data);

    const local = localHeader({
      name: entry.name,
      crc,
      compressedSize: compressed.length,
      uncompressedSize: entry.data.length,
    });
    localParts.push(local, compressed);

    centralParts.push(
      centralHeader({
        name: entry.name,
        crc,
        compressedSize: compressed.length,
        uncompressedSize: entry.data.length,
        offset,
      }),
    );
    offset += local.length + compressed.length;
  }

  const central = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, central, end]);
}

const files = await collectFiles(sourceDir);
const shared = [];
for (const file of files) {
  if (file.name === 'manifest.json' || file.name === 'manifest.firefox.json') continue;
  shared.push({ name: file.name.split(path.sep).join('/'), data: await readFile(file.absolute) });
}

await mkdir(outputDir, { recursive: true });

for (const target of TARGETS) {
  const manifest = await readFile(path.join(sourceDir, target.manifest));
  const archive = buildZip([...shared, { name: 'manifest.json', data: manifest }]);
  const outputFile = path.join(outputDir, `tenno-ledger-helper-${target.name}.zip`);
  await writeFile(outputFile, archive);
  console.log(
    `Wrote ${path.relative(root, outputFile)} (${(archive.length / 1024).toFixed(1)} KiB)`,
  );
}
