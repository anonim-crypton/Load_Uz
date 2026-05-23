const mongoose = require('mongoose');

const cloudMongoURI = 'mongodb+srv://ozodbekusmonqulov7777_db_user:auKevoO44jU2xnlP@cluster0.zpvm8ls.mongodb.net/tezkor_yukchi?retryWrites=true&w=majority&appName=Cluster0';

async function inspectDB() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(cloudMongoURI);
    console.log('Connected! Fetching collections...');
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    console.log('Collections list:');
    for (const coll of collections) {
      const count = await db.collection(coll.name).countDocuments();
      console.log(` - ${coll.name}: ${count} documents`);
    }
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

inspectDB();
