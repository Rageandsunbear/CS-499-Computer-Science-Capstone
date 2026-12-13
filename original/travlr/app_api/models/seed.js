// Bring in the DB connection and the Trip Schema
const mongoose = require('./db');
const Trip = require('./travlr');
const path = require('path');

//Read Seed Data from JSON file
var fs = require('fs');
var tripsData = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/trips.json'), 'utf8'));

//delete any existing records, then insert seed data
const seedDB = async () => {
    await Trip.deleteMany({});
    await Trip.insertMany(tripsData);
};

// Close the Mongo DB connection and exit
seedDB().then(async () => {
    await mongoose.connection.close();
    process.exit(0);
});