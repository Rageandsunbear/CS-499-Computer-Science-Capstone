// Express 4 does not catch rejected promises from async handlers.
// Wrapping them forwards errors to the error middleware instead of hanging the request.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
