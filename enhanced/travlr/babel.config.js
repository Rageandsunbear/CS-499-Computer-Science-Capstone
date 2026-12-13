// Used only by Jest, so it can load ESM-only dependencies (e.g. htmlparser2 12 via sanitize-html).
module.exports = { presets: [['@babel/preset-env', { targets: { node: 'current' } }]] };
