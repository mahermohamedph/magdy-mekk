/**
 * 🌱 Script to seed permissions
 * Run: node seed-permissions.js
 */

import('./src/utils/permissions-seeder.js')
  .then(module => module.seedAllPermissions())
  .then(() => {
    console.log('\n🎉 All done!');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Error:', error);
    process.exit(1);
  });


