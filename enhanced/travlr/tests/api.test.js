const request = require('supertest');
const jwt = require('jsonwebtoken');

// The service layer and user model are mocked, so these tests exercise routing, auth,
// validation, rate-limiting and error handling without a running MongoDB.
jest.mock('../app_api/services/tripService');
jest.mock('../app_api/models/db', () => ({ mongoose: {}, connect: jest.fn(), disconnect: jest.fn() }));

const tripService = require('../app_api/services/tripService');
const HttpError = require('../app_api/utils/httpError');
const User = require('../app_api/models/user');
const app = require('../app');

const token = (opts = {}) => jwt.sign({ email: 'a@b.co' }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h', ...opts });
const goodTrip = {
    code: 'GALR210214', name: 'Gale Reef', length: '4 nights / 5 days', start: '2021-02-14',
    resort: 'Emerald Bay', perPerson: '799.00', image: 'reef1.jpg', description: '<p>Nice</p>'
};

beforeEach(() => jest.resetAllMocks());

describe('GET /api/trips', () => {
    test('returns the list', async () => {
        tripService.listTrips.mockResolvedValue([{ code: 'A' }]);
        const res = await request(app).get('/api/trips');
        expect(res.status).toBe(200);
        expect(res.body).toEqual([{ code: 'A' }]);
    });
    test('database failure returns a generic 500 with no internals', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
        tripService.listTrips.mockRejectedValue(new Error('mongo exploded at host 10.0.0.5'));
        const res = await request(app).get('/api/trips');
        expect(res.status).toBe(500);
        expect(res.body).toEqual({ message: 'Internal server error' });
    });
});

describe('GET /api/trips/:tripCode', () => {
    test('returns one trip', async () => {
        tripService.findTripByCode.mockResolvedValue({ code: 'GALR210214' });
        const res = await request(app).get('/api/trips/GALR210214');
        expect(res.status).toBe(200);
        expect(res.body.code).toBe('GALR210214');
    });
    test('404 when missing', async () => {
        tripService.findTripByCode.mockRejectedValue(new HttpError(404, 'Trip X not found'));
        const res = await request(app).get('/api/trips/NOPE123');
        expect(res.status).toBe(404);
    });
    test('400 for a malformed code', async () => {
        const res = await request(app).get('/api/trips/' + encodeURIComponent('a b$'));
        expect(res.status).toBe(400);
        expect(tripService.findTripByCode).not.toHaveBeenCalled();
    });
});

describe('POST /api/trips', () => {
    test('401 without a token', async () => {
        const res = await request(app).post('/api/trips').send(goodTrip);
        expect(res.status).toBe(401);
        expect(tripService.createTrip).not.toHaveBeenCalled();
    });
    test('401 with a token signed using the wrong secret', async () => {
        const bad = jwt.sign({ a: 1 }, 'some-other-secret-value-that-is-long-enough!!');
        const res = await request(app).post('/api/trips').set('Authorization', `Bearer ${bad}`).send(goodTrip);
        expect(res.status).toBe(401);
    });
    test('401 with an expired token', async () => {
        const res = await request(app).post('/api/trips').set('Authorization', `Bearer ${token({ expiresIn: -10 })}`).send(goodTrip);
        expect(res.status).toBe(401);
    });
    test('400 with field errors for invalid input', async () => {
        const res = await request(app).post('/api/trips').set('Authorization', `Bearer ${token()}`).send({ ...goodTrip, perPerson: 'abc' });
        expect(res.status).toBe(400);
        expect(res.body.errors).toHaveProperty('perPerson');
    });
    test('201 and sanitized description on success', async () => {
        tripService.createTrip.mockImplementation(async (d) => d);
        const res = await request(app).post('/api/trips').set('Authorization', `Bearer ${token()}`)
            .send({ ...goodTrip, description: '<p>Hi</p><script>alert(1)</script>' });
        expect(res.status).toBe(201);
        expect(tripService.createTrip.mock.calls[0][0].description).toBe('<p>Hi</p>');
    });
    test('409 passes through for a duplicate code', async () => {
        tripService.createTrip.mockRejectedValue(new HttpError(409, 'exists'));
        const res = await request(app).post('/api/trips').set('Authorization', `Bearer ${token()}`).send(goodTrip);
        expect(res.status).toBe(409);
    });
    test('400 for malformed JSON', async () => {
        const res = await request(app).post('/api/trips').set('Authorization', `Bearer ${token()}`)
            .set('Content-Type', 'application/json').send('{bad json');
        expect(res.status).toBe(400);
    });
});

describe('PUT /api/trips/:tripCode', () => {
    test('200 on success', async () => {
        tripService.updateTrip.mockResolvedValue({ code: 'GALR210214' });
        const res = await request(app).put('/api/trips/GALR210214').set('Authorization', `Bearer ${token()}`).send(goodTrip);
        expect(res.status).toBe(200);
        expect(tripService.updateTrip.mock.calls[0][0]).toBe('GALR210214');
    });
    test('401 without a token', async () => {
        const res = await request(app).put('/api/trips/GALR210214').send(goodTrip);
        expect(res.status).toBe(401);
    });
});

describe('POST /api/register', () => {
    test('is no longer public', async () => {
        const res = await request(app).post('/api/register').send({ name: 'x', email: 'x@y.co', password: 'a-long-enough-password' });
        expect(res.status).toBe(401);
    });
});

describe('POST /api/login', () => {
    test('400 when credentials are objects (NoSQL injection attempt)', async () => {
        const res = await request(app).post('/api/login').send({ email: { $ne: null }, password: { $ne: null } });
        expect(res.status).toBe(400);
    });
    test('generic 401 for an unknown user', async () => {
        jest.spyOn(User, 'findOne').mockReturnValue({ exec: async () => null });
        jest.spyOn(User, 'burnPasswordCheck').mockResolvedValue(false);
        const res = await request(app).post('/api/login').send({ email: 'ghost@b.co', password: 'whatever12345' });
        expect(res.status).toBe(401);
        expect(res.body.message).toBe('Invalid email or password.');
    });
    test('wrong password gets the same message as an unknown user', async () => {
        const user = new User({ name: 'A', email: 'a@b.co' });
        await user.setPassword('correct horse battery');
        jest.spyOn(User, 'findOne').mockReturnValue({ exec: async () => user });
        const res = await request(app).post('/api/login').send({ email: 'a@b.co', password: 'wrong password!!' });
        expect(res.status).toBe(401);
        expect(res.body.message).toBe('Invalid email or password.');
    });
    test('200 with a token for valid credentials', async () => {
        const user = new User({ name: 'A', email: 'a@b.co' });
        await user.setPassword('correct horse battery');
        jest.spyOn(User, 'findOne').mockReturnValue({ exec: async () => user });
        const res = await request(app).post('/api/login').send({ email: 'a@b.co', password: 'correct horse battery' });
        expect(res.status).toBe(200);
        expect(jwt.verify(res.body.token, process.env.JWT_SECRET).email).toBe('a@b.co');
    });
    test('legacy accounts are upgraded to scrypt on login', async () => {
        const crypto = require('crypto');
        const salt = crypto.randomBytes(16).toString('hex');
        const hash = crypto.pbkdf2Sync('oldpassword123', salt, 1000, 64, 'sha512').toString('hex');
        const user = new User({ name: 'Old', email: 'old@b.co', salt, hash });
        user.save = jest.fn().mockResolvedValue(user);
        jest.spyOn(User, 'findOne').mockReturnValue({ exec: async () => user });
        const res = await request(app).post('/api/login').send({ email: 'old@b.co', password: 'oldpassword123' });
        expect(res.status).toBe(200);
        expect(user.algo).toBe('scrypt');
        expect(user.save).toHaveBeenCalled();
    });
});

describe('platform behavior', () => {
    test('unknown API route returns JSON 404', async () => {
        const res = await request(app).get('/api/nothing-here');
        expect(res.status).toBe(404);
        expect(res.body).toEqual({ message: 'Not found' });
    });
    test('sends security headers and hides X-Powered-By', async () => {
        const res = await request(app).get('/api/trips');
        expect(res.headers['x-powered-by']).toBeUndefined();
        expect(res.headers['x-content-type-options']).toBe('nosniff');
    });
    test('CORS only allows the configured origin', async () => {
        const res = await request(app).options('/api/trips');
        expect(res.status).toBe(204);
        expect(res.headers['access-control-allow-origin']).toBe('http://localhost:4200');
    });
});
