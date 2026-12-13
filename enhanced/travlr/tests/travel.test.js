const request = require('supertest');

jest.mock('../app_api/models/db', () => ({ mongoose: {}, connect: jest.fn(), disconnect: jest.fn() }));
const app = require('../app');

afterEach(() => { jest.restoreAllMocks(); });

describe('GET /travel (server-rendered page)', () => {
    test('renders trips and strips scripts from descriptions', async () => {
        global.fetch = jest.fn().mockResolvedValue({
            ok: true,
            json: async () => [{ code: 'A1B2', name: 'Gale Reef', image: 'reef1.jpg', description: '<p>Nice</p><script>alert(1)</script>' }]
        });
        const res = await request(app).get('/travel');
        expect(res.status).toBe(200);
        expect(res.text).toContain('Gale Reef');
        expect(res.text).toContain('<p>Nice</p>');
        expect(res.text).not.toContain('<script>alert(1)');
    });

    test('shows a friendly message and 502 when the API is unreachable', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
        global.fetch = jest.fn().mockRejectedValue(new Error('connect ECONNREFUSED'));
        const res = await request(app).get('/travel');
        expect(res.status).toBe(502);
        expect(res.text).toContain('temporarily unavailable');
        expect(res.text).not.toContain('ECONNREFUSED');
    });
});

describe('website error page', () => {
    test('unknown page returns 404 without a stack trace', async () => {
        const res = await request(app).get('/definitely-not-a-page');
        expect(res.status).toBe(404);
        expect(res.text).not.toContain('at ');
    });
});
