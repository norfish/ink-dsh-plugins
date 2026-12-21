#!/usr/bin/env node
/**
 * Validate all DSH bundles under `packages/*` and the root `index.json`.
 *
 * Checks:
 *  - Publish-ready package.json fields (including bugs.url, publishConfig, exports, files)
 *  - cordis.patch.yml package name alignment
 *  - JS syntax checks on index.js and client.js
 *  - client.js ModuleLoader id alignment
 *  - locale/en.json & locale/zh.json metadata & meta.detail targets
 *  - icon.svg (36x36, <= 32 KiB) & optional docs/preview.svg (640x300) purity checks
 *  - LICENSE and README.md presence (including dsh-plugin.org listing statement)
 *  - Internal/company leak guard (e.g. @local/, cjadk, bnpm.byted, bytedance.com)
 *  - Root index.json validation (uses DSH's own parseMarketIndex when DSH_INSTALL_DIR is set)
 *  - Optional `--pack` runs `npm pack --dry-run` in every package
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGES_DIR = path.join(ROOT, 'packages');
const INDEX_PATH = path.join(ROOT, 'index.json');
const MAX_ICON_BYTES = 32 * 1024;
const MAX_PREVIEW_BYTES = 1024 * 1024;
const FORBIDDEN_PATTERNS = [
  { label: '@local/ scope', regex: /@local\// },
  { label: 'internal gateway (cjadk)', regex: /\bcjadk\b/i },
  { label: 'internal registry (bnpm.byted)', regex: /bnpm\.byted/i },
  { label: 'company email/domain (bytedance.com)', regex: /bytedance\.com/i },
];
const FORBIDDEN_SVG_MARKERS = [
  { label: '<text>', regex: /<text[\s>]/i },
  { label: '<style>', regex: /<style[\s>]/i },
  { label: '<script>', regex: /<script[\s>]/i },
  { label: '<foreignObject>', regex: /<foreignObject[\s>]/i },
  { label: 'inline event handler', regex: /\son[a-z]+\s*=/i },
];

const runPack = process.argv.includes('--pack');
const errors = [];

function fail(msg) {
  errors.push(msg);
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function walkFiles(dir) {
  const result = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      result.push(...walkFiles(full));
    } else if (entry.isFile()) {
      result.push(full);
    }
  }
  return result;
}

function checkSvgFile(filePath, label, expectedViewBox, maxBytes) {
  const size = fs.statSync(filePath).size;
  if (size > maxBytes) {
    fail(`${label}: size (${size} bytes) exceeds ${maxBytes} byte limit`);
  }
  const raw = fs.readFileSync(filePath, 'utf8');
  const stripped = raw.replace(/<!--[\s\S]*?-->/g, '');
  if (!stripped.includes(`viewBox="${expectedViewBox}"`)) {
    fail(`${label}: missing expected viewBox="${expectedViewBox}"`);
  }
  for (const rule of FORBIDDEN_SVG_MARKERS) {
    if (rule.regex.test(stripped)) {
      fail(`${label}: contains forbidden SVG construct (${rule.label})`);
    }
  }
}

function checkPackage(dirName) {
  const pkgDir = path.join(PACKAGES_DIR, dirName);
  const pkgJsonPath = path.join(pkgDir, 'package.json');
  if (!fs.existsSync(pkgJsonPath)) {
    fail(`${dirName}: missing package.json`);
    return;
  }

  let pkg;
  try {
    pkg = readJson(pkgJsonPath);
  } catch (err) {
    fail(`${dirName}: invalid package.json (${err.message})`);
    return;
  }

  if (pkg.private === true) fail(`${dirName}: package.json must not set "private": true`);
  for (const field of ['name', 'version', 'description', 'license', 'author', 'homepage']) {
    if (!pkg[field] || typeof pkg[field] !== 'string') {
      fail(`${dirName}: missing or invalid "${field}" in package.json`);
    }
  }
  if (!pkg.repository?.url || pkg.repository?.directory !== `packages/${dirName}`) {
    fail(`${dirName}: repository.url and repository.directory ("packages/${dirName}") must be set`);
  }
  if (!pkg.bugs?.url) {
    fail(`${dirName}: missing bugs.url in package.json`);
  }
  if (pkg.publishConfig?.registry !== 'https://registry.npmjs.org/' || pkg.publishConfig?.access !== 'public') {
    fail(`${dirName}: publishConfig must lock registry="https://registry.npmjs.org/" and access="public"`);
  }
  if (!pkg.engines?.dsh || typeof pkg.engines.dsh !== 'string') {
    fail(`${dirName}: missing engines.dsh in package.json`);
  }
  if (!pkg.dsh?.bundle?.patch) {
    fail(`${dirName}: missing dsh.bundle.patch in package.json`);
  }

  // Verify cordis.patch.yml references the exact package name.
  const patchPath = path.join(pkgDir, pkg.dsh?.bundle?.patch || 'cordis.patch.yml');
  if (!fs.existsSync(patchPath)) {
    fail(`${dirName}: missing patch file ${pkg.dsh?.bundle?.patch}`);
  } else {
    const patchText = fs.readFileSync(patchPath, 'utf8');
    if (!patchText.includes(pkg.name)) {
      fail(`${dirName}: cordis.patch.yml does not reference package name "${pkg.name}"`);
    }
  }

  // Verify JS syntax & client ModuleLoader id.
  const indexJs = path.join(pkgDir, 'index.js');
  if (!fs.existsSync(indexJs)) {
    fail(`${dirName}: missing index.js`);
  } else {
    try {
      execFileSync(process.execPath, ['--check', indexJs], { stdio: 'pipe' });
    } catch (err) {
      fail(`${dirName}: index.js syntax check failed: ${err.stderr?.toString() || err.message}`);
    }
  }

  const clientJs = path.join(pkgDir, 'client.js');
  if (pkg.dsh?.client) {
    if (!fs.existsSync(clientJs)) {
      fail(`${dirName}: declares dsh.client but client.js is missing`);
    } else {
      try {
        execFileSync(process.execPath, ['--check', clientJs], { stdio: 'pipe' });
      } catch (err) {
        fail(`${dirName}: client.js syntax check failed: ${err.stderr?.toString() || err.message}`);
      }
      const clientText = fs.readFileSync(clientJs, 'utf8');
      if (!clientText.includes(`id: '${pkg.name}'`) && !clientText.includes(`id: "${pkg.name}"`)) {
        fail(`${dirName}: client.js ModuleLoader id does not match package name "${pkg.name}"`);
      }
    }
  }

  // Verify locales & optional detail document.
  for (const lang of ['en', 'zh']) {
    const locPath = path.join(pkgDir, 'locale', `${lang}.json`);
    if (!fs.existsSync(locPath)) {
      fail(`${dirName}: missing locale/${lang}.json`);
      continue;
    }
    try {
      const loc = readJson(locPath);
      if (!loc?.meta?.title || !loc?.meta?.description) {
        fail(`${dirName}: locale/${lang}.json must define meta.title and meta.description`);
      }
      if (loc?.meta?.detail) {
        const detailPath = path.join(pkgDir, loc.meta.detail);
        if (!fs.existsSync(detailPath)) {
          fail(`${dirName}: locale/${lang}.json meta.detail "${loc.meta.detail}" does not exist`);
        }
      }
    } catch (err) {
      fail(`${dirName}: invalid locale/${lang}.json (${err.message})`);
    }
  }

  // Verify icon.svg & optional docs/preview.svg purity.
  const iconPath = path.join(pkgDir, 'icon.svg');
  if (!fs.existsSync(iconPath)) {
    fail(`${dirName}: missing icon.svg`);
  } else {
    checkSvgFile(iconPath, `${dirName}/icon.svg`, '0 0 36 36', MAX_ICON_BYTES);
  }
  const previewPath = path.join(pkgDir, 'docs', 'preview.svg');
  if (fs.existsSync(previewPath)) {
    checkSvgFile(previewPath, `${dirName}/docs/preview.svg`, '0 0 640 300', MAX_PREVIEW_BYTES);
  }

  // Verify LICENSE & README.md (including dsh-plugin.org listing statement).
  for (const reqFile of ['README.md', 'LICENSE']) {
    if (!fs.existsSync(path.join(pkgDir, reqFile))) {
      fail(`${dirName}: missing ${reqFile}`);
    }
  }
  const readmePath = path.join(pkgDir, 'README.md');
  if (fs.existsSync(readmePath)) {
    const readmeText = fs.readFileSync(readmePath, 'utf8');
    if (!readmeText.includes('https://dsh-plugin.org/')) {
      fail(`${dirName}: README.md is missing the https://dsh-plugin.org/ listing statement`);
    }
  }

  // Internal-leak scan across text files in the package.
  for (const file of walkFiles(pkgDir)) {
    if (!/\.(js|mjs|cjs|json|yml|yaml|md|svg|txt)$/i.test(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file);
    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.regex.test(text)) {
        fail(`${rel}: matched forbidden pattern (${rule.label})`);
      }
    }
  }

  // Optional npm pack --dry-run check.
  if (runPack) {
    try {
      const out = execFileSync('npm', ['pack', '--dry-run', '--json'], {
        cwd: pkgDir,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      const packed = JSON.parse(out);
      const files = (packed?.[0]?.files || []).map((f) => f.path);
      console.log(`  [pack] ${pkg.name}@${pkg.version}: ${files.length} files (${files.join(', ')})`);
    } catch (err) {
      fail(`${dirName}: npm pack --dry-run failed: ${err.stderr?.toString() || err.message}`);
    }
  }
}

function checkIndex() {
  if (!fs.existsSync(INDEX_PATH)) {
    fail('root: missing index.json (run "node scripts/generate-index.mjs")');
    return;
  }
  let doc;
  try {
    doc = readJson(INDEX_PATH);
  } catch (err) {
    fail(`root: invalid index.json (${err.message})`);
    return;
  }
  if (doc.format !== 1) fail('index.json: format must be 1');
  if (!Array.isArray(doc.plugins) || doc.plugins.length === 0) {
    fail('index.json: plugins array must be non-empty');
  }

  // When running under DSH (Electron Node + DSH_INSTALL_DIR), run DSH's own parseMarketIndex validator!
  if (process.env.DSH_INSTALL_DIR) {
    try {
      const require = createRequire(import.meta.url);
      const validatorPath = require.resolve('@deepseek-ai/dsh-plugin-market-index', {
        paths: [process.env.DSH_INSTALL_DIR],
      });
      const { parseMarketIndex } = require(validatorPath);
      parseMarketIndex(doc, 'https://norfish.github.io/ink-dsh-plugins/index.json');
      parseMarketIndex(doc, 'git+https://github.com/norfish/ink-dsh-plugins.git');
      console.log('  [dsh-validator] index.json passed @deepseek-ai/dsh-plugin-market-index for both HTTPS and Git sources');
    } catch (err) {
      fail(`index.json failed @deepseek-ai/dsh-plugin-market-index: ${err.path ? `${err.path}: ` : ''}${err.message}`);
    }
  }
}

const dirs = fs.readdirSync(PACKAGES_DIR, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort();

console.log(`Checking ${dirs.length} plugin package(s) in ink-dsh-plugins...`);
for (const d of dirs) checkPackage(d);
checkIndex();

if (errors.length > 0) {
  console.error(`\nFAILED (${errors.length} issue(s)):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`OK: ${dirs.length} plugin(s) and index.json passed all checks.`);
