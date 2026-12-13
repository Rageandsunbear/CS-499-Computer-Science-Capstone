const mongoose = require('mongoose');
const passport = require('passport');
const User = mongoose.model('users');

const register = async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ message: 'All fields required' });
    }

    const user = new User({ name, email });
    user.setPassword(password);

    try {
        await user.save();
        const token = user.generateJWT();
        return res.status(200).json({ token });
    } catch (err) {
        return res.status(400).json(err);
    }
};

const login = (req, res) => {
    if (!req.body.email || !req.body.password) {
        return res.status(400).json({ message: 'All fields required' });
    }

    // Delegate authentication to passport
    passport.authenticate('local', (err, user, info) => {
        if (err) {
            return res.status(404).json(err);
        }
        if (user) {
            const token = user.generateJWT();
            res.status(200).json({ token });
        } else {
            res.status(401).json(info);
        }
    })(req, res);
};

// Export methods that drive endpoints.
module.exports = {
    register,
    login
};
