import axios from 'axios';

async function testOrgLogin() {
  try {
    console.log('Testing organization login...');
    
    // Test avec des credentials qui n'existent probablement pas
    const response = await axios.post('http://localhost:3000/organization/login', {
      email: 'test@test.com',
      password: 'test123'
    });
    
    console.log('Success:', response.data);
  } catch (error) {
    console.log('Error status:', error.response?.status);
    console.log('Error message:', error.response?.data);
  }
}

testOrgLogin();
