const mongoose = require('mongoose');
const config = require('../config');

// Treat query operators ($ne, $regex, ...) inside user-supplied values as plain data,
// which blocks NoSQL injection through request bodies.
mongoose.set('sanitizeFilter', true);

// Register schemas
require('./travlr');
require('./user');

// Never log credentials that may be embedded in the connection string.
const redact = (uri) => uri.replace(/\/\/([^@/]+)@/, '//***@');

mongoose.connection.on('connected', () => console.log(`Mongoose connected to ${redact(config.dbUri)}`));
mongoose.connection.on('error', (err) => console.error('Mongoose connection error:', err.message));
mongoose.connection.on('disconnected', () => console.log('Mongoose disconnected'));

// Connect once at startup. Throws if the server cannot be reached within 5 seconds so the
// process fails loudly instead of accepting requests that will all time out.
const connect = () => mongoose.connect(config.dbUri, { serverSelectionTimeoutMS: 5000 });

// Mongoose 7+ returns a promise from close(); the old callback form is no longer supported.
const disconnect = () => mongoose.disconnect();

module.exports = { mongoose, connect, disconnect };
