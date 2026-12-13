/**
 * Central, validated configuration.
 * Fails fast at startup if a required secret is missing or weak, instead of
 * failing later inside jwt.sign() on the first login.
 */
require('dotenv').config({ quiet: true });

const MIN_SECRET_LENGTH = 32;

function loadConfig(env = process.env) {
    const jwtSecret = env.JWT_SECRET;
    if (!jwtSecret || jwtSecret.length < MIN_SECRET_LENGTH) {
        throw new Error(
            `JWT_SECRET must be set and at least ${MIN_SECRET_LENGTH} characters long. ` +
            'See .env.example.'
        );
    }

    const host = env.DB_HOST || '127.0.0.1';
    const dbName = env.DB_NAME || 'travlr';

    return Object.freeze({
        env: env.NODE_ENV || 'development',
        port: parseInt(env.PORT, 10) || 3000,
        jwtSecret,
        jwtExpiresIn: env.JWT_EXPIRES_IN || '1h',
        // DB_URI wins if supplied (e.g. Atlas or an authenticated local server)
        dbUri: env.DB_URI || `mongodb://${host}/${dbName}`,
        corsOrigin: env.CORS_ORIGIN || 'http://localhost:4200',
        // Base URL the server-rendered site uses to reach the API
        apiBaseUrl: env.API_BASE_URL || `http://localhost:${parseInt(env.PORT, 10) || 3000}/api`
    });
}

module.exports = { loadConfig, MIN_SECRET_LENGTH };
