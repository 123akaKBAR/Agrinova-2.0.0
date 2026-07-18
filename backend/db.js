const { Pool } = require('pg');
require('dotenv').config();

// Create a connection pool
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// Test the database connection
const testConnection = async () => {
  let client;
  try {
    // Get a client from the pool
    client = await pool.connect();
    
    // Execute a simple query to test the connection
    const result = await client.query('SELECT NOW()');
    
    console.log('DATABASE CONNECTED SUCCESSFULLY');
    console.log('Connection time:', result.rows[0].now);
    
    return true;
  } catch (error) {
    console.error('DATABASE CONNECTION FAILED');
    console.error('Error:', error.message);
    return false;
  } finally {
    // Release the client back to the pool
    if (client) {
      client.release();
    }
  }
};

// Test connection when script is run directly
if (require.main === module) {
  testConnection()
    .then((success) => {
      if (success) {
        process.exit(0);
      } else {
        process.exit(1);
      }
    })
    .catch((error) => {
      console.error('Unexpected error:', error);
      process.exit(1);
    });
}

// Export the pool and test function
module.exports = {
  pool,
  testConnection,
};