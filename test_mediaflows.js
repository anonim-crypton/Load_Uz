const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: 'mediaflows_8cf6b593-b61f-4be5-819f-29570ee735ab',
  api_key: '953343216725391',
  api_secret: 'iF4hHlfBaYj-3Ntk34ke0iK0ScI'
});

const testBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

console.log("Testing upload with mediaflows cloud name...");
cloudinary.uploader.upload(testBase64, {
  folder: 'test_folder',
  resource_type: 'image'
})
.then(result => {
  console.log("Upload SUCCESSFUL!");
  console.log("URL:", result.secure_url);
})
.catch(err => {
  console.error("Upload FAILED:", err);
});
