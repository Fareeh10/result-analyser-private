const { MongoClient } = require('mongodb');

const state = { db: null };

module.exports.connect = async function() {
    const url = 'mongodb://127.0.0.1:27017';
    const dbname = 'resultanalyser';

    // const url = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
    // const dbname = process.env.MONGODB_DB || 'resultanalyser';

    try {
        const client = await MongoClient.connect(url);  // no need for useUnifiedTopology
        state.db = client.db(dbname);
        console.log('Database connected'); // will always print
    } 
    catch (err) {
        console.error('Database connection failed:', err);
        process.exit(1);
    }
}

module.exports.get = function() {
    return state.db;
}


