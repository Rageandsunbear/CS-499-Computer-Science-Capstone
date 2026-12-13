const createError = require('http-errors');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const helmet = require('helmet');
const hbs = require('hbs');
const passport = require('passport');

const config = require('./app_api/config'); // validates required settings at startup
require('./app_api/models/db');              // registers schemas (connection is opened in bin/www)
require('./app_api/config/passport');        // registers the passport strategy

const indexRouter = require('./app_server/routes/index');
const travelRouter = require('./app_server/routes/travel');
const apiRouter = require('./app_api/routes/index');
const cors = require('./app_api/middleware/cors');
const { apiLimiter } = require('./app_api/middleware/rateLimit');
const { apiNotFound, apiErrorHandler } = require('./app_api/middleware/errorHandler');

const app = express();

// View engine
app.set('views', path.join(__dirname, 'app_server', 'views'));
hbs.registerPartials(path.join(__dirname, 'app_server', 'views', 'partials'));
app.set('view engine', 'hbs');

// Security headers (CSP, no X-Powered-By, nosniff, etc.). The API is called cross-origin by the admin app.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
if (config.env !== 'test') app.use(logger(config.env === 'production' ? 'combined' : 'dev'));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(passport.initialize());

// Server-rendered website
app.use('/', indexRouter);
app.use('/travel', travelRouter);

// REST API: CORS, rate limit and a small body limit, then routes, then JSON-only error handling
app.use('/api', cors, apiLimiter, express.json({ limit: '10kb' }), apiRouter, apiNotFound, apiErrorHandler);

// Website 404 + error page
app.use((req, res, next) => next(createError(404)));
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    res.locals.message = err.status && err.status < 500 ? err.message : 'Something went wrong';
    res.locals.error = config.env === 'development' ? err : {};
    res.status(err.status || 500);
    res.render('error');
});

module.exports = app;
