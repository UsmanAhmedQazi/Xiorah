const bcrypt = require('bcryptjs');
const password = process.argv[2];
if (!password) { console.log('Usage: npm run hash -- "YourStrongPassword"'); process.exit(1); }
console.log('ADMIN_PASSWORD_HASH=' + bcrypt.hashSync(password, 10));
