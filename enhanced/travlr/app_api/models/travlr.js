const mongoose = require('mongoose');

// Trip schema. `code` is the natural key the API uses in URLs, so it must be unique;
// previously a duplicate code could be created and lookups would return both.
const tripSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, index: true, trim: true, maxlength: 100 },
    length: { type: String, required: true, trim: true, maxlength: 50 },
    start: { type: Date, required: true },
    resort: { type: String, required: true, trim: true, maxlength: 100 },
    perPerson: { type: String, required: true, trim: true },
    image: { type: String, required: true, trim: true },
    description: { type: String, required: true, maxlength: 5000 }
});

const Trip = mongoose.models.trips || mongoose.model('trips', tripSchema);
module.exports = Trip;
