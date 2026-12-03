const fs = require('fs');
const path = require('path');
const https = require('https');

const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'products');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// URLs from Unsplash for Japanese food
const images = {
  'tori-paitan-ramen.jpg': 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600&q=80',
  'spicy-miso-ramen.jpg': 'https://images.unsplash.com/photo-1591814468924-caf88d1232e1?w=600&q=80',
  'salmon-mentai-roll.jpg': 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=600&q=80',
  'california-roll.jpg': 'https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?w=600&q=80',
  'katsu-curry-bento.jpg': 'https://images.unsplash.com/photo-1607301406259-dfb186e15de8?w=600&q=80',
  'beef-gyudon.jpg': 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80',
  'takoyaki-osaka.jpg': 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600&q=80',
  'gyoza-ayam.jpg': 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=600&q=80',
  'uji-matcha-latte.jpg': 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=600&q=80',
  'cold-ocha.jpg': 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=600&q=80'
};

// 1x1 transparent PNG fallback if offline
const fallbackPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

async function download(name, url) {
  const filePath = path.join(uploadDir, name);
  return new Promise((resolve) => {
    https.get(url, (res) => {
      if (res.statusCode === 200 || res.statusCode === 301 || res.statusCode === 302) {
        if (res.statusCode === 301 || res.statusCode === 302) {
          https.get(res.headers.location, (redRes) => {
            const stream = fs.createWriteStream(filePath);
            redRes.pipe(stream);
            stream.on('finish', () => { stream.close(); resolve(true); });
          }).on('error', () => {
            fs.writeFileSync(filePath, fallbackPng);
            resolve(false);
          });
        } else {
          const stream = fs.createWriteStream(filePath);
          res.pipe(stream);
          stream.on('finish', () => { stream.close(); resolve(true); });
        }
      } else {
        fs.writeFileSync(filePath, fallbackPng);
        resolve(false);
      }
    }).on('error', () => {
      fs.writeFileSync(filePath, fallbackPng);
      resolve(false);
    });
  });
}

(async () => {
  console.log('Generating / Downloading sample images...');
  for (const [name, url] of Object.entries(images)) {
    try {
      await download(name, url);
      console.log(`Saved: ${name}`);
    } catch {
      fs.writeFileSync(path.join(uploadDir, name), fallbackPng);
    }
  }
  console.log('Sample images ready in uploads/products!');
})();
