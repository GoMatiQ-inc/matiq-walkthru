const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');

test('matiq-app.json declares accurate Factory App manifest, permissions, capabilities, and settingsEntry', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'matiq-app.json'), 'utf8'));
  const tool = JSON.parse(fs.readFileSync(path.join(root, 'matiq-tool.json'), 'utf8'));
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

  assert.equal(manifest.id, 'com.matiq.guides');
  assert.equal(manifest.id, tool.id);
  assert.equal(manifest.slug, 'matiq-walkthru');
  assert.equal(manifest.name, 'MatiQ Walkthru');
  assert.equal(manifest.version, pkg.version);
  assert.equal(manifest.kind, 'native_suite');
  assert.equal(manifest.entry, 'src/index.html');
  assert.equal(manifest.settingsEntry, 'src/index.html#settings');
  assert.equal(manifest.permissionTier, 'full_computer_access');
  assert.equal(manifest.optInGlassTheme, true);
  assert.ok(Array.isArray(manifest.requiredSecrets));
  assert.ok(Array.isArray(manifest.requiredConnectors));
  const permIds = new Set(manifest.permissions.map(p => p.id));
  for (const id of ['screen-recording', 'accessibility', 'browser-bridge']) {
    assert.ok(permIds.has(id), `Missing permission ${id}`);
  }
  for (const cap of ['files', 'computer', 'computer.fs', 'computer.process', 'fs.pick', 'theme']) {
    assert.ok(manifest.capabilities.includes(cap), `Missing capability ${cap}`);
  }
  for (const rel of [manifest.icon, manifest.entry, manifest.adapter, manifest.preload, manifest.setupSteps]) {
    assert.ok(fs.existsSync(path.join(root, rel)), `Manifest referenced file missing: ${rel}`);
  }
  assert.ok(pkg.build.files.includes('matiq-app.json'), 'package.json build.files must include matiq-app.json');
});

test('repository contains zero leftover CopyCat strings', () => {
  let matches = '';
  try {
    matches = execFileSync('git', ['grep', '-ni', 'copycat', '--', ':!test/factory-app-manifest.test.cjs'], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
  } catch (err) {
    if (err.status !== 1) throw err;
  }
  assert.equal(matches, '', `Found leftover CopyCat strings:\n${matches}`);
});

test('UI uses official matiq-brand-identity assets, calibrated Dark+Light Liquid Glass tokens, and full walkthrough/editor/export/bridge/settings controls', () => {
  const html = fs.readFileSync(path.join(root, 'src/index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'src/style.css'), 'utf8');
  const appJs = fs.readFileSync(path.join(root, 'src/app.js'), 'utf8');

  assert.equal(html.includes('@matiq-solutions/shell/assets/'), false, 'Legacy @matiq-solutions/shell branding must be replaced');
  for (const asset of ['matiq-wordmark-dark.png', 'matiq-wordmark-dark@2x.png', 'matiq-wordmark-light.png', 'matiq-wordmark-light@2x.png', 'app-icon.svg']) {
    assert.ok(fs.existsSync(path.join(root, 'src/assets', asset)), `Missing official brand asset: ${asset}`);
  }
  for (const id of ['new-record', 'library', 'editor', 'settings', 'settings-summary', 'review-setup', 'bridge-enable', 'bridge-install', 'export-format', 'export', 'screenshot', 'annotation', 'apply-region']) {
    assert.ok(html.includes(`id="${id}"`), `Missing full functionality control #${id}`);
  }
  for (const token of ['--mq-bg-0: #131a2a', '--mq-bg-0: #ffffff', '--mq-glass-filter:', '--mq-glass-sheen:', '--mq-glass-edge:', 'data-theme="dark"', 'data-theme="light"']) {
    assert.ok(css.includes(token), `Missing calibrated Liquid Glass CSS token: ${token}`);
  }
  for (const hook of ['matiq:open-settings', 'matiq:navigate', 'matiq:theme', 'window.matiqFactoryApp']) {
    assert.ok(appJs.includes(hook), `Missing Factory Apps host hook: ${hook}`);
  }
});
