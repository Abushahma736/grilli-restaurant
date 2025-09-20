const bcrypt = require('bcryptjs');
const promisePool = require('../config/database');

async function createTestUser() {
    try {
        console.log('Creating test user...');
        
        // Check if user already exists
        const [existingUsers] = await promisePool.execute(
            'SELECT id FROM users WHERE email = ?',
            ['test@grilli.com']
        );
        
        if (existingUsers.length > 0) {
            console.log('Test user already exists');
            return;
        }
        
        // Hash password
        const hashedPassword = await bcrypt.hash('test123', 12);
        
        // Insert test user
        const [result] = await promisePool.execute(
            'INSERT INTO users (email, password, first_name, last_name, phone, address) VALUES (?, ?, ?, ?, ?, ?)',
            ['test@grilli.com', hashedPassword, 'Test', 'User', '+1 234 567 8900', '123 Demo Street, Demo City']
        );
        
        console.log('Test user created successfully with ID:', result.insertId);
        console.log('Email: test@grilli.com');
        console.log('Password: test123');
        
    } catch (error) {
        console.error('Error creating test user:', error);
    }
}

// Run if called directly
if (require.main === module) {
    createTestUser().then(() => {
        process.exit(0);
    });
}

module.exports = createTestUser;
