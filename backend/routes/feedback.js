const express = require('express');
const { body, validationResult } = require('express-validator');
const promisePool = require('../config/database');
const { authenticateToken, authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// Submit feedback (requires authentication)
router.post('/submit', authenticateToken, [
    body('customerName').trim().isLength({ min: 2 }),
    body('customerEmail').isEmail().normalizeEmail(),
    body('foodRating').isInt({ min: 1, max: 5 }),
    body('serviceRating').isInt({ min: 1, max: 5 }),
    body('ambianceRating').isInt({ min: 1, max: 5 }),
    body('feedbackText').trim().isLength({ min: 10 })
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

        const {
            customerName,
            customerEmail,
            foodRating,
            serviceRating,
            ambianceRating,
            feedbackText,
            wouldRecommend
        } = req.body;

        const userId = req.user.id;

        // Insert feedback
        const [result] = await promisePool.execute(
            `INSERT INTO feedback (user_id, customer_name, customer_email, food_rating, service_rating, ambiance_rating, feedback_text, would_recommend) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [userId, customerName, customerEmail, foodRating, serviceRating, ambianceRating, feedbackText, wouldRecommend || false]
        );

        res.status(201).json({
            success: true,
            message: 'Feedback submitted successfully',
            data: {
                feedbackId: result.insertId
            }
        });

    } catch (error) {
        console.error('Error submitting feedback:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to submit feedback'
        });
    }
});

// Get all feedback (public - for display on website)
router.get('/public', async (req, res) => {
    try {
        console.log('Fetching public feedback...');
        
        // Simple query to get feedback
        const [feedback] = await promisePool.execute(`
            SELECT id, customer_name, food_rating, service_rating, ambiance_rating, 
                   feedback_text, would_recommend, created_at
            FROM feedback 
            WHERE is_approved = 1
            ORDER BY created_at DESC
            LIMIT 10
        `);

        console.log('Feedback fetched:', feedback.length, 'records');

        res.json({
            success: true,
            data: {
                feedback,
                pagination: {
                    page: 1,
                    limit: 10,
                    total: feedback.length,
                    pages: 1
                },
                statistics: {
                    totalReviews: feedback.length,
                    averageRating: feedback.length > 0 ? 
                        (feedback.reduce((sum, f) => sum + (f.food_rating + f.service_rating + f.ambiance_rating) / 3, 0) / feedback.length).toFixed(1) : '0.0',
                    recommendationRate: feedback.length > 0 ? 
                        Math.round((feedback.filter(f => f.would_recommend).length / feedback.length) * 100) : 0
                }
            }
        });

    } catch (error) {
        console.error('Error fetching public feedback:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch feedback',
            error: error.message
        });
    }
});

// Get all feedback (admin only)
router.get('/admin', authenticateAdmin, async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        const offset = (page - 1) * limit;

        const [feedback] = await promisePool.execute(`
            SELECT f.*, u.email as user_email
            FROM feedback f
            LEFT JOIN users u ON f.user_id = u.id
            ORDER BY f.created_at DESC
            LIMIT ? OFFSET ?
        `, [parseInt(limit), parseInt(offset)]);

        const [countResult] = await promisePool.execute('SELECT COUNT(*) as total FROM feedback');
        const total = countResult[0].total;

        res.json({
            success: true,
            data: {
                feedback,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        });

    } catch (error) {
        console.error('Error fetching admin feedback:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch feedback'
        });
    }
});

// Update feedback approval status (admin only)
router.put('/:id/approve', authenticateAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { isApproved } = req.body;

        await promisePool.execute(
            'UPDATE feedback SET is_approved = ? WHERE id = ?',
            [isApproved, id]
        );

        res.json({
            success: true,
            message: `Feedback ${isApproved ? 'approved' : 'rejected'} successfully`
        });

    } catch (error) {
        console.error('Error updating feedback approval:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update feedback approval'
        });
    }
});

// Delete feedback (admin only)
router.delete('/:id', authenticateAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await promisePool.execute('DELETE FROM feedback WHERE id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Feedback not found'
            });
        }

        res.json({
            success: true,
            message: 'Feedback deleted successfully'
        });

    } catch (error) {
        console.error('Error deleting feedback:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete feedback'
        });
    }
});

// Get feedback statistics (admin only)
router.get('/admin/statistics', authenticateAdmin, async (req, res) => {
    try {
        const [stats] = await promisePool.execute(`
            SELECT 
                COUNT(*) as total_reviews,
                AVG((food_rating + service_rating + ambiance_rating) / 3) as average_rating,
                SUM(CASE WHEN would_recommend = 1 THEN 1 ELSE 0 END) as recommendations,
                COUNT(*) as total_count
            FROM feedback 
            WHERE is_approved = 1
        `);

        const [ratingDistribution] = await promisePool.execute(`
            SELECT 
                CASE 
                    WHEN (food_rating + service_rating + ambiance_rating) / 3 >= 4.5 THEN '5'
                    WHEN (food_rating + service_rating + ambiance_rating) / 3 >= 3.5 THEN '4'
                    WHEN (food_rating + service_rating + ambiance_rating) / 3 >= 2.5 THEN '3'
                    WHEN (food_rating + service_rating + ambiance_rating) / 3 >= 1.5 THEN '2'
                    ELSE '1'
                END as rating_range,
                COUNT(*) as count
            FROM feedback 
            WHERE is_approved = 1
            GROUP BY rating_range
            ORDER BY rating_range DESC
        `);

        const statsData = stats[0];
        const recommendationRate = statsData.total_count > 0 ? 
            Math.round((statsData.recommendations / statsData.total_count) * 100) : 0;

        res.json({
            success: true,
            data: {
                totalReviews: statsData.total_reviews,
                averageRating: parseFloat(statsData.average_rating || 0).toFixed(1),
                recommendationRate,
                ratingDistribution
            }
        });

    } catch (error) {
        console.error('Error fetching feedback statistics:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch feedback statistics'
        });
    }
});

module.exports = router;