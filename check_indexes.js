const mongoose = require('mongoose');

async function run() {
  await mongoose.connect('mongodb+srv://shohruhbnn:123@cluster0.bmdq8.mongodb.net/tezkor_yukchi?retryWrites=true&w=majority&appName=Cluster0');
  
  const User = mongoose.model('User', new mongoose.Schema({}));
  const indexes = await User.collection.indexes();
  console.log('User Indexes:', JSON.stringify(indexes, null, 2));

  mongoose.connection.close();
}

run();
