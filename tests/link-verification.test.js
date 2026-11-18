'use strict';

// verifyLink must require the parent ID, the parent hash and a DER parent
// (spec/hashing.md, "Record linking"). Both implementations are checked:
// packages/js and the reference app's browser port.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const PKG = require('../packages/js/src/hash');
const APP = require('../reference-app/lib.js');

const load = (rel) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', rel), 'utf8'));
const clone = (v) => JSON.parse(JSON.stringify(v));

const IMPLS = [
  ['packages/js', PKG.verifyLink],
  ['reference-app/lib.js', APP.verifyLink],
];

for (const [name, verifyLink] of IMPLS) {
  test(`${name}: valid DER -> VER link is linked`, async () => {
    const der = load('examples/positive/der.json');
    const ver = load('examples/positive/ver.json');
    const result = await verifyLink(der, ver);
    assert.deepEqual(Object.keys(result).sort(), ['actual', 'expected', 'linked']);
    assert.equal(result.linked, true);
    assert.equal(result.expected, ver.linked_record_hash);
    assert.equal(result.actual, der.evidence_metadata.record_hash);
  });

  test(`${name}: matching hash but wrong linked_record_id is not linked`, async () => {
    const der = load('examples/positive/der.json');
    const ver = clone(load('examples/positive/ver.json'));
    ver.linked_record_id = 'der-99999';
    const result = await verifyLink(der, ver);
    assert.equal(result.expected, result.actual, 'precondition: hashes still match');
    assert.equal(result.linked, false);
  });

  test(`${name}: missing linked_record_id is not linked`, async () => {
    const der = load('examples/positive/der.json');
    const ver = clone(load('examples/positive/ver.json'));
    delete ver.linked_record_id;
    assert.equal((await verifyLink(der, ver)).linked, false);
  });

  test(`${name}: a parent that is not a DER is not linked, even with matching ID and hash`, async () => {
    const der = load('examples/positive/der.json');
    const notADer = clone(der);
    notADer.record_type = 'VER';
    const ver = clone(load('examples/positive/ver.json'));
    ver.linked_record_hash = await PKG.computeRecordHash(notADer); // pin the non-DER parent exactly
    const result = await verifyLink(notADer, ver);
    assert.equal(result.expected, result.actual, 'precondition: hashes match');
    assert.equal(ver.linked_record_id, notADer.record_id, 'precondition: IDs match');
    assert.equal(result.linked, false);
  });

  test(`${name}: parent altered after the VER was created is not linked`, async () => {
    const der = clone(load('examples/positive/der.json'));
    const ver = load('examples/positive/ver.json');
    der.data_scope.scope_description = 'Altered after the VER was recorded.';
    const result = await verifyLink(der, ver);
    assert.notEqual(result.expected, result.actual);
    assert.equal(result.linked, false);
  });

  test(`${name}: null or non-object VER is not linked`, async () => {
    const der = load('examples/positive/der.json');
    for (const ver of [null, undefined, 'der-00289', 42]) {
      assert.equal((await verifyLink(der, ver)).linked, false);
    }
  });
}
