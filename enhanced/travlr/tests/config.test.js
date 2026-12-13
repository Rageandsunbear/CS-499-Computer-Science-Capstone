const { loadConfig } = require('../app_api/config/env');

describe('loadConfig', () => {
    test('fails fast when JWT_SECRET is missing', () => {
        expect(() => loadConfig({})).toThrow(/JWT_SECRET/);
    });
    test('fails fast when JWT_SECRET is too short', () => {
        expect(() => loadConfig({ JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
    });
    test('applies defaults', () => {
        const cfg = loadConfig({ JWT_SECRET: 'x'.repeat(40) });
        expect(cfg.port).toBe(3000);
        expect(cfg.dbUri).toBe('mongodb://127.0.0.1/travlr');
        expect(Object.isFrozen(cfg)).toBe(true);
    });
});
