const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');

const main = fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8');
const storage = main.slice(main.indexOf('function readJson('), main.indexOf('// ---------- encrypted secrets'));

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'anideck-shared-profile-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'store.json');
  const open = (io = fs) => vm.runInNewContext(storage + ';({ getStore, updateStore })', {
    fs: io, path, crypto, STORE_FILE: () => file,
  });
  return { dir, file, open };
}

test('each settings write preserves keys saved after the window opened', t => {
  const { open } = fixture(t);
  const first = open();
  const second = open();
  assert.equal(first.getStore().jellyfin, undefined);
  assert.equal(second.getStore().jellyfin, undefined);

  first.updateStore(settings => {
    settings.jellyfin = { server: 'https://fixture.invalid', userId: 'fixture' };
  });
  second.updateStore(settings => { settings.windowMaximized = true; });

  assert.equal(first.getStore().windowMaximized, true);
  assert.equal(second.getStore().jellyfin.server, 'https://fixture.invalid');
  first.updateStore(settings => { delete settings.jellyfin; });
  assert.equal(second.getStore().jellyfin, undefined);
  assert.equal(second.getStore().windowMaximized, true);
});

test('a failed atomic replacement keeps the existing settings and removes the temporary file', t => {
  const { dir, file, open } = fixture(t);
  open().updateStore(settings => { settings.jellyfin = { userId: 'fixture' }; });
  const before = fs.readFileSync(file, 'utf8');
  const failing = open({ ...fs, renameSync() { throw Error('Fixture rename failure'); } });

  assert.throws(() => failing.updateStore(settings => { settings.windowMaximized = true; }), /Fixture rename failure/);
  assert.equal(fs.readFileSync(file, 'utf8'), before);
  assert.deepEqual(fs.readdirSync(dir), ['store.json']);
});
