const HttpError = require('../utils/httpError');
const { sanitizeDescription } = require('../utils/sanitize');

const CODE_PATTERN = /^[A-Za-z0-9_-]{3,30}$/;
const MAX = { name: 100, length: 50, resort: 100, perPerson: 12, image: 100, description: 5000 };
const MONEY_PATTERN = /^\d{1,7}(\.\d{1,2})?$/;
const IMAGE_PATTERN = /^[\w.-]+\.(jpg|jpeg|png|gif|webp)$/i;

/**
 * Validates and normalizes a trip payload. Only known fields are copied
 * (so extra fields cannot be injected) and the description is sanitized.
 * Returns { value, errors }.
 */
function validateTripBody(body = {}) {
    const errors = {};
    const value = {};
    const str = (key) => (typeof body[key] === 'string' ? body[key].trim() : '');

    const code = str('code');
    if (!CODE_PATTERN.test(code)) errors.code = 'Code must be 3-30 letters, numbers, "-" or "_"';
    else value.code = code;

    for (const key of ['name', 'length', 'resort']) {
        const v = str(key);
        if (!v) errors[key] = `${key} is required`;
        else if (v.length > MAX[key]) errors[key] = `${key} must be at most ${MAX[key]} characters`;
        else value[key] = v;
    }

    const start = new Date(body.start);
    if (!body.start || Number.isNaN(start.getTime())) errors.start = 'start must be a valid date';
    else value.start = start;

    const price = str('perPerson');
    if (!MONEY_PATTERN.test(price)) errors.perPerson = 'perPerson must be a price such as 799.00';
    else value.perPerson = price;

    const image = str('image');
    if (!IMAGE_PATTERN.test(image)) errors.image = 'image must be a file name such as reef1.jpg';
    else value.image = image;

    const description = sanitizeDescription(body.description);
    if (!description) errors.description = 'description is required';
    else if (description.length > MAX.description) errors.description = `description must be at most ${MAX.description} characters`;
    else value.description = description;

    return { value, errors };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 12;
const MAX_PASSWORD = 128; // cap protects the hash function from huge inputs

function validateRegistration(body = {}) {
    const errors = {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || name.length > 100) errors.name = 'name is required (max 100 characters)';
    if (!EMAIL_PATTERN.test(email) || email.length > 254) errors.email = 'a valid email is required';
    if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
        errors.password = `password must be ${MIN_PASSWORD}-${MAX_PASSWORD} characters`;
    }
    return { value: { name, email, password }, errors };
}

// Express middleware factory: stores the cleaned payload on req.validated.
const validateWith = (validator) => (req, res, next) => {
    const { value, errors } = validator(req.body);
    if (Object.keys(errors).length) {
        return next(new HttpError(400, 'Validation failed', errors));
    }
    req.validated = value;
    return next();
};

module.exports = {
    validateTripBody,
    validateRegistration,
    validateTrip: validateWith(validateTripBody),
    validateRegister: validateWith(validateRegistration)
};
