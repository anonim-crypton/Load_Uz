const cloudinary = require('cloudinary').v2;

const apiKey = '953343216725391';
const apiSecret = 'iF4hHlfBaYj-3Ntk34ke0iK0ScI';

const candidates = [
  'dnyohpsic',
  'ozodbekusmonqulov7777',
  'ozodbekusmonqulov966',
  'ozodbek',
  'load-uz',
  'load_uz',
  'loaduz',
  'tezkoryukchi',
  'tezkor-yukchi',
  'tezkor_yukchi',
  'load-uz-img-database',
  'tezkoryukchinew',
  'ozodbek-usmonqulov',
  'ozodbekusmonqulov'
];

const testBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

async function testAll() {
  for (const cloud of candidates) {
    console.log(`Testing cloud_name: "${cloud}"...`);
    cloudinary.config({
      cloud_name: cloud,
      api_key: apiKey,
      api_secret: apiSecret
    });

    try {
      const result = await cloudinary.uploader.upload(testBase64, {
        folder: 'test_folder',
        resource_type: 'image'
      });
      console.log(`>>> SUCCESS with cloud_name: "${cloud}"! URL: ${result.secure_url}`);
      return; // Stop if we found a working one
    } catch (err) {
      console.log(`Failed for "${cloud}": ${err.message || err}`);
    }
  }
  console.log("Finished testing all candidates.");
}

testAll();
