require('dotenv').config();
const mongoose = require('mongoose');

const mongoUri = process.env.MONGO_URI;

mongoose.connect(mongoUri)
  .then(async () => {
    console.log('Connected to MongoDB.');
    // Fetch raw config document
    const db = mongoose.connection.db;
    const configs = await db.collection('configs').find({}).toArray();
    
    if (configs.length > 0) {
      const oldConfig = configs[0];
      console.log('Old config found:', JSON.stringify(oldConfig, null, 2));
      
      const groqKey = (oldConfig.groqApiKeys && oldConfig.groqApiKeys.length > 0) ? oldConfig.groqApiKeys[0] : '';
      const ttsKey = oldConfig.googleTtsApiKey || '';
      
      const updateDoc = {
        $set: {
          'resume.groqApiKey': groqKey,
          'webgl.groqApiKey': groqKey,
          'careerCoach.groqApiKey': groqKey,
          'vguard.groqSttApiKey': groqKey,
          'vguard.ttsApiKey': ttsKey,
        }
      };
      
      await db.collection('configs').updateOne({ _id: oldConfig._id }, updateDoc);
      console.log('Migration successful. Old keys copied to new nested structure.');
    } else {
      console.log('No config found in database.');
    }
    
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
