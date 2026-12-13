const tripService = require('../services/tripService');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/trips - list all trips
const tripsList = asyncHandler(async (req, res) => {
    res.status(200).json(await tripService.listTrips());
});

// GET /api/trips/:tripCode - a single trip (404 if it does not exist)
const tripsFindByCode = asyncHandler(async (req, res) => {
    res.status(200).json(await tripService.findTripByCode(req.params.tripCode));
});

// POST /api/trips - add a trip (JWT + validation middleware run first)
const tripsAddTrip = asyncHandler(async (req, res) => {
    res.status(201).json(await tripService.createTrip(req.validated));
});

// PUT /api/trips/:tripCode - update a trip
const tripsUpdateTrip = asyncHandler(async (req, res) => {
    res.status(200).json(await tripService.updateTrip(req.params.tripCode, req.validated));
});

module.exports = { tripsList, tripsFindByCode, tripsAddTrip, tripsUpdateTrip };
