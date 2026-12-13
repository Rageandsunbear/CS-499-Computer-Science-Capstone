const mongoose = require('mongoose');
const crypto = require('crypto');
const { promisify } = require('util');
const jwt = require('jsonwebtoken');
const config = require('../config');

const scrypt = promisify(crypto.scrypt);

// scrypt is memory-hard, which makes offline GPU cracking far more expensive than
// the original 1,000-round PBKDF2. Parameters follow OWASP guidance (N=2^16, r=8, p=2).
const SCRYPT = { N: 2 ** 16, r: 8, p: 2, maxmem: 128 * 1024 * 1024 };
const KEY_LENGTH = 64;
const LEGACY = { iterations: 1000, digest: 'sha512' }; // accounts created before the upgrade

const userSchema = new mongoose.Schema({
    email: { type: String, unique: true, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    hash: String,
    salt: String,
    // Records which algorithm produced the stored hash so old accounts keep working
    // and can be upgraded transparently at their next successful login.
    algo: { type: String, enum: ['pbkdf2', 'scrypt'], default: 'pbkdf2' }
});

const derive = async (password, salt, algo) => {
    if (algo === 'scrypt') {
        return scrypt(password, salt, KEY_LENGTH, SCRYPT);
    }
    return promisify(crypto.pbkdf2)(password, salt, LEGACY.iterations, KEY_LENGTH, LEGACY.digest);
};

// Constant-time comparison; length is checked first because timingSafeEqual throws on mismatch.
const safeEqualHex = (aHex, bHex) => {
    const a = Buffer.from(aHex || '', 'hex');
    const b = Buffer.from(bHex || '', 'hex');
    return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
};

userSchema.methods.setPassword = async function (password) {
    this.salt = crypto.randomBytes(16).toString('hex');
    this.algo = 'scrypt';
    this.hash = (await derive(password, this.salt, 'scrypt')).toString('hex');
};

userSchema.methods.validPassword = async function (password) {
    const candidate = (await derive(password, this.salt, this.algo)).toString('hex');
    return safeEqualHex(this.hash, candidate);
};

userSchema.methods.needsRehash = function () {
    return this.algo !== 'scrypt';
};

userSchema.methods.generateJWT = function () {
    return jwt.sign(
        { _id: this._id, email: this.email, name: this.name },
        config.jwtSecret,
        { algorithm: 'HS256', expiresIn: config.jwtExpiresIn }
    );
};

// Burns roughly the same CPU as a real check so response time does not reveal
// whether an email address exists.
userSchema.statics.burnPasswordCheck = function (password) {
    return derive(password, 'timing-equalizer-salt', 'scrypt').then(() => false);
};

const User = mongoose.models.users || mongoose.model('users', userSchema);
module.exports = User;
