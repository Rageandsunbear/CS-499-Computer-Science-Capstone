// Test-only configuration; real secrets are never used in tests.
process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long!!';
process.env.NODE_ENV = 'test';
process.env.CORS_ORIGIN = 'http://localhost:4200';
