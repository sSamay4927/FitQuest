const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const User = require('../models/User.model');

const DEFAULT_USERNAMES = ['admin', 'warrior_demo', 'ninja_demo', 'monk_demo'];

async function cleanup() {
    await mongoose.connect(process.env.MONGO_URI);

    const result = await User.deleteMany({ username: { $nin: DEFAULT_USERNAMES } });
    console.log(`Deleted ${result.deletedCount} non-default account(s)`);

    const remaining = await User.find().select('username email');
    console.log('\nRemaining accounts:');
    remaining.forEach(u => console.log(`  - ${u.username} (${u.email})`));

    await mongoose.disconnect();
}

cleanup().catch(console.error);
