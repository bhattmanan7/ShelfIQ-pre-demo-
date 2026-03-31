const https = require('https');
const url = 'https://storage.googleapis.com/tfjs-models/mobilenet_v2_1.0_224/model.json';
https.get(url, res => {
  console.log(res.statusCode);
  console.log(res.headers['content-type']);
  res.on('data', () => {});
  res.on('end', () => process.exit(0));
}).on('error', e => {
  console.error('ERR', e.message);
  process.exit(1);
});
