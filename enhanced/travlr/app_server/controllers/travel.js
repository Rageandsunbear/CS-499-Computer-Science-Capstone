const config = require('../../app_api/config');
const { sanitizeDescription } = require('../../app_api/utils/sanitize');

const REQUEST_TIMEOUT_MS = 5000;

// GET /travel - renders the public trip list using data from the REST API
const travel = async (req, res, next) => {
    try {
        const response = await fetch(`${config.apiBaseUrl}/trips`, {
            headers: { Accept: 'application/json' },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
        });
        if (!response.ok) throw new Error(`API responded with ${response.status}`);

        const json = await response.json();
        if (!Array.isArray(json)) throw new Error('API returned an unexpected payload');

        // Defense in depth: the template prints descriptions unescaped, so sanitize again here
        // in case older, unsanitized rows are still in the database.
        const trips = json.map((trip) => ({ ...trip, description: sanitizeDescription(trip.description) }));
        const message = trips.length ? null : 'No trips exist in our database';
        return res.render('travel', { title: 'Travlr Getaways', trips, message });
    } catch (err) {
        console.error('Travel page error:', err.message);
        return res.status(502).render('travel', {
            title: 'Travlr Getaways',
            trips: [],
            message: 'Trips are temporarily unavailable. Please try again soon.'
        });
    }
};

module.exports = { travel };
