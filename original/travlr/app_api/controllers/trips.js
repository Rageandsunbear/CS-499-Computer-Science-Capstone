const mongoose = require('mongoose');
const Trip = require('../models/travlr');
const Model = mongoose.model('trips');

// GET /trips - list all the trips
// Regardless of outcome, response must include HTML status code
// and JSON message to the requesting client
const tripsList = async (req, res) => {
    const q = await Model
   .find({}) // No filter, reutnr all records
   .exec();

   console.log(q);

    if(!q)
    { // Databse returned no data
        return res
            .status(404)
            .json(err);
    } else { // Return resulting trip list
        return res
        .status(200)
        .json(q);
    }

};

// GET: /trips/tripCode - lists a single trip
// Regardless sof outcojme, response must include HTML status code
// and JSON message to the requesting client
const tripsFindbByCode = async (req, res) => {
    const q = await Model
        .find({ code: req.params.tripCode }) // Return single record
        .exec();

        console.log(q);
    if(!q)
    { // Databse returned no data
        return res
            .status(404)
            .json(err);
    } else { // Return resulting trip list
        return res
        .status(200)
        .json(q);
    }

};

// POST: /trips - adds a new trip
const tripsAddTrip = async (req, res) => {
    try {
        const newTrip = new Trip({
            code: req.body.code,
            name: req.body.name,
            length: req.body.length,
            start: req.body.start,
            resort: req.body.resort,
            perPerson: req.body.perPerson,
            image: req.body.image,
            description: req.body.description
        });
        const q = await newTrip.save();
        return res.status(201).json(q);
    } catch (err) {
        return res.status(400).json(err);
    }
};

// PUT: /trips/:tripCode - Updates an existing Trip
// Regardless of outcome, response must include HTML status code
// and JSON message to the requesting client
const tripsUpdateTrip = async (req, res) => {
    try {
        const q = await Model
            .findOneAndUpdate(
                { 'code': req.params.tripCode },
                {
                    code: req.body.code,
                    name: req.body.name,
                    length: req.body.length,
                    start: req.body.start,
                    resort: req.body.resort,
                    perPerson: req.body.perPerson,
                    image: req.body.image,
                    description: req.body.description
                },
                { new: true } // Return the updated document
            )
            .exec();

        if (!q) { // Database returned no data
            return res
                .status(400)
                .json({ message: 'Trip not found' });
        }
        return res
            .status(201)
            .json(q);
    } catch (err) {
        return res.status(400).json(err);
    }
};

module.exports = {
    tripsList,
    tripsFindbByCode,
    tripsAddTrip,
    tripsUpdateTrip
};