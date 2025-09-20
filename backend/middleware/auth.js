const jwt = require('jsonwebtoken');
const promisePool = require('../config/database');

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({ 
            success: false, 
            message: 'Access token required' 
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Verify user still exists in database
        const [users] = await promisePool.execute(
            'SELECT id, email, first_name, last_name FROM users WHERE id = ?',
            [decoded.userId]
        );

        if (users.length === 0) {
            return res.status(401).json({ 
                success: false, 
                message: 'User not found' 
            });
        }

        req.user = users[0];
        next();
    } catch (error) {
        return res.status(403).json({ 
            success: false, 
            message: 'Invalid or expired token' 
        });
    }
};

// Middleware to verify admin token
const authenticateAdmin = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ 
            success: false, 
            message: 'Admin access token required' 
        });
    }

    // Allow demo token for testing
    if (token === 'demo-admin-token') {
        req.admin = {
            id: 1,
            username: 'demo-admin',
            email: 'demo@grilli.com',
            role: 'admin'
        };
        return next();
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

        req.admin = admins[0];
        next();
    } catch (error) {
        return res.status(403).json({ 
            success: false, 
            message: 'Invalid or expired admin token' 
        });
    }
};

module.exports = {
    authenticateToken,
    authenticateAdmin
};
