const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const User = require('../models/user');

const GENERIC_FAILURE = { message: 'Invalid email or password.' };

passport.use(new LocalStrategy({ usernameField: 'email' },
    async (email, password, done) => {
        try {
            const user = await User.findOne({ email: String(email).trim() }).exec();
            if (!user) {
                await User.burnPasswordCheck(password); // keep timing similar to a real check
                return done(null, false, GENERIC_FAILURE);
            }
            // One message for "no such user" and "wrong password" prevents account enumeration.
            if (!(await user.validPassword(password))) {
                return done(null, false, GENERIC_FAILURE);
            }
            return done(null, user);
        } catch (err) {
            return done(err);
        }
    }
));
