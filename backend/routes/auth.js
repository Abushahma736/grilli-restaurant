const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const promisePool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Register new user
router.post('/register', [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('firstName').trim().isLength({ min: 2 }),
    body('lastName').trim().isLength({ min: 2 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { email, password, firstName, lastName, phone, address } = req.body;

        // Check if user already exists
        const [existingUsers] = await promisePool.execute(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'User with this email already exists'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Insert new user
        const [result] = await promisePool.execute(
            'INSERT INTO users (email, password, first_name, last_name, phone, address) VALUES (?, ?, ?, ?, ?, ?)',
            [email, hashedPassword, firstName, lastName, phone || null, address || null]
        );

        // Generate JWT token
        const token = jwt.sign(
            { userId: result.insertId, email },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: {
                user: {
                    id: result.insertId,
                    email,
                    firstName,
                    lastName,
                    phone,
                    address
                },
                token
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Login user
router.post('/login', [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { email, password } = req.body;

        // Find user
        const [users] = await promisePool.execute(
            'SELECT id, email, password, first_name, last_name, phone, address FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const user = users[0];

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            success: true,
            message: 'Login successful',
            data: {
                user: {
                    id: user.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    phone: user.phone,
                    address: user.address
                },
                token
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
    try {
        res.json({
            success: true,
            data: {
                user: req.user
            }
        });
    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Update user profile
router.put('/profile', authenticateToken, [
    body('firstName').optional().trim().isLength({ min: 2 }),
    body('lastName').optional().trim().isLength({ min: 2 }),
    body('phone').optional().trim(),
    body('address').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { firstName, lastName, phone, address } = req.body;
        const userId = req.user.id;

        // Update user
        await promisePool.execute(
            'UPDATE users SET first_name = COALESCE(?, first_name), last_name = COALESCE(?, last_name), phone = COALESCE(?, phone), address = COALESCE(?, address) WHERE id = ?',
            [firstName, lastName, phone, address, userId]
        );

        // Get updated user
        const [users] = await promisePool.execute(
            'SELECT id, email, first_name, last_name, phone, address FROM users WHERE id = ?',
            [userId]
        );

        res.json({
            success: true,
            message: 'Profile updated successfully',
            data: {
                user: users[0]
            }
        });

    } catch (error) {
        console.error('Profile update error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Admin login
router.post('/admin/login', [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { email, password } = req.body;

        // Find admin user
        const [admins] = await promisePool.execute(
            'SELECT id, email, password, username, role FROM admin_users WHERE email = ? AND is_active = 1',
            [email]
        );

        if (admins.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const admin = admins[0];

        // Verify password
        const isValidPassword = await bcrypt.compare(password, admin.password);
        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Generate JWT token for admin
        const token = jwt.sign(
            { adminId: admin.id, email: admin.email, role: admin.role },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            success: true,
            message: 'Admin login successful',
            data: {
                admin: {
                    id: admin.id,
                    email: admin.email,
                    username: admin.username,
                    role: admin.role
                },
                token
            }
        });

    } catch (error) {
        console.error('Admin login error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get admin profile
router.get('/admin/profile', async (req, res) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ 
            success: false, 
            message: 'Admin access token required' 
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Verify admin user exists
        const [admins] = await promisePool.execute(
            'SELECT id, username, email, role FROM admin_users WHERE id = ? AND is_active = 1',
            [decoded.adminId]
        );

        if (admins.length === 0) {
            return res.status(401).json({ 
                success: false, 
                message: 'Admin user not found or inactive' 
            });
        }

        res.json({
            success: true,
            data: {
                admin: admins[0]
            }
        });
    } catch (error) {
        return res.status(403).json({ 
            success: false, 
            message: 'Invalid or expired admin token' 
        });
    }
});

// Log user activity for admin portal
router.post('/log-activity', async (req, res) => {
    try {
        const { action, data, userAgent, timestamp, url } = req.body;
        
        // Try to insert activity log (optional feature)
        try {
            await promisePool.execute(
                'INSERT INTO user_activities (action, data, user_agent, timestamp, url) VALUES (?, ?, ?, ?, ?)',
                [action, JSON.stringify(data), userAgent, timestamp, url]
            );
        } catch (dbError) {
            console.log('Activity logging table not available, skipping...');
        }
        
        res.json({
            success: true,
            message: 'Activity logged successfully'
        });
    } catch (error) {
        console.error('Activity logging error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to log activity'
        });
    }
});

// Get all users for admin portal
router.get('/admin/users', async (req, res) => {
    try {
        const [users] = await promisePool.execute(
            'SELECT id, email, first_name, last_name, phone, address, created_at, updated_at FROM users ORDER BY created_at DESC'
        );
        
        res.json({
            success: true,
            data: {
                users,
                total: users.length
            }
        });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch users'
        });
    }
});

// Get user activities for admin portal
router.get('/admin/activities', async (req, res) => {
    try {
        // Try to get activities, return empty if table doesn't exist
        let activities = [];
        try {
            const [result] = await promisePool.execute(
                'SELECT * FROM user_activities ORDER BY timestamp DESC LIMIT 100'
            );
            activities = result;
        } catch (dbError) {
            console.log('Activities table not available, returning empty list...');
        }
        
        res.json({
            success: true,
            data: {
                activities,
                total: activities.length
            }
        });
    } catch (error) {
        console.error('Get activities error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch activities'
        });
    }
});

module.exports = router;
