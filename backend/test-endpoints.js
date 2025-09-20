/**
 * Simple endpoint testing script for Grilli Restaurant API
 * Run with: node test-endpoints.js
 */

const promisePool = require('./config/database');

async function testDatabaseConnection() {
    console.log('🔍 Testing database connection...');
    try {
        const [rows] = await promisePool.execute('SELECT 1 as test');
        console.log('✅ Database connection successful');
        return true;
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        return false;
    }
}

async function testEndpoints() {
    console.log('\n🧪 Testing API endpoints...\n');
    
    const baseURL = 'http://localhost:3000';
    
    const tests = [
        {
            name: 'Health Check',
            method: 'GET',
            endpoint: '/health'
        },
        {
            name: 'Get Menu Items',
            method: 'GET',
            endpoint: '/api/menu'
        },
        {
            name: 'Get Menu Categories',
            method: 'GET',
            endpoint: '/api/menu/categories'
        },
        {
            name: 'Get Public Feedback',
            method: 'GET',
            endpoint: '/api/feedback/public'
        }
    ];

    const results = [];

    for (const test of tests) {
        try {
            console.log(`Testing: ${test.name}...`);
            
            const response = await fetch(`${baseURL}${test.endpoint}`, {
                method: test.method,
                headers: {
                    'Content-Type': 'application/json'
                },
                ...(test.body && { body: JSON.stringify(test.body) })
            });

            const data = await response.json();
            
            if (response.ok) {
                console.log(`✅ ${test.name} - Status: ${response.status}`);
                results.push({ ...test, status: 'PASS', statusCode: response.status });
            } else {
                console.log(`❌ ${test.name} - Status: ${response.status}, Message: ${data.message}`);
                results.push({ ...test, status: 'FAIL', statusCode: response.status, error: data.message });
            }
        } catch (error) {
            console.log(`❌ ${test.name} - Error: ${error.message}`);
            results.push({ ...test, status: 'ERROR', error: error.message });
        }
    }

    return results;
}

async function testAuthEndpoints() {
    console.log('\n🔐 Testing authentication endpoints...\n');
    
    const baseURL = 'http://localhost:3000';
    
    // Test user registration
    console.log('Testing user registration...');
    try {
        const testUser = {
            email: `test_${Date.now()}@example.com`,
            password: 'testpassword123',
            firstName: 'Test',
            lastName: 'User'
        };

        const registerResponse = await fetch(`${baseURL}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(testUser)
        });

        const registerData = await registerResponse.json();
        
        if (registerResponse.ok) {
            console.log('✅ User registration successful');
            
            // Test login with the registered user
            console.log('Testing user login...');
            const loginResponse = await fetch(`${baseURL}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: testUser.email,
                    password: testUser.password
                })
            });

            const loginData = await loginResponse.json();
            
            if (loginResponse.ok) {
                console.log('✅ User login successful');
                
                // Test getting profile
                console.log('Testing get profile...');
                const profileResponse = await fetch(`${baseURL}/api/auth/profile`, {
                    headers: { 
                        'Authorization': `Bearer ${loginData.data.token}`,
                        'Content-Type': 'application/json' 
                    }
                });

                if (profileResponse.ok) {
                    console.log('✅ Get profile successful');
                } else {
                    console.log('❌ Get profile failed');
                }
                
            } else {
                console.log('❌ User login failed:', loginData.message);
            }
        } else {
            console.log('❌ User registration failed:', registerData.message);
        }
    } catch (error) {
        console.log('❌ Auth testing error:', error.message);
    }
}

async function runAllTests() {
    console.log('🚀 Starting Grilli Restaurant API Tests\n');
    
    // Test database connection first
    const dbConnected = await testDatabaseConnection();
    
    if (!dbConnected) {
        console.log('❌ Cannot proceed with API tests - database connection failed');
        process.exit(1);
    }

    // Test public endpoints
    const endpointResults = await testEndpoints();
    
    // Test auth endpoints
    await testAuthEndpoints();
    
    // Summary
    console.log('\n📊 Test Summary:');
    console.log('================');
    
    const passed = endpointResults.filter(r => r.status === 'PASS').length;
    const failed = endpointResults.filter(r => r.status === 'FAIL').length;
    const errors = endpointResults.filter(r => r.status === 'ERROR').length;
    
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`💥 Errors: ${errors}`);
    console.log(`📊 Total: ${endpointResults.length}`);
    
    if (failed === 0 && errors === 0) {
        console.log('\n🎉 All tests passed!');
    } else {
        console.log('\n⚠️  Some tests failed. Check the output above for details.');
    }
}

// Check if fetch is available (Node.js 18+)
if (typeof fetch === 'undefined') {
    console.log('❌ This script requires Node.js 18+ for fetch API support.');
    console.log('💡 Alternative: Install node-fetch package or upgrade Node.js');
    process.exit(1);
}

// Run tests
runAllTests().catch(error => {
    console.error('💥 Test suite failed:', error);
    process.exit(1);
});
