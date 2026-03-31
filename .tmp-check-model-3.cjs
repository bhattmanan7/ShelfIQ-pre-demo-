const https = require('https');
const urls = [
  'https://tfhub.dev/google/imagenet/mobilenet_v2_100_224/classification/2?tfjs-format=file',
  'https://tfhub.dev/google/imagenet/mobilenet_v2_050_224/classification/2?tfjs-format=file',
  'https://tfhub.dev/google/imagenet/mobilenet_v2_075_224/classification/2?tfjs-format=file'
];
let done = 0;
urls.forEach(url => {
  https.get(url, res => {
    console.log('URL:', url);
    console.log('Status:', res.statusCode);
    console.log('Location:', res.headers.location);
    console.log('Content-Type:', res.headers['content-type']);
    res.on('data', () => {});
    res.on('end', () => {
      done += 1;
      if (done === urls.length) process.exit(0);
    });
  }).on('error', e => {
    console.error(url, 'ERR', e.message);
    done += 1;
    if (done === urls.length) process.exit(1);
  });
});
