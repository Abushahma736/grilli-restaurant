const express = require('express');
const { body, validationResult } = require('express-validator');
const promisePool = require('../config/database');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/customers/admin/all
// @desc    Get all customers (admin only)
// @access  Private (Admin)
router.get('/admin/all', authenticateAdmin, async (req, res) => {
    try {
        const { search, limit = 50, offset = 0 } = req.query;

        let query = `
            SELECT 
                u.id, u.email, u.first_name, u.last_name, u.phone, u.address,
                u.created_at, u.updated_at,
                COUNT(DISTINCT o.id) as total_orders,
                COUNT(DISTINCT r.id) as total_reservations,
                COALESCE(SUM(o.total_amount), 0) as total_spent
            FROM users u
            LEFT JOIN orders o ON u.id = o.user_id
            LEFT JOIN reservations r ON u.id = r.user_id
        `;

        const queryParams = [];

        if (search) {
            query += ` WHERE (u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ?)`;
            queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        query += ` GROUP BY u.id ORDER BY u.created_at DESC LIMIT ? OFFSET ?`;
        queryParams.push(parseInt(limit), parseInt(offset));

        const [customers] = await promisePool.execute(query, queryParams);

        // Get total count
        let countQuery = 'SELECT COUNT(*) as total FROM users u';
        const countParams = [];
        if (search) {
            countQuery += ' WHERE (u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ?)';
            countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }
        const [countResult] = await promisePool.execute(countQuery, countParams);

        res.json({
            success: true,
            data: {
                customers,
                pagination: {
                    total: countResult[0].total,
                    limit: parseInt(limit),
                    offset: parseInt(offset)
                }
            }
        });
    } catch (error) {
        console.error('Error fetching customers:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   GET /api/customers/admin/:id
// @desc    Get customer details (admin only)
// @access  Private (Admin)
router.get('/admin/:id', authenticateAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        // Get customer details
        const [customers] = await promisePool.execute(`
            SELECT 
                u.id, u.email, u.first_name, u.last_name, u.phone, u.address,
                u.created_at, u.updated_at
            FROM users u
            WHERE u.id = ?
        `, [id]);

        if (customers.length === 0) {
            return res.status(404).json({ success: false, message: 'Customer not found' });
        }

        // Get customer orders
        const [orders] = await promisePool.execute(`
            SELECT 
                o.id, o.order_number, o.total_amount, o.status, o.payment_method,
                o.created_at
            FROM orders o
            WHERE o.user_id = ?
            ORDER BY o.created_at DESC
            LIMIT 10
        `, [id]);

        // Get customer reservations
        const [reservations] = await promisePool.execute(`
            SELECT 
                r.id, r.name, r.email, r.phone, r.date, r.time, r.party_size,
                r.status, r.created_at
            FROM reservations r
            WHERE r.user_id = ?
            ORDER BY r.date DESC
            LIMIT 10
        `, [id]);

        const customer = customers[0];
        customer.orders = orders;
        customer.reservations = reservations;

        res.json({ success: true, customer });
    } catch (error) {
        console.error('Error fetching customer details:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   PUT /api/customers/admin/:id
// @desc    Update customer details (admin only)
// @access  Private (Admin)
router.put('/admin/:id', authenticateAdmin, [
    body('first_name').optional().trim().isLength({ min: 2 }).withMessage('First name must be at least 2 characters'),
    body('last_name').optional().trim().isLength({ min: 2 }).withMessage('Last name must be at least 2 characters'),
    body('email').optional().isEmail().withMessage('Invalid email format'),
    body('phone').optional().isLength({ min: 10 }).withMessage('Phone must be at least 10 characters'),
    body('address').optional().trim().isLength({ min: 5 }).withMessage('Address must be at least 5 characters')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const updates = req.body;

    try {
        // Build dynamic update query
        const updateFields = [];
        const updateValues = [];

        Object.keys(updates).forEach(key => {
            if (updates[key] !== undefined) {
                updateFields.push(`${key} = ?`);
                updateValues.push(updates[key]);
            }
        });

        if (updateFields.length === 0) {
            return res.status(400).json({ success: false, message: 'No fields to update' });
        }

        updateValues.push(id);
        const query = `UPDATE users SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

        const [result] = await promisePool.execute(query, updateValues);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Customer not found' });
        }

        res.json({ success: true, message: 'Customer updated successfully' });
    } catch (error) {
        console.error('Error updating customer:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   GET /api/customers/admin/statistics
// @desc    Get customer statistics (admin only)
// @access  Private (Admin)
router.get('/admin/statistics', authenticateAdmin, async (req, res) => {
    try {
        // Total customers
        const [totalCustomers] = await promisePool.execute('SELECT COUNT(*) as count FROM users');
        
        // New customers this month
        const [newCustomers] = await promisePool.execute(`
            SELECT COUNT(*) as count FROM users 
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 MONTH)
        `);

        // Top customers by spending
        const [topCustomers] = await promisePool.execute(`
            SELECT 
                u.id, u.first_name, u.last_name, u.email,
                COALESCE(SUM(o.total_amount), 0) as total_spent,
                COUNT(o.id) as total_orders
            FROM users u
            LEFT JOIN orders o ON u.id = o.user_id
            GROUP BY u.id
            ORDER BY total_spent DESC
            LIMIT 5
        `);

        const statistics = {
            totalCustomers: totalCustomers[0].count,
            newCustomersThisMonth: newCustomers[0].count,
            topCustomers
        };

        res.json({ success: true, statistics });
    } catch (error) {
        console.error('Error fetching customer statistics:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

module.exports = router;
