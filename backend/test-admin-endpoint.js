const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

async function testAdminEndpoint() {
    try {
        console.log('Testing admin endpoint...');
        
        const response = await fetch('http://localhost:3000/api/reservations/admin/all', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer demo-admin-token'
            }
        });
        
        const data = await response.json();
        console.log('Response status:', response.status);
        console.log('Response data:', JSON.stringify(data, null, 2));
        
    } catch (error) {
        console.error('Error testing admin endpoint:', error.message);
    }
}

testAdminEndpoint();
