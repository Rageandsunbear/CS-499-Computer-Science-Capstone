const { rateLimit } = require('express-rate-limit');

const tooMany = { message: 'Too many requests, please try again later.' };

// Slows password guessing: 10 attempts per 15 minutes per IP.
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: tooMany
});

// Broad safety net for the rest of the API.
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: tooMany
});

module.exports = { loginLimiter, apiLimiter };
