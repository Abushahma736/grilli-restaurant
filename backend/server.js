const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const feedbackRoutes = require('./routes/feedback');
const orderRoutes = require('./routes/orders');
const menuRoutes = require('./routes/menu');
const reservationRoutes = require('./routes/reservations');
const customerRoutes = require('./routes/customers');

// Import database
const promisePool = require('./config/database');
const { testConnection } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// CORS FIRST: enable CORS and preflight before any other middleware
app.use(cors({
    origin: ['http://localhost:8000', 'http://127.0.0.1:8000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.options('*', cors());

// Security middleware (after CORS)
app.use(helmet({ crossOriginResourcePolicy: false }));

// Rate limiting (after CORS and helmet)
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000, // Increased from 100 to 1000 requests per 15 minutes
    standardHeaders: true,
    legacyHeaders: false
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'Grilli Restaurant API is running',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// Temporary order storage for demo mode (when DB is not available)
let tempOrders = [];
let tempOrderId = 1;

// Demo order endpoint for when database is not available
app.post('/api/orders/demo', (req, res) => {
    try {
        const orderData = {
            id: tempOrderId++,
            order_number: `ORD-${Date.now()}`,
            items: req.body.items || [],
            total_amount: req.body.total_amount || 0,
            status: 'pending',
            payment_method: req.body.payment_method || 'cash_on_delivery',
            customer_name: req.body.customer_name || 'Guest Customer',
            customer_email: req.body.customer_email || 'guest@example.com',
            delivery_address: req.body.delivery_address || 'Not provided',
            special_instructions: req.body.special_instructions || '',
            created_at: new Date().toISOString()
        };
        
        tempOrders.push(orderData);
        
        res.json({
            success: true,
            message: 'Order placed successfully (Demo Mode)',
            order: orderData
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error placing order: ' + error.message
        });
    }
});

// Get demo orders for admin panel
app.get('/api/orders/demo/admin', (req, res) => {
    res.json({
        success: true,
        orders: tempOrders.reverse(), // Show newest first
        total: tempOrders.length
    });
});

// Update demo order status
app.put('/api/orders/demo/:id/status', (req, res) => {
    const orderId = parseInt(req.params.id);
    const { status } = req.body;
    
    const order = tempOrders.find(o => o.id === orderId);
    if (order) {
        order.status = status;
        order.updated_at = new Date().toISOString();
        res.json({
            success: true,
            message: 'Order status updated',
            order: order
        });
    } else {
        res.status(404).json({
            success: false,
            message: 'Order not found'
        });
    }
});

// Demo menu endpoint
app.get('/api/menu/demo', (req, res) => {
    const demoMenu = {
        'Appetizers': [
            { id: 1, name: 'Greek Salad', price: 25.50, image_url: 'assets/images/menu-1.png', description: 'Tomatoes, cucumber, olives, feta', is_available: true },
            { id: 2, name: 'Olivas Rellenas', price: 25.00, image_url: 'assets/images/menu-5.png', description: 'Avocados with crab meat', is_available: true },
            { id: 3, name: 'Caesar Salad', price: 22.00, image_url: 'assets/images/menu-1.png', description: 'Romaine lettuce with parmesan and croutons', is_available: true },
            { id: 4, name: 'Bruschetta', price: 18.00, image_url: 'assets/images/menu-1.png', description: 'Grilled bread with tomatoes and basil', is_available: true },
            { id: 5, name: 'Chicken Wings', price: 28.00, image_url: 'assets/images/menu-1.png', description: 'Crispy wings with sauces', is_available: true }
        ],
        'Main Course': [
            { id: 6, name: 'Lasagne', price: 40.00, image_url: 'assets/images/menu-2.png', description: 'Classic lasagne', is_available: true },
            { id: 7, name: 'Tokusen Wagyu', price: 39.00, image_url: 'assets/images/menu-4.png', description: 'Premium wagyu', is_available: true },
            { id: 8, name: 'Opu Fish', price: 49.00, image_url: 'assets/images/menu-6.png', description: 'Special fish dish', is_available: true },
            { id: 9, name: 'Grilled Salmon', price: 45.00, image_url: 'assets/images/menu-6.png', description: 'Herb butter salmon', is_available: true },
            { id: 10, name: 'Beef Steak', price: 55.00, image_url: 'assets/images/menu-4.png', description: 'Ribeye steak with vegetables', is_available: true },
            { id: 11, name: 'Chicken Parmesan', price: 35.00, image_url: 'assets/images/menu-2.png', description: 'Breaded chicken with marinara', is_available: true }
        ],
        'Vegetarian': [
            { id: 12, name: 'Butternut Pumpkin', price: 10.00, image_url: 'assets/images/menu-3.png', description: 'Butternut pumpkin dish', is_available: true },
            { id: 13, name: 'Vegetable Stir Fry', price: 24.00, image_url: 'assets/images/menu-3.png', description: 'Seasonal vegetables stir-fry', is_available: true },
            { id: 14, name: 'Mushroom Risotto', price: 32.00, image_url: 'assets/images/menu-3.png', description: 'Creamy risotto with mushrooms', is_available: true },
            { id: 15, name: 'Quinoa Bowl', price: 26.00, image_url: 'assets/images/menu-3.png', description: 'Quinoa with roasted vegetables', is_available: true }
        ],
        'Desserts': [
            { id: 16, name: 'Chocolate Lava Cake', price: 18.00, image_url: 'assets/images/menu-1.png', description: 'Warm chocolate cake with ice cream', is_available: true },
            { id: 17, name: 'Tiramisu', price: 16.00, image_url: 'assets/images/menu-1.png', description: 'Classic tiramisu', is_available: true },
            { id: 18, name: 'Cheesecake', price: 14.00, image_url: 'assets/images/menu-1.png', description: 'New York cheesecake', is_available: true },
            { id: 19, name: 'Ice Cream Sundae', price: 12.00, image_url: 'assets/images/menu-1.png', description: 'Three scoops with toppings', is_available: true }
        ],
        'Beverages': [
            { id: 20, name: 'Fresh Orange Juice', price: 8.00, image_url: 'assets/images/menu-1.png', description: 'Freshly squeezed orange juice', is_available: true },
            { id: 21, name: 'Iced Coffee', price: 6.00, image_url: 'assets/images/menu-1.png', description: 'Cold brew with ice', is_available: true },
            { id: 22, name: 'Green Tea', price: 4.00, image_url: 'assets/images/menu-1.png', description: 'Premium green tea', is_available: true },
            { id: 23, name: 'Sparkling Water', price: 3.00, image_url: 'assets/images/menu-1.png', description: 'Refreshing sparkling water', is_available: true }
        ]
    };
    
    res.json({
        success: true,
        categories: demoMenu
    });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/customers', customerRoutes);

// API base endpoint (helpful for quick manual checks)
app.get('/api', (req, res) => {
    res.json({
        success: true,
        message: 'API base. See /health or /api/* routes.'
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'API endpoint not found'
    });
});

// Global error handler
app.use((error, req, res, next) => {
    console.error('Global error handler:', error);
    
    res.status(error.status || 500).json({
        success: false,
        message: error.message || 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
});

// Start server
const startServer = async () => {
    try {
        // Test database connection
        const dbConnected = await testConnection();
        if (!dbConnected) {
            console.warn('⚠️ Database connection failed. Server will start in limited mode.');
            console.warn('⚠️ Some features may not work without database connection.');
        }
        // Seed categories and menu items if missing
        try {
            await seedInitialMenu();
        } catch (e) {
            console.warn('⚠️ Menu seed skipped:', e.message);
        }

        app.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`📊 Health check: http://localhost:${PORT}/health`);
            console.log(`🔗 API Base URL: http://localhost:${PORT}/api`);
            console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
};

// Handle graceful shutdown
process.on('SIGTERM', () => {
    console.log('🛑 SIGTERM received. Shutting down gracefully...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('🛑 SIGINT received. Shutting down gracefully...');
    process.exit(0);
});

startServer();

// Seed helper to ensure all frontend menu items exist in DB
async function seedInitialMenu() {
    const itemsByCategory = {
        'Appetizers': [
            { name: 'Greek Salad', price: 25.50, image_url: 'assets/images/menu-1.png', description: 'Tomatoes, cucumber, olives, feta' },
            { name: 'Olivas Rellenas', price: 25.00, image_url: 'assets/images/menu-5.png', description: 'Avocados with crab meat' },
            { name: 'Caesar Salad', price: 22.00, image_url: 'assets/images/menu-1.png', description: 'Romaine lettuce with parmesan and croutons' },
            { name: 'Bruschetta', price: 18.00, image_url: 'assets/images/menu-1.png', description: 'Grilled bread with tomatoes and basil' },
            { name: 'Chicken Wings', price: 28.00, image_url: 'assets/images/menu-1.png', description: 'Crispy wings with sauces' }
        ],
        'Main Course': [
            { name: 'Lasagne', price: 40.00, image_url: 'assets/images/menu-2.png', description: 'Classic lasagne' },
            { name: 'Tokusen Wagyu', price: 39.00, image_url: 'assets/images/menu-4.png', description: 'Premium wagyu' },
            { name: 'Opu Fish', price: 49.00, image_url: 'assets/images/menu-6.png', description: 'Special fish dish' },
            { name: 'Grilled Salmon', price: 45.00, image_url: 'assets/images/menu-6.png', description: 'Herb butter salmon' },
            { name: 'Beef Steak', price: 55.00, image_url: 'assets/images/menu-4.png', description: 'Ribeye steak with vegetables' },
            { name: 'Chicken Parmesan', price: 35.00, image_url: 'assets/images/menu-2.png', description: 'Breaded chicken with marinara' }
        ],
        'Vegetarian': [
            { name: 'Butternut Pumpkin', price: 10.00, image_url: 'assets/images/menu-3.png', description: 'Butternut pumpkin dish' },
            { name: 'Vegetable Stir Fry', price: 24.00, image_url: 'assets/images/menu-3.png', description: 'Seasonal vegetables stir-fry' },
            { name: 'Mushroom Risotto', price: 32.00, image_url: 'assets/images/menu-3.png', description: 'Creamy risotto with mushrooms' },
            { name: 'Quinoa Bowl', price: 26.00, image_url: 'assets/images/menu-3.png', description: 'Quinoa with roasted vegetables' }
        ],
        'Desserts': [
            { name: 'Chocolate Lava Cake', price: 18.00, image_url: 'assets/images/menu-1.png', description: 'Warm chocolate cake with ice cream' },
            { name: 'Tiramisu', price: 16.00, image_url: 'assets/images/menu-1.png', description: 'Classic tiramisu' },
            { name: 'Cheesecake', price: 14.00, image_url: 'assets/images/menu-1.png', description: 'New York cheesecake' },
            { name: 'Ice Cream Sundae', price: 12.00, image_url: 'assets/images/menu-1.png', description: 'Three scoops with toppings' }
        ],
        'Beverages': [
            { name: 'Fresh Orange Juice', price: 8.00, image_url: 'assets/images/menu-1.png', description: 'Freshly squeezed orange juice' },
            { name: 'Iced Coffee', price: 6.00, image_url: 'assets/images/menu-1.png', description: 'Cold brew with ice' },
            { name: 'Green Tea', price: 4.00, image_url: 'assets/images/menu-1.png', description: 'Premium green tea' },
            { name: 'Sparkling Water', price: 3.00, image_url: 'assets/images/menu-1.png', description: 'Refreshing sparkling water' }
        ]
    };

    // Ensure categories
    for (const categoryName of Object.keys(itemsByCategory)) {
        let [rows] = await promisePool.execute('SELECT id FROM categories WHERE name = ?', [categoryName]);
        let categoryId;
        if (rows.length === 0) {
            const [ins] = await promisePool.execute('INSERT INTO categories (name) VALUES (?)', [categoryName]);
            categoryId = ins.insertId;
        } else {
            categoryId = rows[0].id;
        }

        // Upsert items
        for (const item of itemsByCategory[categoryName]) {
            const [exists] = await promisePool.execute('SELECT id FROM menu_items WHERE name = ?', [item.name]);
            if (exists.length === 0) {
                await promisePool.execute(
                    'INSERT INTO menu_items (category_id, name, description, price, image_url, is_available, preparation_time) VALUES (?, ?, ?, ?, ?, TRUE, 15)',
                    [categoryId, item.name, item.description, item.price, item.image_url]
                );
            }
        }
    }

    console.log('✅ Menu items ensured.');
}
