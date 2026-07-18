const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcrypt');
const { pool } = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174'],
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// ============================================
// AUTHENTICATION ROUTES
// ============================================

// Register new user
app.post('/api/auth/register', async (req, res) => {
  let client;
  try {
    const {
      firstName,
      lastName,
      username,
      email,
      phone,
      password,
      role,
      // Farmer fields
      district,
      sector,
      crops,
      // Vet fields
      specialization,
      bio,
      whatsappNumber,
      // Supplier fields
      businessName
    } = req.body;

    // Validate required fields
    if (!firstName || !lastName || !username || !email || !phone || !password || !role) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    client = await pool.connect();

    // Start transaction
    await client.query('BEGIN');

    // Insert user
    const userResult = await client.query(
      `INSERT INTO users (role, first_name, last_name, username, email, phone, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, role, first_name, last_name, username, email, phone`,
      [role, firstName, lastName, username, email, phone, passwordHash]
    );

    const user = userResult.rows[0];

    // Insert role-specific profile
    if (role === 'farmer') {
      await client.query(
        'INSERT INTO farmer_profiles (user_id) VALUES ($1)',
        [user.id]
      );

      // Insert crops if provided
      if (crops && crops.length > 0) {
        for (const cropName of crops) {
          const cropResult = await client.query(
            'SELECT id FROM crops WHERE name_en = $1',
            [cropName]
          );
          if (cropResult.rows.length > 0) {
            await client.query(
              'INSERT INTO farmer_crops (farmer_id, crop_id) VALUES ($1, $2)',
              [user.id, cropResult.rows[0].id]
            );
          }
        }
      }
    } else if (role === 'vet') {
      await client.query(
        'INSERT INTO vet_profiles (user_id, specialization, bio, whatsapp_number) VALUES ($1, $2, $3, $4)',
        [user.id, specialization || '', bio || '', whatsappNumber || '']
      );
    } else if (role === 'supplier') {
      await client.query(
        'INSERT INTO supplier_profiles (user_id, business_name, whatsapp_number) VALUES ($1, $2, $3)',
        [user.id, businessName || '', '']
      );
    }

    // Commit transaction
    await client.query('COMMIT');

    // Return user data (without password)
    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.first_name,
        lastName: user.last_name
      }
    });

  } catch (error) {
    if (client) {
      await client.query('ROLLBACK');
    }
    console.error('Registration error:', error);
    
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ error: 'Email, phone, or username already exists' });
    }
    
    res.status(500).json({ error: 'Registration failed', details: error.message });
  } finally {
    if (client) {
      client.release();
    }
  }
});

// Login user
app.post('/api/auth/login', async (req, res) => {
  let client;
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    client = await pool.connect();

    // Get user with password hash
    const result = await client.query(
      `SELECT id, role, first_name, last_name, username, email, phone, password_hash, is_active
       FROM users
       WHERE email = $1 OR phone = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];

    // Check if account is active
    if (!user.is_active) {
      return res.status(401).json({ error: 'Account is deactivated' });
    }

    // Verify password
    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Return user data (without password hash)
    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.first_name,
        lastName: user.last_name,
        username: user.username,
        phone: user.phone
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed', details: error.message });
  } finally {
    if (client) {
      client.release();
    }
  }
});

// Get current user profile
app.get('/api/auth/me', async (req, res) => {
  let client;
  try {
    const userId = req.headers['x-user-id'];

    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    client = await pool.connect();

    const result = await client.query(
      `SELECT id, role, first_name, last_name, username, email, phone, preferred_language, 
              district_id, sector_id, is_active, is_verified, created_at
       FROM users
       WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    // Get role-specific data
    let profileData = {};
    if (user.role === 'farmer') {
      const farmerProfile = await client.query(
        'SELECT * FROM farmer_profiles WHERE user_id = $1',
        [userId]
      );
      if (farmerProfile.rows.length > 0) {
        profileData = farmerProfile.rows[0];
      }
    } else if (user.role === 'vet') {
      const vetProfile = await client.query(
        'SELECT * FROM vet_profiles WHERE user_id = $1',
        [userId]
      );
      if (vetProfile.rows.length > 0) {
        profileData = vetProfile.rows[0];
      }
    } else if (user.role === 'supplier') {
      const supplierProfile = await client.query(
        'SELECT * FROM supplier_profiles WHERE user_id = $1',
        [userId]
      );
      if (supplierProfile.rows.length > 0) {
        profileData = supplierProfile.rows[0];
      }
    }

    res.json({
      user: {
        ...user,
        ...profileData
      }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to get profile', details: error.message });
  } finally {
    if (client) {
      client.release();
    }
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'AGRINOVA API is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;