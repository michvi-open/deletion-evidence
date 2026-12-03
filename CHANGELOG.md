# Changelog

All notable changes to this project are documented here. Format loosely
follows [Keep a Changelog](https://keepachangelog.com/).

## [0.1.5]

### Changed

- `LICENSE`: the copyright line now names Shikhar Jha, in place of
  "Michvi LLP". The Apache 2.0 and CC0 1.0 licence terms are unchanged, and
  permissions granted under earlier versions are not affected.
- `README.md`: the attribution now reads "Deletion Evidence Record is an
  independent open-source project initiated and maintained by Shikhar Jha,
  with institutional support from MICHVI LLP."
- `README.md`: the institution is referred to as "MICHVI LLP" throughout. The
  quoted reference-app notice ("Records are not transmitted or stored by
  Michvi.") is reproduced as the app shows it.

### Release metadata

- `packages/js` is version 0.1.5.
- 0.1.4 was tagged but not published as a release; its changes, listed below,
  are included in 0.1.5.

No change to code, schemas, specification, dataset, records or hashes.

## [0.1.4]

### Changed

- `README.md`: the overview sentence on parent linking now says that a later
  change to the parent shows up as a mismatch against the pinned hash, in line
  with the qualified wording elsewhere in the README and the specification.
- `README.md`: the npm note now says the package is marked `"private": true`,
  instead of pointing to `RELEASE_NOTES_v0.1.0.md`. That file is kept
  unchanged as a historical record.

### Release metadata

- `packages/js` is version 0.1.4.

No change to code, schemas, specification, dataset, records or hashes.

## [0.1.3]

### Changed

- Security reports (`SECURITY.md`) and conduct reports (`CODE_OF_CONDUCT.md`)
  now go to `opensource@michvi.com`, replacing `contact@michvi.com`.

### Release metadata

- `packages/js` is version 0.1.3.
- 0.1.2 was tagged but not published as a release; its changes, listed below,
  are included in 0.1.3.

No change to code, schemas, specification, dataset, records or hashes.

## [0.1.2]

Correctness, dataset and documentation release. The record schemas and
`schema_version` (0.1.0), the specification version, and the
canonicalization and hash rules are unchanged. Existing record hashes are
unchanged except for the corrected dataset records listed below.

### Fixed

- `verifyLink` (package and reference app) reported `linked: true` whenever
  the VER's `linked_record_hash` matched the recomputed parent hash, even if
  `linked_record_id` named a different record or the parent was not a DER.
  It now also requires `linked_record_id` to equal the parent's `record_id`
  and the parent's `record_type` to be `DER`. The return shape
  (`linked`, `expected`, `actual`) is unchanged.
- `spec/hashing.md` ("Record linking"), the README and the flagship
  walkthrough now list all three link checks; the verification steps
  previously described the hash comparison only.

### Dataset 0.1.1

- `dataset/generate.js` drew some timestamps independently of the ones they
  depend on. In dataset 0.1.0, 4 DERs (`der-00037`, `der-00086`, `der-00198`,
  `der-00304`) were recorded before their own `executed_at`, and 176 of 183
  VERs had a `timestamp` or `evidence_metadata.recorded_at` earlier than their
  parent DER's, although a VER pins the parent's hash at the moment it is
  created. The generator now reflects such a drawn time to the same distance
  on the correct side of the time it depends on; it draws the same
  pseudo-random values as before, so the other 323 records are byte-for-byte
  unchanged.
- The 180 corrected records have new record IDs with the suffix `-c1` and new
  `record_hash` values, and each VER's `linked_record_id` and
  `linked_record_hash` point at its corrected parent. No 0.1.0 record ID is
  reused for different content. The manifest now carries `dataset_version`
  (`0.1.1`) and a count of corrected records.
- Regenerated from the corrected dataset: `examples/positive/ver.json`,
  `examples/flagship/ver.json`, `examples/flagship/WALKTHROUGH.md` and
  `reference-app/demos.embedded.js`. Invalid fixtures, test vectors and all
  example DERs are unchanged.
- New `tests/dataset-chronology.test.js` checks the dataset, the examples and
  the demos for these chronology and linkage defects, and that the dataset is
  reproduced by its generator.
- Not changed: one COMPLETE DER (`der-00189`) has `legal_hold: true`. The
  schema describes `legal_hold` as applying to "any part of the scoped data",
  and that record also declares a residual copy under a retention exception,
  so the combination is not treated as invalid.
- Dataset 0.1.0 should not be used as a conformance reference; copies already
  distributed are unaffected by this change.

### Documentation

- `spec/hashing.md` step 3 said keys are sorted in "code-point" order. The
  reference implementation sorts by JavaScript string comparison, i.e. by
  UTF-16 code units, which differs from code-point order only for some keys
  containing characters above U+FFFF. Step 4 now says serialization is
  ECMAScript `JSON.stringify`. The text describes the existing behaviour; the
  canonicalization code, record format and all hashes are unchanged.

- `CODE_OF_CONDUCT.md`: added an attribution section, because its enforcement
  sentence is adapted from the Contributor Covenant, version 2.1.

- `LICENSE-CC0` scope paragraph: `dataset/generate.js` is code under
  `LICENSE` (Apache-2.0), as the README already stated; the paragraph says
  that permissions given for copies obtained under the earlier wording are
  not withdrawn. An unresolved status note was removed. Licence texts are
  unchanged.
- README, `spec/hashing.md`, `spec/deletion-evidence-record.md` and the
  flagship walkthrough no longer describe a matching hash as proof that a
  record is unaltered or "provably linked". A hash is not a signature:
  anyone who can edit a record can recompute it, so a match is meaningful
  only against a hash obtained independently.

### Release metadata

- `packages/js` is version 0.1.2.

## [0.1.1] — 2026-11-17

### Security

- Reference app: validation error paths and messages, which can contain key
  names and values from a pasted record, were inserted into the page without
  HTML escaping, so a crafted record could run script in the Validate and
  Chain tabs. All record-derived output is now escaped, a
  Content-Security-Policy restricts the page to its own scripts with no
  network access, and regression tests cover the fix. Pasting `null` into
  the Validate tab no longer throws an error.

No change to the schemas, record format, canonicalization, hashing, the
dataset or the examples. Existing records and their `record_hash` values are
unaffected.

## [0.1.0]

### Added

- Initial DER (Deletion Evidence Record) and VER (Verification / Exception
  Record) JSON Schema v0.1, with closed vocabularies for request type,
  execution status, and verification status.
- Deterministic canonicalization + SHA-256 hashing specification and
  reference implementation (`der-ver-canonical-json-v0.1`).
- Zero-dependency JS reference package (`packages/js`):
  `canonicalize`, `computeRecordHash`, `sealRecord`, `verifyLink`,
  `validateDER`, `validateVER`, `renderRecord`.
- 320-scenario synthetic dataset across 20 scenario families, 183 with
  linked VER records, plus 12 deliberately invalid fixtures for validator
  testing (`dataset/`).
- Curated `examples/positive`, `examples/negative`, `examples/flagship`.
- Static, browser-only reference app with 5 screens (`reference-app/`).
- 50-test suite covering schema validity, hash determinism, tamper
  detection, closed-vocabulary rejection, malformed/missing fields, and
  reference-app/package parity (`tests/`).
- Project documentation: README, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT,
  this file, and release notes.

### Known limitations at this version

- The JavaScript package remains private and is not published to npm.
- No independent security review is claimed for v0.1.0.
