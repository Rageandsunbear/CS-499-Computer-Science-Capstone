// Usage: node app_api/models/seed.js            (development only)
//        node app_api/models/seed.js --force    (override the production guard)
const fs = require('fs');
const path = require('path');
const config = require('../config');
const { connect, disconnect } = require('./db');
const Trip = require('./travlr');
const { sanitizeDescription } = require('../utils/sanitize');

const seedFile = path.join(__dirname, '../../data/trips.json');

const seedDB = async () => {
    if (config.env === 'production' && !process.argv.includes('--force')) {
        throw new Error('Refusing to wipe trips in production. Re-run with --force if you really mean it.');
    }
    const trips = JSON.parse(fs.readFileSync(seedFile, 'utf8'))
        .map((t) => ({ ...t, description: sanitizeDescription(t.description) }));

    await connect();
    await Trip.deleteMany({});
    await Trip.insertMany(trips);
    console.log(`Seeded ${trips.length} trips`);
};

seedDB()
    .then(() => disconnect())
    .then(() => process.exit(0))
    .catch(async (err) => {
        console.error('Seed failed:', err.message);
        await disconnect().catch(() => {});
        process.exit(1);
    });
