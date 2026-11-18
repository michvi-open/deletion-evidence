'use strict';

// Regression checks for dataset 0.1.1 and every artefact derived from it
// (examples/positive, examples/flagship, reference-app demos):
//   - a DER is not recorded before its execution, and execution is not before
//     the request;
//   - a VER is not created or recorded before the parent DER it pins
//     (spec/hashing.md: linked_record_hash is the parent's hash "at the moment
//     the VER was created");
//   - every VER links to its parent by record_id and hash, and every stored
//     record_hash matches the record's content;
//   - record IDs are unique, and corrected records carry the "-c1" suffix.
// Dataset generation must also be reproducible from dataset/generate.js.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const { computeRecordHash, verifyLink } = require('../packages/js/src/hash');

const ROOT = path.join(__dirname, '..');
const DATASET_DIR = path.join(ROOT, 'dataset');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(DATASET_DIR, 'manifest.json'), 'utf8'));
const readJSON = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const ms = (s) => Date.parse(s);

function derChronologyErrors(der) {
  const errors = [];
  const requested = ms(der.request_context.requested_at);
  const recorded = ms(der.evidence_metadata.recorded_at);
  const created = ms(der.timestamp);
  const executedAt = der.execution.executed_at;
  if (executedAt !== null && executedAt !== undefined) {
    const executed = ms(executedAt);
    if (recorded < executed) errors.push('recorded_at is before executed_at');
    if (created < executed) errors.push('timestamp is before executed_at');
    if (executed < requested) errors.push('executed_at is before requested_at');
  }
  if (recorded < requested) errors.push('recorded_at is before requested_at');
  return errors;
}

async function chainErrors(der, ver) {
  const errors = [];
  if (ms(ver.timestamp) < ms(der.timestamp)) errors.push('VER timestamp is before the parent DER timestamp');
  if (ms(ver.evidence_metadata.recorded_at) < ms(der.evidence_metadata.recorded_at)) errors.push('VER recorded_at is before the parent DER recorded_at');
  if (ver.linked_record_id !== der.record_id) errors.push('linked_record_id does not name the parent');
  if (!(await verifyLink(der, ver)).linked) errors.push('verifyLink reports not linked');
  return errors;
}

async function hashErrors(record) {
  return (await computeRecordHash(record)) === record.evidence_metadata.record_hash ? [] : ['stored record_hash does not match content'];
}

function datasetChains() {
  return MANIFEST.scenarios.map((s) => ({
    label: s.scenario_id,
    der: readJSON(path.join(DATASET_DIR, s.der_file)),
    ver: s.has_ver ? readJSON(path.join(DATASET_DIR, s.ver_file)) : null,
  }));
}

function derivedChains() {
  const chains = [];
  for (const dir of ['positive', 'flagship']) {
    const d = path.join(ROOT, 'examples', dir);
    chains.push({ label: `examples/${dir}`, der: readJSON(path.join(d, 'der.json')), ver: fs.existsSync(path.join(d, 'ver.json')) ? readJSON(path.join(d, 'ver.json')) : null });
  }
  for (const demo of require('../reference-app/demos.embedded.js')) {
    chains.push({ label: `demo ${demo.label}`, der: demo.der, ver: demo.ver || null });
  }
  return chains;
}

for (const [name, getChains] of [['dataset', datasetChains], ['examples and demos', derivedChains]]) {
  test(`${name}: no DER is recorded before its execution or its request`, () => {
    const failures = [];
    for (const c of getChains()) for (const e of derChronologyErrors(c.der)) failures.push(`${c.label} ${c.der.record_id}: ${e}`);
    assert.deepEqual(failures, []);
  });

  test(`${name}: every VER is dated on or after its parent DER and links to it by ID and hash`, async () => {
    const failures = [];
    let checked = 0;
    for (const c of getChains()) {
      if (!c.ver) continue;
      checked++;
      for (const e of await chainErrors(c.der, c.ver)) failures.push(`${c.label} ${c.ver.record_id}: ${e}`);
    }
    assert.ok(checked > 0, 'at least one chain was checked');
    assert.deepEqual(failures, []);
  });

  test(`${name}: every stored record_hash matches the record content`, async () => {
    const failures = [];
    for (const c of getChains()) {
      for (const r of [c.der, c.ver].filter(Boolean)) for (const e of await hashErrors(r)) failures.push(`${c.label} ${r.record_id}: ${e}`);
    }
    assert.deepEqual(failures, []);
  });
}

test('dataset: record IDs are unique and the manifest matches the files', () => {
  const seen = new Set();
  for (const s of MANIFEST.scenarios) {
    const der = readJSON(path.join(DATASET_DIR, s.der_file));
    assert.equal(der.record_id, s.der_record_id, s.scenario_id);
    assert.ok(!seen.has(der.record_id), `duplicate ${der.record_id}`);
    seen.add(der.record_id);
    if (s.has_ver) {
      const ver = readJSON(path.join(DATASET_DIR, s.ver_file));
      assert.equal(ver.record_id, s.ver_record_id, s.scenario_id);
      assert.ok(!seen.has(ver.record_id), `duplicate ${ver.record_id}`);
      seen.add(ver.record_id);
    }
  }
});

test('dataset: version 0.1.1 with corrected records marked by the "-c1" suffix', () => {
  assert.equal(MANIFEST.dataset_version, '0.1.1');
  const der = MANIFEST.scenarios.filter((s) => s.der_record_id.endsWith('-c1')).length;
  const ver = MANIFEST.scenarios.filter((s) => s.has_ver && s.ver_record_id.endsWith('-c1')).length;
  assert.equal(MANIFEST.corrected_records.der, der);
  assert.equal(MANIFEST.corrected_records.ver, ver);
  // A corrected VER keeps its scenario; a VER of a corrected DER is itself corrected.
  for (const s of MANIFEST.scenarios) {
    if (s.has_ver && s.der_record_id.endsWith('-c1')) assert.ok(s.ver_record_id.endsWith('-c1'), s.scenario_id);
  }
});

test('dataset: regenerating from dataset/generate.js reproduces the committed files byte for byte', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'der-dataset-'));
  try {
    fs.mkdirSync(path.join(tmp, 'dataset'), { recursive: true });
    fs.copyFileSync(path.join(DATASET_DIR, 'generate.js'), path.join(tmp, 'dataset', 'generate.js'));
    fs.cpSync(path.join(ROOT, 'packages', 'js', 'src'), path.join(tmp, 'packages', 'js', 'src'), { recursive: true });
    fs.cpSync(path.join(ROOT, 'schema'), path.join(tmp, 'schema'), { recursive: true });
    execFileSync(process.execPath, [path.join(tmp, 'dataset', 'generate.js')], { cwd: tmp, stdio: 'ignore' });
    const list = (dir) => fs.readdirSync(dir).sort();
    for (const sub of ['scenarios', 'invalid']) {
      const committed = list(path.join(DATASET_DIR, sub));
      assert.deepEqual(list(path.join(tmp, 'dataset', sub)), committed, `${sub}: same file list`);
      for (const f of committed) {
        assert.ok(fs.readFileSync(path.join(tmp, 'dataset', sub, f)).equals(fs.readFileSync(path.join(DATASET_DIR, sub, f))), `${sub}/${f} differs`);
      }
    }
    assert.ok(fs.readFileSync(path.join(tmp, 'dataset', 'manifest.json')).equals(fs.readFileSync(path.join(DATASET_DIR, 'manifest.json'))), 'manifest.json differs');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
