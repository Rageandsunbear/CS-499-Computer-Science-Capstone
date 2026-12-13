// Singleton config used by the application. Tests call loadConfig() directly.
const { loadConfig } = require('./env');
module.exports = loadConfig();
