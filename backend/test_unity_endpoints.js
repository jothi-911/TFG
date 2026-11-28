const axios = require('axios');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const BASE_URL = 'https://metaverse-tfg.onrender.com';

async function runTests() {
  try {
    console.log('Testing Unity Endpoints locally...');
    
    // 1. Register a test user to get a token
    const registerRes = await axios.post(`${BASE_URL}/api/auth/register`, {
      name: 'TestUser',
      email: `test${Date.now()}@example.com`,
      password: 'password123'
    });
    const token = registerRes.data.token;
    console.log('✅ Registered test user, token acquired');

    // 2. Test generate-report
    console.log('Testing /api/reports/generate-report...');
    const generatePayload = {
      model: 'llama3-8b-8192',
      messages: [{ role: 'user', content: 'Say {"scores": {"communication": 85, "confidence": 90, "technicalSkills": 80, "problemSolving": 88}, "strengths": ["Great communication"], "areasToImprove": ["Speak slower"], "questionReview": [], "summary": "Overall good.", "overallScore": 86} as a valid JSON object.' }],
      response_format: { type: 'json_object' }
    };
    
    const groqRes = await axios.post(`${BASE_URL}/api/reports/generate-report`, generatePayload, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✅ Groq Proxy Response received:', groqRes.data.choices[0].message.content);
    
    // 3. Test report saving
    console.log('Testing /api/reports/report...');
    const parsedData = JSON.parse(groqRes.data.choices[0].message.content);
    parsedData.jobTitle = 'Frontend Developer';

    const saveRes = await axios.post(`${BASE_URL}/api/reports/report`, parsedData, {
      headers: { Authorization: `Bearer ${token}` }
    });

    console.log('✅ Report save response:', saveRes.data);
    
    if (saveRes.data.success && saveRes.data.message === 'Report Saved Successfully') {
      console.log('🎉 ALL UNITY ENDPOINTS WORKING PERFECTLY');
    }

  } catch (err) {
    console.error('❌ Test failed:', err.response ? err.response.data : err.message);
  }
}

runTests();
