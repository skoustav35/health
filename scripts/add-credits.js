const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getDatabase } = require('firebase-admin/database');
const fs = require('fs');

const envRaw = fs.readFileSync('.env.local', 'utf8');
const env = {};
for (const line of envRaw.split('\n')) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i > 0) env[t.slice(0, i)] = t.slice(i + 1);
}

const saKey = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_KEY);
if (saKey.private_key) saKey.private_key = saKey.private_key.replace(/\\n/g, '\n').replace(/"/g, '');

const app = getApps().length > 0 ? getApps()[0] : initializeApp({
  credential: cert(saKey),
  databaseURL: env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
});

const auth = getAuth(app);
const db = getDatabase(app);

async function main() {
  const email = process.argv[2];
  const amount = parseFloat(process.argv[3]) || 10;

  if (!email) {
    console.error('Usage: node scripts/add-credits.js <email> [amount]');
    process.exit(1);
  }

  console.log(`Looking up user: ${email}`);
  const user = await auth.getUserByEmail(email);
  console.log('UID:', user.uid);

  const snap = await db.ref('billing/' + user.uid + '/credits').get();
  const current = snap.val() || 0;
  console.log('Current credits:', current);

  await db.ref('billing/' + user.uid).transaction(curr => {
    const c = curr || {};
    const cur = typeof c.credits === 'number' ? c.credits : 0;
    return { ...c, credits: Number((cur + amount).toFixed(2)), lastUpdated: Date.now() };
  });

  const snap2 = await db.ref('billing/' + user.uid + '/credits').get();
  console.log('New balance:', snap2.val());
}

main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
