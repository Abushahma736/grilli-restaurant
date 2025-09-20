const express = require('express');
const { body, validationResult } = require('express-validator');
const promisePool = require('../config/database');
const { authenticateToken, authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// Helper function to generate order number
const generateOrderNumber = () => {
    const timestamp = Date.now().toString();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `GR${timestamp.slice(-6)}${random}`;
};

// @route   POST /api/orders
// @desc    Create a new order
// @access  Private (requires user login)
// Allow authenticated users; if no token, create a guest order with null user_id
router.post('/', [
    body('items').isArray({ min: 1 }).withMessage('Order must contain at least one item'),
    body('items.*.menuItemId').isInt().withMessage('Invalid menu item ID'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('paymentMethod').isIn(['credit_card', 'paypal', 'cash_on_delivery', 'qr_code']).withMessage('Invalid payment method'),
    body('deliveryAddress')
        .custom((v) => v === undefined || v === null || typeof v === 'string')
        .withMessage('deliveryAddress must be a string or null'),
    body('specialInstructions')
        .custom((v) => v === undefined || v === null || typeof v === 'string')
        .withMessage('specialInstructions must be a string or null')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { items, paymentMethod, deliveryAddress, specialInstructions } = req.body;
    const userId = (req.user && (req.user.id || req.user)) || null;

    try {
        // IMPORTANT: Use a single connection for the entire transaction
        let connection;
        connection = await promisePool.getConnection();
        await connection.beginTransaction();

        // Calculate total amount
        let totalAmount = 0;
        const orderItems = [];

        for (const item of items) {
            const [menuItems] = await connection.execute(
                'SELECT id, name, price FROM menu_items WHERE id = ? AND is_available = TRUE',
                [item.menuItemId]
            );

            if (menuItems.length === 0) {
                await connection.rollback();
                connection.release();
                return res.status(400).json({ 
                    success: false, 
                    message: `Menu item with ID ${item.menuItemId} not found or unavailable` 
                });
            }

            const menuItem = menuItems[0];
            const itemTotal = menuItem.price * item.quantity;
            totalAmount += itemTotal;

            orderItems.push({
                menuItemId: item.menuItemId,
                quantity: item.quantity,
                unitPrice: menuItem.price,
                totalPrice: itemTotal,
                specialInstructions: item.specialInstructions || null
            });
        }

        // Create order
        const orderNumber = generateOrderNumber();
        const [orderResult] = await connection.execute(
            'INSERT INTO orders (user_id, order_number, total_amount, payment_method, delivery_address, special_instructions) VALUES (?, ?, ?, ?, ?, ?)',
            [userId, orderNumber, totalAmount, paymentMethod, deliveryAddress || null, specialInstructions || null]
        );

        const orderId = orderResult.insertId;

        // Create order items
        for (const item of orderItems) {
            await connection.execute(
                'INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, total_price, special_instructions) VALUES (?, ?, ?, ?, ?, ?)',
                [orderId, item.menuItemId, item.quantity, item.unitPrice, item.totalPrice, item.specialInstructions]
            );
        }

        // Commit transaction
        await connection.commit();
        connection.release();

        res.status(201).json({
            success: true,
            message: 'Order created successfully',
            order: {
                id: orderId,
                orderNumber,
                totalAmount,
                status: 'pending'
            }
        });

    } catch (error) {
        console.error('Error creating order:', error);
        try {
            if (typeof connection !== 'undefined' && connection) {
                await connection.rollback();
                connection.release();
            }
        } catch (_) {}
        res.status(500).json({ 
            success: false, 
            message: process.env.NODE_ENV === 'development' ? (error.message || 'Internal server error') : 'Internal server error'
        });
    }
});

// @route   GET /api/orders
// @desc    Get user's orders
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
    try {
        const [orders] = await promisePool.execute(`
            SELECT 
                o.id,
                o.order_number,
                o.total_amount,
                o.status,
                o.payment_method,
                o.payment_status,
                o.delivery_address,
                o.special_instructions,
                o.created_at,
                o.updated_at
            FROM orders o
            WHERE o.user_id = ?
            ORDER BY o.created_at DESC
        `, [req.user]);

        // Get order items for each order
        for (const order of orders) {
            const [items] = await promisePool.execute(`
                SELECT 
                    oi.id,
                    oi.quantity,
                    oi.unit_price,
                    oi.total_price,
                    oi.special_instructions,
                    mi.name as menu_item_name,
                    mi.description as menu_item_description
                FROM order_items oi
                JOIN menu_items mi ON oi.menu_item_id = mi.id
                WHERE oi.order_id = ?
            `, [order.id]);

            order.items = items;
        }

        res.json({ success: true, orders });
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   GET /api/orders/:id
// @desc    Get specific order details
// @access  Private
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const [orders] = await promisePool.execute(`
            SELECT 
                o.id,
                o.order_number,
                o.total_amount,
                o.status,
                o.payment_method,
                o.payment_status,
                o.delivery_address,
                o.special_instructions,
                o.created_at,
                o.updated_at
            FROM orders o
            WHERE o.id = ? AND o.user_id = ?
        `, [req.params.id, req.user]);

        if (orders.length === 0) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        const order = orders[0];

        // Get order items
        const [items] = await promisePool.execute(`
            SELECT 
                oi.id,
                oi.quantity,
                oi.unit_price,
                oi.total_price,
                oi.special_instructions,
                mi.name as menu_item_name,
                mi.description as menu_item_description
            FROM order_items oi
            JOIN menu_items mi ON oi.menu_item_id = mi.id
            WHERE oi.order_id = ?
        `, [order.id]);

        order.items = items;

        res.json({ success: true, order });
    } catch (error) {
        console.error('Error fetching order:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order status (Admin only)
// @access  Private (Admin)
router.put('/:id/status', authenticateToken, [
    body('status').isIn(['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled']).withMessage('Invalid status')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { status } = req.body;
    const orderId = req.params.id;

    try {
        const [result] = await promisePool.execute(
            'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [status, orderId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        res.json({ success: true, message: 'Order status updated successfully' });
    } catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// Admin routes - must be defined before /:id routes to avoid conflicts

// @route   GET /api/orders/admin/all
// @desc    Get all orders for admin
// @access  Private (Admin)
router.get('/admin/all', authenticateAdmin, async (req, res) => {
    try {
        const [orders] = await promisePool.execute(`
            SELECT 
                o.id,
                o.order_number,
                o.total_amount,
                o.status,
                o.payment_method,
                o.payment_status,
                o.delivery_address,
                o.special_instructions,
                o.created_at,
                o.updated_at,
                u.first_name,
                u.last_name,
                u.email,
                u.phone
            FROM orders o
            LEFT JOIN users u ON o.user_id = u.id
            ORDER BY o.created_at DESC
        `);

        // Get order items for each order
        for (const order of orders) {
            const [items] = await promisePool.execute(`
                SELECT 
                    oi.id,
                    oi.quantity,
                    oi.unit_price,
                    oi.total_price,
                    oi.special_instructions,
                    mi.name as menu_item_name,
                    mi.description as menu_item_description
                FROM order_items oi
                JOIN menu_items mi ON oi.menu_item_id = mi.id
                WHERE oi.order_id = ?
            `, [order.id]);

            order.items = items;
        }

        res.json({ success: true, orders });
    } catch (error) {
        console.error('Error fetching admin orders:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   GET /api/orders/admin/statistics
// @desc    Get order statistics for admin
// @access  Private (Admin)
router.get('/admin/statistics', authenticateAdmin, async (req, res) => {
    try {
        // Total orders
        const [totalOrders] = await promisePool.execute('SELECT COUNT(*) as count FROM orders');
        
        // Orders by status
        const [ordersByStatus] = await promisePool.execute(`
            SELECT status, COUNT(*) as count 
            FROM orders 
            GROUP BY status
        `);
        
        // Today's orders
        const [todayOrders] = await promisePool.execute(`
            SELECT COUNT(*) as count 
            FROM orders 
            WHERE DATE(created_at) = CURDATE()
        `);
        
        // Total revenue
        const [totalRevenue] = await promisePool.execute(`
            SELECT COALESCE(SUM(total_amount), 0) as total 
            FROM orders 
            WHERE status != 'cancelled'
        `);
        
        // Recent orders (last 7 days)
        const [recentOrders] = await promisePool.execute(`
            SELECT COUNT(*) as count 
            FROM orders 
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        `);

        const statistics = {
            totalOrders: totalOrders[0].count,
            todayOrders: todayOrders[0].count,
            totalRevenue: totalRevenue[0].total,
            recentOrders: recentOrders[0].count,
            ordersByStatus: ordersByStatus.reduce((acc, item) => {
                acc[item.status] = item.count;
                return acc;
            }, {})
        };

        res.json({ success: true, statistics });
    } catch (error) {
        console.error('Error fetching order statistics:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order status (admin only)
// @access  Private (Admin)
router.put('/:id/status', authenticateAdmin, [
    body('status').isIn(['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled']).withMessage('Invalid status')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const { status } = req.body;

    try {
        const [result] = await promisePool.execute(
            'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        res.json({ success: true, message: 'Order status updated successfully' });
    } catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   GET /api/orders/:id
// @desc    Get order details (admin only)
// @access  Private (Admin)
router.get('/:id', authenticateAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        // Get order details
        const [orders] = await promisePool.execute(`
            SELECT 
                o.id, o.order_number, o.total_amount, o.status, o.payment_method, 
                o.payment_status, o.delivery_address, o.special_instructions,
                o.created_at, o.updated_at,
                u.first_name, u.last_name, u.email, u.phone
            FROM orders o
            LEFT JOIN users u ON o.user_id = u.id
            WHERE o.id = ?
        `, [id]);

        if (orders.length === 0) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        // Get order items
        const [orderItems] = await promisePool.execute(`
            SELECT 
                oi.id, oi.quantity, oi.unit_price, oi.total_price, oi.special_instructions,
                mi.name, mi.description, mi.image_url
            FROM order_items oi
            JOIN menu_items mi ON oi.menu_item_id = mi.id
            WHERE oi.order_id = ?
        `, [id]);

        const order = orders[0];
        order.items = orderItems;

        res.json({ success: true, order });
    } catch (error) {
        console.error('Error fetching order details:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

module.exports = router;
