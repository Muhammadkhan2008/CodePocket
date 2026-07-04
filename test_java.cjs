const fs = require('fs');
let gradleBuild = '';
try {
  gradleBuild = fs.readFileSync('android/build.gradle', 'utf8');
} catch(e) {}
console.log('android/build.gradle source Compatibility:', gradleBuild.match(/sourceCompatibility|targetCompatibility/g) || 'none found');
