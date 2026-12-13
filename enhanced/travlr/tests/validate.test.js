const { validateTripBody, validateRegistration } = require('../app_api/middleware/validate');
const { sanitizeDescription } = require('../app_api/utils/sanitize');

const goodTrip = {
    code: 'GALR210214', name: 'Gale Reef', length: '4 nights / 5 days', start: '2021-02-14',
    resort: 'Emerald Bay, 3 stars', perPerson: '799.00', image: 'reef1.jpg', description: '<p>Nice</p>'
};

describe('validateTripBody', () => {
    test('accepts a valid trip and returns only known fields', () => {
        const { value, errors } = validateTripBody({ ...goodTrip, isAdmin: true });
        expect(errors).toEqual({});
        expect(value).not.toHaveProperty('isAdmin');
        expect(value.start).toBeInstanceOf(Date);
    });

    test.each([
        ['code', 'bad code!'],
        ['perPerson', 'free'],
        ['image', '../../etc/passwd'],
        ['start', 'not-a-date'],
        ['name', ''],
    ])('rejects invalid %s', (field, bad) => {
        const { errors } = validateTripBody({ ...goodTrip, [field]: bad });
        expect(errors).toHaveProperty(field);
    });

    test('rejects non-string values such as objects', () => {
        const { errors } = validateTripBody({ ...goodTrip, name: { $gt: '' } });
        expect(errors).toHaveProperty('name');
    });

    test('strips script tags from the description', () => {
        const { value } = validateTripBody({ ...goodTrip, description: '<p>Hi</p><script>alert(1)</script><img src=x onerror=alert(1)>' });
        expect(value.description).toBe('<p>Hi</p>');
    });

    test('rejects a description that is empty after sanitizing', () => {
        const { errors } = validateTripBody({ ...goodTrip, description: '<script>x</script>' });
        expect(errors).toHaveProperty('description');
    });
});

describe('validateRegistration', () => {
    test('requires a 12+ character password and a valid email', () => {
        const { errors } = validateRegistration({ name: 'A', email: 'nope', password: 'short' });
        expect(errors).toHaveProperty('email');
        expect(errors).toHaveProperty('password');
    });
    test('accepts valid input', () => {
        const { errors } = validateRegistration({ name: 'Admin', email: 'a@b.co', password: 'correct horse battery' });
        expect(errors).toEqual({});
    });
});

describe('sanitizeDescription', () => {
    test('keeps allowed formatting and removes links and event handlers', () => {
        expect(sanitizeDescription('<p onclick="x()">Hello <strong>you</strong> <a href="javascript:alert(1)">go</a></p>'))
            .toBe('<p>Hello <strong>you</strong> go</p>');
    });
});
