const express = require('express');
const router = express.Router();

const tripsController = require('../controllers/trips');
const authController = require('../controllers/authentication');
const { authenticateJWT } = require('../middleware/auth');
const { validateTrip, validateRegister } = require('../middleware/validate');
const { loginLimiter } = require('../middleware/rateLimit');
const HttpError = require('../utils/httpError');

// Reject malformed codes early so they never reach the database layer.
router.param('tripCode', (req, res, next, code) => {
    if (!/^[A-Za-z0-9_-]{3,30}$/.test(code)) return next(new HttpError(400, 'Invalid trip code'));
    return next();
});

router.post('/login', loginLimiter, authController.login);
router.post('/register', authenticateJWT, validateRegister, authController.register);

router.route('/trips')
    .get(tripsController.tripsList)
    .post(authenticateJWT, validateTrip, tripsController.tripsAddTrip);

router.route('/trips/:tripCode')
    .get(tripsController.tripsFindByCode)
    .put(authenticateJWT, validateTrip, tripsController.tripsUpdateTrip);

module.exports = router;
