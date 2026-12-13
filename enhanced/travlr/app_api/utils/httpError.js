// Error type carrying an HTTP status so controllers can throw and let the
// central error middleware build the response.
class HttpError extends Error {
    constructor(status, message, details) {
        super(message);
        this.name = 'HttpError';
        this.status = status;
        this.details = details;
    }
}
module.exports = HttpError;
