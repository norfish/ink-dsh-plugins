#!/usr/bin/env node
/**
 * Scaffold a new publish-ready DSH plugin under `packages/dsh-<slug>`.
 *
 * Usage:
 *   node scripts/new-plugin.mjs <slug>
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rawSlug = (process.argv[2] || '').trim().toLowerCase().replace(/^@inkai\//, '').replace(/^dsh-/, '').replace(/^ink-dsh-/, '');

if (!/^[a-z][a-z0-9-]{1,40}$/.test(rawSlug)) {
  console.error('Usage: node scripts/new-plugin.mjs <slug> (lowercase letters, digits, hyphens)');
  process.exit(1);
}

const dirName = `dsh-${rawSlug}`;
const pkgName = `@inkai/dsh-${rawSlug}`;
const pkgDir = path.join(ROOT, 'packages', dirName);

if (fs.existsSync(pkgDir)) {
  console.error(`Directory already exists: ${pkgDir}`);
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'market.config.json'), 'utf8'));
const repoUrl = `https://github.com/${config.repoOwner}/${config.repoName}`;

fs.mkdirSync(path.join(pkgDir, 'locale'), { recursive: true });

fs.writeFileSync(
  path.join(pkgDir, 'package.json'),
  `${JSON.stringify({
    name: pkgName,
    version: '1.0.0',
    description: `DeepSeek Harness plugin: ${rawSlug}.`,
    type: 'module',
    license: 'MIT',
    author: config.repoOwner,
    keywords: ['dsh-plugin', 'deepseek-harness', rawSlug],
    homepage: `${repoUrl}/tree/${config.defaultBranch || 'main'}/packages/${dirName}#readme`,
    repository: {
      type: 'git',
      url: `${repoUrl}.git`,
      directory: `packages/${dirName}`,
    },
    publishConfig: {
      access: 'public',
      registry: 'https://registry.npmjs.org/',
    },
    engines: {
      dsh: '^0.3.0-rc.4',
    },
    exports: {
      '.': './index.js',
      './client': './client.js',
      './locale/*.json': './locale/*.json',
      './icon': './icon.svg',
    },
    files: ['index.js', 'client.js', 'cordis.patch.yml', 'locale/*.json', 'icon.svg', 'README.md', 'LICENSE'],
    dsh: {
      bundle: { patch: './cordis.patch.yml' },
      client: {
        platform: 'web',
        immediately: true,
        inject: ['@deepseek-ai/dsh-client-locale'],
      },
    },
  }, null, 2)}\n`,
);

fs.writeFileSync(
  path.join(pkgDir, 'cordis.patch.yml'),
  `- insert:\n    - id: ${rawSlug}\n      name: '${pkgName}'\n      config: {}\n`,
);

fs.writeFileSync(
  path.join(pkgDir, 'index.js'),
  `/** Host entry for ${pkgName}. */\nexport const name = '${rawSlug}';\nexport function apply() {}\n`,
);

fs.writeFileSync(
  path.join(pkgDir, 'client.js'),
  `window.__ModuleLoader__.load({\n  id: '${pkgName}',\n  factory(require) {\n    const React = require('react');\n    return {\n      inject: ['slots', 'locale'],\n      apply(_ctx) {\n        void React;\n      },\n    };\n  },\n});\n`,
);

fs.writeFileSync(
  path.join(pkgDir, 'locale', 'en.json'),
  `${JSON.stringify({ meta: { title: rawSlug, description: `DeepSeek Harness plugin: ${rawSlug}.` } }, null, 2)}\n`,
);

fs.writeFileSync(
  path.join(pkgDir, 'locale', 'zh.json'),
  `${JSON.stringify({ meta: { title: rawSlug, description: `DeepSeek Harness 插件：${rawSlug}。` } }, null, 2)}\n`,
);

fs.writeFileSync(
  path.join(pkgDir, 'icon.svg'),
  `<svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">\n  <rect x="8" y="8" width="20" height="20" rx="6" fill="#4F7CF0" />\n</svg>\n`,
);

fs.writeFileSync(
  path.join(pkgDir, 'README.md'),
  `# ${pkgName}\n\nDeepSeek Harness plugin: ${rawSlug}.\n\n## License\n\nMIT\n`,
);

fs.copyFileSync(path.join(ROOT, 'LICENSE'), path.join(pkgDir, 'LICENSE'));

console.log(`Scaffolded ${pkgName} at packages/${dirName}`);
console.log('Next: implement index.js/client.js, replace icon.svg, update market.config.json, then run "pnpm run index:build && pnpm run check".');
