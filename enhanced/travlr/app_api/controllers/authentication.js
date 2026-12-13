const passport = require('passport');
const User = require('../models/user');
const HttpError = require('../utils/httpError');
const asyncHandler = require('../utils/asyncHandler');

const DUPLICATE_KEY = 11000;

// POST /api/register - creates a staff account. Route requires an existing valid JWT,
// so the public can no longer self-register as an administrator.
const register = asyncHandler(async (req, res) => {
    const { name, email, password } = req.validated;
    const user = new User({ name, email });
    await user.setPassword(password);
    try {
        await user.save();
    } catch (err) {
        if (err.code === DUPLICATE_KEY) throw new HttpError(409, 'An account with that email already exists');
        throw err;
    }
    res.status(201).json({ message: 'Account created', user: { name: user.name, email: user.email } });
});

// POST /api/login - delegates credential checking to passport and returns a JWT
const login = (req, res, next) => {
    const { email, password } = req.body || {};
    // Reject non-string values so objects like {"$ne": null} never reach the database query.
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
        return next(new HttpError(400, 'Email and password are required'));
    }

    return passport.authenticate('local', { session: false }, async (err, user, info) => {
        if (err) return next(err);
        if (!user) return next(new HttpError(401, info?.message || 'Invalid email or password.'));
        try {
            // Transparently upgrade accounts still using the old PBKDF2 hash.
            if (user.needsRehash()) {
                await user.setPassword(password);
                await user.save();
            }
            return res.status(200).json({ token: user.generateJWT() });
        } catch (e) {
            return next(e);
        }
    })(req, res, next);
};

module.exports = { register, login };
