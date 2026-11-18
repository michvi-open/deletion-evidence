# Changelog

All notable changes to this project are documented here. Format loosely
follows [Keep a Changelog](https://keepachangelog.com/).

## [0.1.1] — Unreleased (release candidate)

### Security

- Reference app: validation error paths and messages, which can contain key
  names and values from a pasted record, were inserted into the page without
  HTML escaping, so a crafted record could run script in the Validate and
  Chain tabs. All record-derived output is now escaped, a
  Content-Security-Policy restricts the page to its own scripts with no
  network access, and regression tests cover the fix. Pasting `null` into
  the Validate tab no longer throws an error.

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

### Documentation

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
