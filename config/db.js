const mysql = require('mysql2');

// Load environment variables for independent scripts (e.g. seed.js)
require('dotenv').config();

const pool = mysql.createPool({
    host:               process.env.DB_HOST || '127.0.0.1',
    user:               process.env.DB_USER || 'root',
    password:           process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
    database:           process.env.DB_DATABASE || 'iphone_finance_db',
    waitForConnections: true,
    connectionLimit:    10,
    queueLimit:         0
});

module.exports = pool.promise();