const sanitizeHtml = require('sanitize-html');

// Trip descriptions are rich text, so a small allow-list of formatting tags is kept.
// Scripts, event handlers, iframes and javascript: URLs are all stripped.
const OPTIONS = {
    allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'h3', 'h4'],
    allowedAttributes: {},
    disallowedTagsMode: 'discard'
};

const sanitizeDescription = (html) => sanitizeHtml(String(html ?? ''), OPTIONS).trim();

module.exports = { sanitizeDescription };
