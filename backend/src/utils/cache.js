const NodeCache = require('node-cache');

// Cache entries expire after 60 seconds
module.exports = new NodeCache({ stdTTL: 60 });
