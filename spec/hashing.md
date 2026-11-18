# Canonicalization & Hashing — Specification v0.1

Canonicalization method identifier: `der-ver-canonical-json-v0.1`

## What hashing does and does not prove

`record_hash` lets a reader check the **integrity of the evidence record** — that
its content has not changed since the hash was computed, and (for a VER) that it
refers by ID and hash to a specific parent DER.

`record_hash` is not a signature and does not show who produced a record: anyone
who can edit a record can recompute its hash. A match is meaningful only against a
hash obtained independently of the record, for example one retained separately.

`record_hash` does **not** independently prove that physical deletion occurred in
any external system.

## Canonicalization algorithm

Given a DER or VER record object:

1. Deep-clone the record.
2. Remove the `record_hash` field from `evidence_metadata` (it cannot be part of its
   own input).
3. Recursively sort all object keys in ascending order of their UTF-16 code
   units, which is how the reference implementation's JavaScript string
   comparison (`a < b`) orders them. This matches Unicode code-point order except
   where two keys first differ at a character above U+FFFF and a character in the
   range U+E000–U+FFFF; there, UTF-16 order puts the character above U+FFFF first.
   Array element order is preserved as-is — arrays are ordered data, not sorted.
4. Serialize with ECMAScript `JSON.stringify` (no indentation argument), as the
   reference implementation does. This gives:
   - no insignificant whitespace (no spaces after `:` or `,`, no line breaks),
   - strings escaped as `JSON.stringify` escapes them (for example, a lone
     surrogate becomes a `\uXXXX` escape),
   - numbers in `JSON.stringify` form (for example, `1.0` becomes `1`, `-0`
     becomes `0`, `1e21` becomes `1e+21`).
   The canonical string is UTF-8 encoded for hashing (see below).
5. The result is the **canonical string**.

## Hash computation

```
record_hash = lowercase_hex( SHA-256( UTF8-bytes( canonical_string ) ) )
```

`record_hash` is always a 64-character lowercase hexadecimal string
(`^[a-f0-9]{64}$`).

## Record linking (DER → VER)

A VER pins its parent by recording both:

- `linked_record_id` — the parent DER's `record_id`, and
- `linked_record_hash` — the parent DER's `record_hash` **at the moment the VER was
  created**.

To verify a chain, check all of the following:

1. The parent record's `record_type` is `DER`.
2. The VER's `linked_record_id` equals the parent DER's `record_id`.
3. Recompute the parent DER's `record_hash` using the algorithm above and compare it
   to the VER's `linked_record_hash`.

If any check fails, treat the chain as **broken** and flag it — do not silently
accept it. A hash mismatch means the parent DER has been altered since the VER was
created, or the VER is not genuinely linked to that DER. An ID or record-type
mismatch means the VER does not refer to that record.

## Test vectors

See `/tests/vectors/` for reproducible input/output pairs: a fixed DER object, its
canonical string, and its expected `record_hash`; and a fixed VER linked to it, with
its own canonical string and expected `record_hash`. Any conforming implementation
in any language must reproduce these exact hash values.

## Reference implementation

`/packages/js/src/canonicalize.js` and `/packages/js/src/hash.js` implement this
algorithm in JavaScript, usable in both Node.js (`crypto` module) and browsers
(`SubtleCrypto`, async).
