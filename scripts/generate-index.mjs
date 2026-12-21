#!/usr/bin/env node
/**
 * Generate a DSH format-1 plugin market index (`index.json`) and sync `icons/`
 * from every publishable bundle under `packages/*`.
 *
 * Preserves previously listed versions in `index.json` by default so DSH Discover's
 * Versions tab retains release history as new versions ship.
 *
 * Usage:
 *   node scripts/generate-index.mjs [--source git|npm] [--commit <40-hex-sha>] [--replace-versions]
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGES_DIR = path.join(ROOT, 'packages');
const ICONS_DIR = path.join(ROOT, 'icons');
const CONFIG_PATH = path.join(ROOT, 'market.config.json');
const OUTPUT_PATH = path.join(ROOT, 'index.json');
const MAX_INLINE_ICON_BYTES = 32 * 1024;

function parseArgs(argv) {
  const opts = { source: null, commit: null, replaceVersions: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--source' && argv[i + 1]) {
      opts.source = argv[i + 1];
      i += 1;
    } else if (arg === '--commit' && argv[i + 1]) {
      opts.commit = argv[i + 1];
      i += 1;
    } else if (arg === '--replace-versions') {
      opts.replaceVersions = true;
    }
  }
  return opts;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return readJson(filePath);
}

function getGitInfo(pkgRelDir, explicitCommit) {
  let commit = explicitCommit;
  if (!commit) {
    try {
      commit = execSync(`git log -1 --format=%H -- "${pkgRelDir}"`, { cwd: ROOT, encoding: 'utf8' }).trim();
    } catch (_err) {
      commit = '';
    }
  }
  if (!commit) {
    try {
      commit = execSync('git rev-parse HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
    } catch (_err) {
      commit = '';
    }
  }
  let timestamp = Math.floor(Date.now() / 1000);
  if (commit) {
    try {
      const tsStr = execSync(`git show -s --format=%ct ${commit}`, { cwd: ROOT, encoding: 'utf8' }).trim();
      const parsed = Number.parseInt(tsStr, 10);
      if (Number.isFinite(parsed) && parsed > 0) timestamp = parsed;
    } catch (_err) {
      // Keep current timestamp fallback.
    }
  }
  return { commit, timestamp };
}

function loadLocalizedMeta(pkgDir, pkg) {
  const enLocale = readJsonIfExists(path.join(pkgDir, 'locale', 'en.json'));
  const zhLocale = readJsonIfExists(path.join(pkgDir, 'locale', 'zh.json'));

  const enTitle = enLocale?.meta?.title || pkg.name;
  const zhTitle = zhLocale?.meta?.title;
  const title = zhTitle ? { en: enTitle, zh: zhTitle } : { en: enTitle };

  const enDesc = enLocale?.meta?.description || pkg.description || '';
  const zhDesc = zhLocale?.meta?.description;
  const description = zhDesc ? { en: enDesc, zh: zhDesc } : { en: enDesc };

  return { title, description };
}

function buildIcon(pkgDir, pkgName, writtenIcons) {
  const iconPath = path.join(pkgDir, 'icon.svg');
  if (!fs.existsSync(iconPath)) return undefined;
  const bytes = fs.readFileSync(iconPath);
  if (bytes.byteLength > MAX_INLINE_ICON_BYTES) {
    throw new Error(`${pkgName}: icon.svg (${bytes.byteLength} bytes) exceeds 32 KiB inline limit`);
  }
  fs.mkdirSync(ICONS_DIR, { recursive: true });
  const safeName = `${pkgName.replace(/^@/, '').replace(/\//g, '__')}.svg`;
  fs.writeFileSync(path.join(ICONS_DIR, safeName), bytes);
  writtenIcons.add(safeName);
  return `data:image/svg+xml;base64,${bytes.toString('base64')}`;
}

function mergeVersions(previousVersions, currentVersionEntry, replaceVersions) {
  if (replaceVersions || !Array.isArray(previousVersions) || previousVersions.length === 0) {
    return [currentVersionEntry];
  }
  const byVersion = new Map();
  for (const prev of previousVersions) {
    if (prev && typeof prev.version === 'string') {
      byVersion.set(prev.version, prev);
    }
  }
  // Preserve original publishTimestamp when re-generating the same version with identical source type.
  const existing = byVersion.get(currentVersionEntry.version);
  const mergedCurrent =
    existing &&
    existing.source?.type === currentVersionEntry.source.type &&
    Number.isFinite(existing.publishTimestamp)
      ? { ...currentVersionEntry, publishTimestamp: existing.publishTimestamp }
      : currentVersionEntry;
  byVersion.set(currentVersionEntry.version, mergedCurrent);
  return [...byVersion.values()].sort((a, b) => (b.publishTimestamp || 0) - (a.publishTimestamp || 0));
}

function main() {
  const cli = parseArgs(process.argv.slice(2));
  const config = readJson(CONFIG_PATH);
  const existingIndex = readJsonIfExists(OUTPUT_PATH);
  const existingByName = new Map(
    (Array.isArray(existingIndex?.plugins) ? existingIndex.plugins : []).map((p) => [p.name, p]),
  );

  const sourceMode = cli.source || config.defaultSource || 'npm';
  if (sourceMode !== 'git' && sourceMode !== 'npm') {
    throw new Error(`Unsupported --source "${sourceMode}"; expected "git" or "npm"`);
  }

  const repoWebUrl = `https://github.com/${config.repoOwner}/${config.repoName}`;
  const dirs = fs.readdirSync(PACKAGES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  // Respect ordering declared in market.config.json first, then remaining directories alphabetically.
  const declaredOrder = Object.keys(config.plugins || {});
  const packages = [];
  for (const dirName of dirs) {
    const pkgDir = path.join(PACKAGES_DIR, dirName);
    const pkgJsonPath = path.join(pkgDir, 'package.json');
    if (!fs.existsSync(pkgJsonPath)) continue;
    const pkg = readJson(pkgJsonPath);
    if (pkg.private === true) continue;
    if (!pkg.dsh?.bundle?.patch) continue;
    packages.push({ dirName, pkgDir, pkgRelDir: `packages/${dirName}`, pkg });
  }

  packages.sort((a, b) => {
    const idxA = declaredOrder.indexOf(a.pkg.name);
    const idxB = declaredOrder.indexOf(b.pkg.name);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.pkg.name.localeCompare(b.pkg.name);
  });

  const writtenIcons = new Set();
  const plugins = [];
  for (const { pkgDir, pkgRelDir, pkg } of packages) {
    const { title, description } = loadLocalizedMeta(pkgDir, pkg);
    const icon = buildIcon(pkgDir, pkg.name, writtenIcons);
    const pluginMetaCfg = config.plugins?.[pkg.name] || {};
    const pkgSourceMode = cli.source || pluginMetaCfg.source || sourceMode;
    const gitInfo = getGitInfo(pkgRelDir, cli.commit);

    let source;
    if (pkgSourceMode === 'npm') {
      source = { type: 'npm' };
    } else {
      if (!/^[0-9a-f]{40}$/.test(gitInfo.commit)) {
        throw new Error(
          `${pkg.name}: git source requires a 40-char commit SHA. Run "git commit" first or pass --commit <sha> / --source npm.`,
        );
      }
      source = {
        type: 'git',
        url: repoWebUrl,
        commit: gitInfo.commit,
        path: pkgRelDir,
      };
    }

    const versionEntry = {
      version: pkg.version,
      publishTimestamp: gitInfo.timestamp,
      source,
      ...(pkg.engines?.dsh ? { engines: { dsh: pkg.engines.dsh } } : {}),
    };

    const prevPlugin = existingByName.get(pkg.name);
    const versions = mergeVersions(prevPlugin?.versions, versionEntry, cli.replaceVersions);

    const metadata = {};
    if (pluginMetaCfg.category) metadata.category = pluginMetaCfg.category;
    if (Array.isArray(pluginMetaCfg.labels) && pluginMetaCfg.labels.length > 0) {
      metadata.labels = pluginMetaCfg.labels;
    }

    const entry = {
      name: pkg.name,
      title,
      description,
      ...(icon ? { icon } : {}),
      author: typeof pkg.author === 'string' ? pkg.author : (pkg.author?.name || config.repoOwner),
      ...(Array.isArray(pkg.keywords) && pkg.keywords.length > 0 ? { keywords: pkg.keywords } : {}),
      homepage: pkg.homepage || `${repoWebUrl}/tree/${config.defaultBranch || 'main'}/${pkgRelDir}#readme`,
      repository: {
        url: repoWebUrl,
        directory: pkgRelDir,
      },
      ...(Object.keys(metadata).length > 0 ? { metadata } : {}),
      versions,
    };

    plugins.push(entry);
  }

  // Prune stale icon files that no longer belong to any active package.
  if (fs.existsSync(ICONS_DIR)) {
    for (const file of fs.readdirSync(ICONS_DIR)) {
      if (file.endsWith('.svg') && !writtenIcons.has(file)) {
        fs.unlinkSync(path.join(ICONS_DIR, file));
      }
    }
  }

  const indexDoc = {
    format: 1,
    title: config.title,
    description: config.description,
    metadata: {
      ...(config.categories ? { categories: config.categories } : {}),
      ...(config.labels ? { labels: config.labels } : {}),
    },
    plugins,
  };

  fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify(indexDoc, null, 2)}\n`, 'utf8');
  console.log(`Generated ${OUTPUT_PATH} (${plugins.length} plugins, source=${sourceMode})`);
}

main();
