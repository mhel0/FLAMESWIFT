// Test Network Connectivity for Mobile App
const axios = require('axios');

const API_BASE_URL = 'http://192.168.31.93:3000';

async function testNetworkConnectivity() {
  console.log('🌐 Testing Network Connectivity for Mobile App...\n');
  console.log(`📡 API Base URL: ${API_BASE_URL}\n`);

  try {
    // Test 1: Health check
    console.log('1. Testing health endpoint...');
    const healthResponse = await axios.get(`${API_BASE_URL}/api/health`);
    console.log('✅ Health check successful');
    console.log('   Response:', healthResponse.data);

    // Test 2: Login endpoint (simulating mobile app request)
    console.log('\n2. Testing login endpoint...');
    try {
      const loginResponse = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        email: 'admin',
        password: 'admin123'
      }, {
        headers: {
          'Content-Type': 'application/json',
          // Simulate mobile app headers
          'User-Agent': 'Expo/1.0.0'
        }
      });

      console.log('✅ Login successful');
      console.log('   Token received:', loginResponse.data.data?.token ? 'Yes' : 'No');
      console.log('   User role:', loginResponse.data.data?.user?.role);
    } catch (loginError) {
      if (loginError.response?.status === 401) {
        console.log('⚠️  Login returned 401 (Invalid credentials) - this is expected for wrong credentials');
        console.log('   This means the endpoint is reachable and working correctly');
      } else {
        throw loginError;
      }
    }

    // Test 3: Products endpoint
    console.log('\n3. Testing products endpoint...');
    const productsResponse = await axios.get(`${API_BASE_URL}/api/products`);
    console.log('✅ Products endpoint accessible');
    console.log('   Status:', productsResponse.status);

    console.log('\n🎉 NETWORK CONNECTIVITY TEST PASSED!');
    console.log('\n📱 Your mobile app should now be able to connect to the backend.');
    console.log('\n🔧 If you still get network errors in the app:');
    console.log('   1. Make sure your mobile device/emulator is on the same WiFi network');
    console.log('   2. Restart the Expo development server');
    console.log('   3. Clear Expo cache: npx expo start --clear');
    console.log('   4. Try using your computer\'s IP address in the app');

    return true;

  } catch (error) {
    console.error('❌ Network connectivity test failed:', error.message);

    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔍 Possible issues:');
      console.log('   - Backend server is not running');
      console.log('   - Firewall is blocking the connection');
      console.log('   - Wrong IP address or port');
    } else if (error.code === 'ENOTFOUND') {
      console.log('\n🔍 Possible issues:');
      console.log('   - IP address is not reachable');
      console.log('   - Network configuration issue');
    }

    return false;
  }
}

// Run the test
testNetworkConnectivity();