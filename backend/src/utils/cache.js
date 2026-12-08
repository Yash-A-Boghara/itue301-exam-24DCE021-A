const NodeCache = require('node-cache');

// Every cached value expires automatically after 60 seconds
const TTL_SECONDS = 60;

const cache = new NodeCache({ stdTTL: TTL_SECONDS });

const DOCTORS_KEY = 'doctors';

module.exports = { cache, DOCTORS_KEY, TTL_SECONDS };
