const mongoose = require('mongoose');

const cloudMongoURI = 'mongodb+srv://ozodbekusmonqulov7777_db_user:auKevoO44jU2xnlP@cluster0.zpvm8ls.mongodb.net/tezkor_yukchi?retryWrites=true&w=majority&appName=Cluster0';

async function fetchDocs() {
  try {
    await mongoose.connect(cloudMongoURI);
    const adminDb = mongoose.connection.client.db().admin();
    const dbs = await adminDb.listDatabases();
    console.log('--- DATABASES ---');
    for (const dbInfo of dbs.databases) {
      console.log(`Database: ${dbInfo.name}`);
      const db = mongoose.connection.client.db(dbInfo.name);
      const collections = await db.listCollections().toArray();
      for (const coll of collections) {
        const count = await db.collection(coll.name).countDocuments();
        console.log(`  - ${coll.name}: ${count} documents`);
        if (coll.name === 'cargos' || coll.name === 'cargoes') {
          const docs = await db.collection(coll.name).find({}).toArray();
          for (const d of docs) {
            console.log(`    Cargo ID: ${d._id}, images:`, d.images);
          }
        }
        if (coll.name === 'users') {
          const docs = await db.collection(coll.name).find({}).toArray();
          for (const d of docs) {
            console.log(`    User ID: ${d._id}, phone: ${d.phone_number}, face_image:`, d.face_image ? d.face_image.substring(0, 50) : null);
          }
        }
      }
    }
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

fetchDocs();
