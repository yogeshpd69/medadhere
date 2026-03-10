
require('dotenv').config();
console.log('PORT:', process.env.PORT);
console.log('FIREBASE_SERVICE_ACCOUNT_PATH:', process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
console.log('Resolved Path:', require('path').resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH || ''));
