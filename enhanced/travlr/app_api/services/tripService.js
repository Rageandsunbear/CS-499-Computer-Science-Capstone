const Trip = require('../models/travlr');
const HttpError = require('../utils/httpError');

// Data-access rules live here so controllers stay thin and are easy to test.

const DUPLICATE_KEY = 11000;

const listTrips = () => Trip.find({}).lean().exec();

const findTripByCode = async (code) => {
    const trip = await Trip.findOne({ code }).lean().exec();
    if (!trip) throw new HttpError(404, `Trip ${code} not found`);
    return trip;
};

const createTrip = async (data) => {
    try {
        return await Trip.create(data);
    } catch (err) {
        if (err.code === DUPLICATE_KEY) {
            throw new HttpError(409, `A trip with code ${data.code} already exists`);
        }
        throw err;
    }
};

const updateTrip = async (code, data) => {
    if (data.code !== code) {
        throw new HttpError(400, 'The trip code cannot be changed');
    }
    const trip = await Trip.findOneAndUpdate({ code }, data, { new: true, runValidators: true }).lean().exec();
    if (!trip) throw new HttpError(404, `Trip ${code} not found`);
    return trip;
};

module.exports = { listTrips, findTripByCode, createTrip, updateTrip };
