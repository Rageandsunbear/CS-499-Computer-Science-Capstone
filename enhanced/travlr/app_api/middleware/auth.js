const jwt = require('jsonwebtoken');
const config = require('../config');
const HttpError = require('../utils/httpError');

/**
 * Requires "Authorization: Bearer <jwt>". The algorithm is pinned to HS256 so a
 * forged token cannot pick a weaker algorithm. Decoded claims go on req.auth.
 */
function authenticateJWT(req, res, next) {
    const header = req.headers.authorization;
    if (!header) {
        return next(new HttpError(401, 'Authorization header required'));
    }
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
        return next(new HttpError(401, 'Authorization header must be "Bearer <token>"'));
    }
    try {
        req.auth = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
        return next();
    } catch (err) {
        return next(new HttpError(401, 'Invalid or expired token'));
    }
}

module.exports = { authenticateJWT };
