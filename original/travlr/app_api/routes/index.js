const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken'); // Enable JSON Web Tokens

// Method to authenticate our JWT
function authenticateJWT(req, res, next) {
    const authHeader = req.headers['authorization'];
    if (authHeader == null) {
        console.log('Auth Header Required but NOT PRESENT!');
        return res.sendStatus(401);
    }

    const parts = authHeader.split(' ');
    if (parts.length < 2) {
        console.log('Not enough tokens in Auth Header: ' + parts.length);
        return res.sendStatus(401);
    }

    const token = parts[1];
    jwt.verify(token, process.env.JWT_SECRET, (err, verified) => {
        if (err) {
            return res.status(401).json({ message: 'Token Validation Error!' });
        }
        req.auth = verified; // Set the auth param to the decoded object
        next();
    });
}

// This is where we import the controllers we will route
const tripsController = require('../controllers/trips');
const authController = require('../controllers/authentication');

router
    .route('/register')
    .post(authController.register);

// define route for login endpoint
router
    .route('/login')
    .post(authController.login);

// define route for our trips end point
router
    .route('/trips')
    .get(tripsController.tripsList) // GET Method routes tripList
    .post(authenticateJWT, tripsController.tripsAddTrip); // POST Method adds a trip

    // GET Method routes tripsFindbByCode - requires parameter
router
    .route('/trips/:tripCode')
    .get(tripsController.tripsFindbByCode)
    .put(authenticateJWT, tripsController.tripsUpdateTrip); // PUT Method updates a trip

module.exports = router;