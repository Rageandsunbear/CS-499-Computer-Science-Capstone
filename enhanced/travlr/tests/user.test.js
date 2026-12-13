const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../app_api/models/user');

jest.setTimeout(20000);

describe('User password handling', () => {
    test('new passwords use scrypt and validate correctly', async () => {
        const user = new User({ name: 'A', email: 'a@b.co' });
        await user.setPassword('correct horse battery');
        expect(user.algo).toBe('scrypt');
        expect(await user.validPassword('correct horse battery')).toBe(true);
        expect(await user.validPassword('wrong password here')).toBe(false);
        expect(user.needsRehash()).toBe(false);
    });

    test('same password produces different hashes (unique salts)', async () => {
        const a = new User({ name: 'A', email: 'a@b.co' });
        const b = new User({ name: 'B', email: 'b@b.co' });
        await a.setPassword('correct horse battery');
        await b.setPassword('correct horse battery');
        expect(a.hash).not.toBe(b.hash);
    });

    test('legacy PBKDF2 accounts still validate and are flagged for upgrade', async () => {
        const salt = crypto.randomBytes(16).toString('hex');
        const hash = crypto.pbkdf2Sync('oldpassword123', salt, 1000, 64, 'sha512').toString('hex');
        const user = new User({ name: 'Old', email: 'old@b.co', salt, hash }); // algo defaults to pbkdf2
        expect(await user.validPassword('oldpassword123')).toBe(true);
        expect(await user.validPassword('nope')).toBe(false);
        expect(user.needsRehash()).toBe(true);
    });

    test('JWT is HS256 and expires', () => {
        const user = new User({ name: 'A', email: 'a@b.co' });
        const decoded = jwt.decode(user.generateJWT(), { complete: true });
        expect(decoded.header.alg).toBe('HS256');
        expect(decoded.payload.exp).toBeGreaterThan(decoded.payload.iat);
        expect(decoded.payload).not.toHaveProperty('hash');
    });
});
