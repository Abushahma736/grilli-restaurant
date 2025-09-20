// Simple test to check if reservations are being saved
const mysql = require('mysql2/promise');

async function testReservations() {
    try {
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'Abush#123',
            database: 'grilli_restaurant'
        });

        console.log('✅ Connected to MySQL database');

        // Check if reservations table exists
        const [tables] = await connection.execute("SHOW TABLES LIKE 'reservations'");
        if (tables.length === 0) {
            console.log('❌ Reservations table does not exist');
            return;
        }

        // Get all reservations
        const [reservations] = await connection.execute(
            'SELECT * FROM reservations ORDER BY created_at DESC LIMIT 5'
        );

        console.log(`\n📊 Found ${reservations.length} reservations in database:`);
        
        if (reservations.length === 0) {
            console.log('ℹ️  No reservations found. Try making a reservation from the website.');
        } else {
            reservations.forEach((reservation, index) => {
                console.log(`\n${index + 1}. Reservation #${reservation.id}`);
                console.log(`   👤 Name: ${reservation.name}`);
                console.log(`   📧 Email: ${reservation.email}`);
                console.log(`   📞 Phone: ${reservation.phone}`);
                console.log(`   📅 Date: ${reservation.date}`);
                console.log(`   🕐 Time: ${reservation.time}`);
                console.log(`   👥 Party Size: ${reservation.party_size}`);
                console.log(`   📊 Status: ${reservation.status}`);
                console.log(`   📝 Special Requests: ${reservation.special_requests || 'None'}`);
                console.log(`   ⏰ Created: ${reservation.created_at}`);
            });
        }

        // Get statistics
        const [stats] = await connection.execute(
            'SELECT status, COUNT(*) as count FROM reservations GROUP BY status'
        );
        
        console.log('\n📈 Reservation Statistics:');
        stats.forEach(stat => {
            console.log(`   ${stat.status}: ${stat.count}`);
        });

        await connection.end();
        console.log('\n✅ Database connection closed');

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.log('\n💡 Make sure:');
        console.log('   1. MySQL server is running');
        console.log('   2. Database "grilli_restaurant" exists');
        console.log('   3. Password is correct (Abush#123)');
    }
}

testReservations();
