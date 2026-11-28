const fs = require('fs');
const path = require('path');

const initDataPath = path.join(__dirname, 'client', 'src', 'services', 'initialData.js');
let content = fs.readFileSync(initDataPath, 'utf8');

const dishesDir = path.join(__dirname, 'client', 'public', 'dishes');
const files = fs.readdirSync(dishesDir);

let updatedCount = 0;
files.forEach(f => {
  const id = f.replace('.jpg', '');
  const pattern = new RegExp(`("id":\\s*${id},[\\s\\S]*?"image":\\s*")[^"]+(")`, 'g');
  if (pattern.test(content)) {
    content = content.replace(pattern, `$1/dishes/${id}.jpg$2`);
    updatedCount++;
  }
});

fs.writeFileSync(initDataPath, content, 'utf8');
console.log(`Updated initialData.js with ${updatedCount} hardcoded dish image paths.`);
