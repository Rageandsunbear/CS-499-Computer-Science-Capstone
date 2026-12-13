const HttpError = require('../utils/httpError');

// Unknown /api routes return JSON, not the HTML error page.
const apiNotFound = (req, res, next) => next(new HttpError(404, 'Not found'));

// Single place that turns errors into JSON responses. Internal details
// (stack traces, Mongoose internals) are logged but never sent to clients.
// eslint-disable-next-line no-unused-vars
const apiErrorHandler = (err, req, res, next) => {
    if (err instanceof HttpError) {
        const body = { message: err.message };
        if (err.details) body.errors = err.details;
        return res.status(err.status).json(body);
    }
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ message: 'Malformed JSON body' });
    }
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ message: 'Request body too large' });
    }
    console.error('Unhandled API error:', err);
    return res.status(500).json({ message: 'Internal server error' });
};

module.exports = { apiNotFound, apiErrorHandler };
