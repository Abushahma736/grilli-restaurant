const mysql = require('mysql2/promise');

async function checkReservations() {
    try {
        // Create connection
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'Abush#123',
            database: 'grilli_restaurant'
        });

        console.log('Connected to MySQL database');

        // Check reservations
        const [reservations] = await connection.execute(
            'SELECT * FROM reservations ORDER BY created_at DESC LIMIT 10'
        );

        console.log('\n=== Recent Reservations ===');
        if (reservations.length === 0) {
            console.log('No reservations found in database');
        } else {
            reservations.forEach((reservation, index) => {
                console.log(`\n${index + 1}. Reservation ID: ${reservation.id}`);
                console.log(`   Name: ${reservation.name}`);
                console.log(`   Email: ${reservation.email}`);
                console.log(`   Phone: ${reservation.phone}`);
                console.log(`   Date: ${reservation.date}`);
                console.log(`   Time: ${reservation.time}`);
                console.log(`   Party Size: ${reservation.party_size}`);
                console.log(`   Status: ${reservation.status}`);
                console.log(`   Special Requests: ${reservation.special_requests || 'None'}`);
                console.log(`   Created: ${reservation.created_at}`);
            });
        }

        // Check total count
        const [countResult] = await connection.execute(
            'SELECT COUNT(*) as total FROM reservations'
        );
        console.log(`\nTotal Reservations: ${countResult[0].total}`);

        // Check by status
        const [statusCount] = await connection.execute(
            'SELECT status, COUNT(*) as count FROM reservations GROUP BY status'
        );
        console.log('\nReservations by Status:');
        statusCount.forEach(row => {
            console.log(`  ${row.status}: ${row.count}`);
        });

        await connection.end();
        console.log('\nDatabase connection closed');

    } catch (error) {
        console.error('Error checking reservations:', error);
    }
}

checkReservations();
