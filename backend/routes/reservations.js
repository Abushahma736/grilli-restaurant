const express = require('express');
const { body, validationResult } = require('express-validator');
const promisePool = require('../config/database');
const { authenticateToken, authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/reservations
// @desc    Create a new reservation
// @access  Private or Public (guest reservations allowed)
router.post('/', [
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('email').isEmail().normalizeEmail(),
    body('phone').notEmpty().withMessage('Phone number is required'),
    body('date').isDate().withMessage('Valid date is required'),
    body('time').notEmpty().withMessage('Time is required'),
    body('partySize').isInt({ min: 1, max: 20 }).withMessage('Party size must be between 1 and 20')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ 
            success: false, 
            message: 'Validation failed',
            errors: errors.array() 
        });
    }

    const { name, email, phone, date, time, partySize, specialRequests } = req.body;
    const userId = (req.user && req.user.id) || null; // Allow guest reservations

    try {
        const [result] = await promisePool.execute(
            'INSERT INTO reservations (user_id, name, email, phone, date, time, party_size, special_requests) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [userId, name, email, phone, date, time, partySize, specialRequests || null]
        );

        res.status(201).json({
            success: true,
            message: 'Reservation created successfully',
            data: {
                reservationId: result.insertId,
                name,
                email,
                phone,
                date,
                time,
                partySize,
                status: 'pending'
            }
        });

    } catch (error) {
        console.error('Error creating reservation:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to create reservation' 
        });
    }
});

// @route   GET /api/reservations
// @desc    Get user's reservations
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const [reservations] = await promisePool.execute(`
            SELECT 
                id, name, email, phone, date, time, party_size, 
                status, special_requests, created_at, updated_at
            FROM reservations 
            WHERE user_id = ?
            ORDER BY date DESC, time DESC
        `, [userId]);

        res.json({ 
            success: true, 
            data: { reservations }
        });

    } catch (error) {
        console.error('Error fetching user reservations:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch reservations' 
        });
    }
});

// @route   GET /api/reservations/admin/all
// @desc    Get all reservations (admin only)
// @access  Private (Admin)
router.get('/admin/all', authenticateAdmin, async (req, res) => {
    try {
        console.log('Admin reservations endpoint called');
        
        // Simple query first to test
        const [reservations] = await promisePool.execute(`
            SELECT 
                r.id, r.name, r.email, r.phone, r.date, r.time, 
                r.party_size, r.status, r.special_requests, 
                r.created_at, r.updated_at,
                u.first_name, u.last_name, u.email as user_email
            FROM reservations r
            LEFT JOIN users u ON r.user_id = u.id
            ORDER BY r.date DESC, r.time DESC
            LIMIT 50
        `);

        console.log('Reservations found:', reservations.length);

        res.json({
            success: true,
            data: {
                reservations,
                pagination: {
                    total: reservations.length,
                    limit: 50,
                    offset: 0
                }
            }
        });

    } catch (error) {
        console.error('Error fetching admin reservations:', error);
        console.error('Error details:', {
            message: error.message,
            code: error.code,
            errno: error.errno,
            sqlState: error.sqlState
        });
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch reservations',
            error: error.message
        });
    }
});

// @route   PUT /api/reservations/:id/status
// @desc    Update reservation status (admin only)
// @access  Private (Admin)
router.put('/:id/status', authenticateAdmin, [
    body('status').isIn(['pending', 'confirmed', 'cancelled', 'completed']).withMessage('Invalid status')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ 
            success: false, 
            errors: errors.array() 
        });
    }

    const reservationId = req.params.id;
    const { status } = req.body;

    try {
        const [result] = await promisePool.execute(
            'UPDATE reservations SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [status, reservationId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Reservation not found' 
            });
        }

        res.json({
            success: true,
            message: `Reservation ${status} successfully`
        });

    } catch (error) {
        console.error('Error updating reservation status:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to update reservation' 
        });
    }
});

// @route   DELETE /api/reservations/:id
// @desc    Delete reservation (admin only)
// @access  Private (Admin)
router.delete('/:id', authenticateAdmin, async (req, res) => {
    const reservationId = req.params.id;

    try {
        const [result] = await promisePool.execute(
            'DELETE FROM reservations WHERE id = ?',
            [reservationId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Reservation not found' 
            });
        }

        res.json({
            success: true,
            message: 'Reservation deleted successfully'
        });

    } catch (error) {
        console.error('Error deleting reservation:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to delete reservation' 
        });
    }
});

// @route   GET /api/reservations/admin/statistics
// @desc    Get reservation statistics (admin only)
// @access  Private (Admin)
router.get('/admin/statistics', authenticateAdmin, async (req, res) => {
    try {
        // Total reservations
        const [totalReservations] = await promisePool.execute(
            'SELECT COUNT(*) as count FROM reservations'
        );

        // Reservations by status
        const [reservationsByStatus] = await promisePool.execute(`
            SELECT status, COUNT(*) as count 
            FROM reservations 
            GROUP BY status
        `);

        // Today's reservations
        const [todayReservations] = await promisePool.execute(`
            SELECT COUNT(*) as count 
            FROM reservations 
            WHERE DATE(date) = CURDATE()
        `);

        // This week's reservations
        const [weekReservations] = await promisePool.execute(`
            SELECT COUNT(*) as count 
            FROM reservations 
            WHERE date >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        `);

        const statistics = {
            totalReservations: totalReservations[0].count,
            todayReservations: todayReservations[0].count,
            weekReservations: weekReservations[0].count,
            reservationsByStatus: reservationsByStatus.reduce((acc, item) => {
                acc[item.status] = item.count;
                return acc;
            }, {})
        };

        res.json({ 
            success: true, 
            data: { statistics }
        });

    } catch (error) {
        console.error('Error fetching reservation statistics:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch statistics' 
        });
    }
});

module.exports = router;
