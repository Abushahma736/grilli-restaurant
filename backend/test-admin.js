const mysql = require('mysql2/promise');

async function testAdminReservations() {
    try {
        // Test database connection
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'Abush#123',
            database: 'grilli_restaurant'
        });

        console.log('Database connected successfully');

        // Test the exact query from the admin route
        const query = `
            SELECT 
                r.id, r.name, r.email, r.phone, r.date, r.time, 
                r.party_size, r.status, r.special_requests, 
                r.created_at, r.updated_at,
                u.first_name, u.last_name, u.email as user_email
            FROM reservations r
            LEFT JOIN users u ON r.user_id = u.id
            ORDER BY r.date DESC, r.time DESC LIMIT 50 OFFSET 0
        `;

        const [reservations] = await connection.execute(query);
        console.log('Reservations found:', reservations.length);
        console.log('First reservation:', reservations[0]);

        await connection.end();
    } catch (error) {
        console.error('Error:', error.message);
        console.error('Stack:', error.stack);
    }
}

testAdminReservations();
