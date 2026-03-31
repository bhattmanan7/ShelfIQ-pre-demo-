const https = require('https');
const urls = [
  'https://storage.googleapis.com/tfjs-models/mobilenet_v2_1.0_224/model.json',
  'https://storage.googleapis.com/tfjs-models/tfjs/mobilenet_v2_1.0_224/model.json',
  'https://storage.googleapis.com/tfjs-models/tfjs/mobilenet_v2_1.0_224_1/model.json',
  'https://storage.googleapis.com/tfjs-models/tfjs/mobilenet_v2_1.0_224/model.json?alt=media'
];
let done = 0;
urls.forEach(url => {
  https.get(url, res => {
    console.log(url, res.statusCode, res.headers['content-type']);
    res.on('data', () => {});
    res.on('end', () => { done += 1; if (done === urls.length) process.exit(0); });
  }).on('error', e => { console.error(url, 'ERR', e.message); done += 1; if (done === urls.length) process.exit(1); });
});
