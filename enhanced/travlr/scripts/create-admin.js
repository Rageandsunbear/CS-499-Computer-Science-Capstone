/**
 * Creates a staff account. Needed because public registration is disabled.
 *
 *   npm run create-admin
 *   (or non-interactive:  ADMIN_NAME=... ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run create-admin)
 */
const readline = require('readline');
const { connect, disconnect } = require('../app_api/models/db');
const User = require('../app_api/models/user');
const { validateRegistration } = require('../app_api/middleware/validate');

function ask(question, { hidden = false } = {}) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
        rl._writeToOutput = (text) => { if (text.includes(question)) process.stdout.write(text); };
    }
    return new Promise((resolve) => rl.question(question, (answer) => {
        rl.close();
        if (hidden) process.stdout.write('\n');
        resolve(answer);
    }));
}

(async () => {
    const name = process.env.ADMIN_NAME || await ask('Name: ');
    const email = process.env.ADMIN_EMAIL || await ask('Email: ');
    const password = process.env.ADMIN_PASSWORD || await ask('Password (12+ characters): ', { hidden: true });

    const { value, errors } = validateRegistration({ name, email, password });
    if (Object.keys(errors).length) {
        console.error('Invalid input:', errors);
        process.exit(1);
    }

    await connect();
    const user = new User({ name: value.name, email: value.email });
    await user.setPassword(value.password);
    await user.save();
    console.log(`Created account for ${user.email}`);
    await disconnect();
})().catch(async (err) => {
    console.error(err.code === 11000 ? 'An account with that email already exists.' : `Failed: ${err.message}`);
    await disconnect().catch(() => {});
    process.exit(1);
});
