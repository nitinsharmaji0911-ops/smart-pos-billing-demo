const fs = require('fs');
const path = require('path');
const { initializeApp } = require('./client/node_modules/firebase/app');
const { getFirestore, doc, setDoc } = require('./client/node_modules/firebase/firestore');

const firebaseConfig = {
  apiKey: "AIzaSyAlcgUOXW8tYizC1V7jw9TPHHkpq1ISM-Q",
  authDomain: "billing-app-7ffda.firebaseapp.com",
  projectId: "billing-app-7ffda",
  storageBucket: "billing-app-7ffda.firebasestorage.app",
  messagingSenderId: "81285177820",
  appId: "1:81285177820:web:e71fced8fc24ad63572f19"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function main() {
  const parts = ['matches_part1.json', 'matches_part2.json', 'matches_part3.json'];
  let allMatches = {};

  for (const part of parts) {
    if (fs.existsSync(part)) {
      try {
        const data = JSON.parse(fs.readFileSync(part, 'utf8'));
        Object.assign(allMatches, data);
        console.log(`Loaded ${Object.keys(data).length} matches from ${part}`);
      } catch (e) {
        console.error(`Error reading ${part}:`, e.message);
      }
    }
  }

  const entries = Object.entries(allMatches);
  console.log(`Total matched files to process: ${entries.length}`);

  let successCount = 0;
  for (let i = 0; i < entries.length; i++) {
    const [fileName, matchInfo] = entries[i];
    const dishId = matchInfo.dishId || matchInfo.id;
    const dishName = matchInfo.dishName || matchInfo.name;
    const imgPath = path.join('dish-images', fileName);

    if (!fs.existsSync(imgPath) || !dishId) continue;

    try {
      const buffer = fs.readFileSync(imgPath);
      const base64 = buffer.toString('base64');
      const dataUrl = `data:image/jpeg;base64,${base64}`;

      await setDoc(doc(db, "products", String(dishId)), {
        image: dataUrl
      }, { merge: true });

      successCount++;
      console.log(`[${successCount}/${entries.length}] Dish #${dishId} (${dishName}) updated with ${fileName} (${Math.round(buffer.length/1024)} KB)`);

      // Gentle pause to avoid rate limits
      await sleep(600);
    } catch (err) {
      console.error(`Failed to update dish #${dishId}:`, err.message);
      await sleep(1500);
    }
  }

  console.log(`\n🎉 COMPLETED: Successfully updated ${successCount} dishes in Firestore!`);
  process.exit(0);
}

main().catch(err => {
  console.error("Fatal error:", err);
  process.exit(1);
});
