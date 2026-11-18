/**
 * reference-app/html.js
 *
 * DOM-free HTML-string helpers for the reference app. Every value that can
 * originate from a pasted, loaded or generated record (validator paths contain
 * attacker-chosen JSON key names; messages repeat them) MUST pass through
 * escapeHtml before being placed in an innerHTML template.
 *
 * Loadable two ways:
 *   - <script src="html.js"></script>  -> exposes window.DER_HTML
 *   - require('./html.js') in Node     -> module.exports (used by tests)
 */
(function (global) {
  'use strict';

  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  /** Escapes text for use in HTML element content and quoted attribute values. */
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);
  }

  function validityBadge(result) {
    if (result.valid) return '<span class="badge ok">VALID</span>';
    const n = result.errors.length;
    return '<span class="badge bad">INVALID (' + n + ' error' + (n === 1 ? '' : 's') + ')</span>';
  }

  function errorList(result) {
    if (result.valid) return '';
    return '<ul class="error-list">' +
      result.errors.map((e) => '<li><code>' + escapeHtml(e.path) + '</code> — ' + escapeHtml(e.message) + '</li>').join('') +
      '</ul>';
  }

  /** @param {Array<{value: string, label: string}>} options */
  function optionsHtml(options, placeholder) {
    const first = placeholder ? '<option value="">' + escapeHtml(placeholder) + '</option>' : '';
    return first + options.map((o) => '<option value="' + escapeHtml(o.value) + '">' + escapeHtml(o.label) + '</option>').join('');
  }

  const DER_HTML = { escapeHtml, validityBadge, errorList, optionsHtml };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DER_HTML;
  } else {
    global.DER_HTML = DER_HTML;
  }
})(typeof window !== 'undefined' ? window : globalThis);
