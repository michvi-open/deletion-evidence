'use strict';

// Regression tests for HTML injection in the reference app (audit finding D1).
// Validator error paths contain attacker-chosen JSON key names, so every
// record-derived value must be escaped before it reaches innerHTML.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const DER_LIB = require('../reference-app/lib.js');
const DER_HTML = require('../reference-app/html.js');
const SCHEMAS = require('../reference-app/schemas.embedded.js');

const APP_DIR = path.join(__dirname, '..', 'reference-app');
const { payloads } = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'xss-payloads.json'), 'utf8'));
const positiveDER = () => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'examples', 'positive', 'der.json'), 'utf8'));

// The only markup errorList may emit is its own fixed template.
const TEMPLATE_TAGS = /<\/?(ul class="error-list"|ul|li|code)>/g;
function assertNoUserMarkup(html, payload) {
  assert.ok(!html.includes(payload) || !/[<>"']/.test(payload), 'raw payload must not appear: ' + payload);
  assert.ok(!/[<>]/.test(html.replace(TEMPLATE_TAGS, '')), 'unexpected markup in: ' + html);
}

test('escapeHtml escapes &, <, >, double and single quotes', () => {
  assert.equal(DER_HTML.escapeHtml(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;');
  assert.equal(DER_HTML.escapeHtml(42), '42');
});

for (const payload of payloads) {
  test('errorList escapes an attacker-chosen unknown key: ' + JSON.stringify(payload), () => {
    DER_LIB.setSchemas(SCHEMAS);
    const der = positiveDER();
    der[payload] = 1;
    der.data_scope[payload] = payload;
    const result = DER_LIB.validateDER(der);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.path.includes(payload)), 'probe must reach the error path');
    assertNoUserMarkup(DER_HTML.errorList(result), payload);
  });

  test('errorList escapes attacker-chosen values echoed in messages: ' + JSON.stringify(payload), () => {
    DER_LIB.setSchemas(SCHEMAS);
    const der = positiveDER();
    der.record_type = payload;
    der.execution.execution_status = payload;
    assertNoUserMarkup(DER_HTML.errorList(DER_LIB.validateDER(der)), payload);
  });

  test('optionsHtml escapes option values and labels: ' + JSON.stringify(payload), () => {
    const html = DER_HTML.optionsHtml([{ value: payload, label: payload }], payload);
    assert.ok(!/<(?!\/?option[ >])/.test(html), 'only <option> markup expected: ' + html);
    assert.ok(!html.includes('"' + payload), 'attribute must not be broken out of');
  });
}

test('app.js: every template interpolation is escaped or renderer-owned', () => {
  const src = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8');
  // Allowed: escaped values, helper-built fragments, constant badge ternaries,
  // the internal tab selector, and the label that optionsHtml escapes.
  const allowed = [
    /^escapeHtml\(/, /^validityBadge\(/, /^errorList\(/, /^linkInfo$/,
    /^link\.linked \? '<span class="badge (ok|bad)">[^'<>]*<\/span>' : '<span class="badge bad">[^'<>]*<\/span>'$/,
    /^name$/, /^d\.(label|family)$/, /^d\.ver \? ', has VER' : ''$/,
  ];
  const expressions = [...src.matchAll(/\$\{([^}]*(?:\}[^`$]*?)?)\}/g)].map((m) => m[1].trim());
  assert.ok(expressions.length > 10, 'interpolations were found');
  for (const expr of expressions) {
    assert.ok(allowed.some((re) => re.test(expr)), 'unreviewed interpolation in app.js: ${' + expr + '}');
  }
  assert.ok(!/function escapeHtml/.test(src), 'app.js must use the shared, tested escapeHtml');
});

test('index.html: CSP forbids inline/remote script and network access; html.js loads before app.js', () => {
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  const csp = /<meta http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html);
  assert.ok(csp, 'CSP meta tag present');
  const directives = Object.fromEntries(csp[1].split(';').map((d) => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
  assert.deepEqual(directives['default-src'], ["'none'"]);
  assert.deepEqual(directives['script-src'], ["'self'"]);
  assert.deepEqual(directives['connect-src'], ["'none'"]);
  assert.deepEqual(directives['object-src'], ["'none'"]);
  assert.deepEqual(directives['base-uri'], ["'none'"]);
  assert.ok(!/<script(?![^>]*\ssrc=)/.test(html), 'no inline <script> blocks');
  assert.ok(!/\son[a-z]+\s*=/i.test(html), 'no inline event-handler attributes');
  assert.ok(!/(src|href)="(https?:)?\/\//i.test(html), 'no remote resources');
  const order = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(order.indexOf('html.js') > -1 && order.indexOf('html.js') < order.indexOf('app.js'));
});
