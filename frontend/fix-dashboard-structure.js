const fs = require('fs');
const path = require('path');

console.log('🔧 Analyzing Dashboard.js JSX structure...');

const dashboardPath = path.join(__dirname, 'src/pages/Dashboard.js');
const content = fs.readFileSync(dashboardPath, 'utf8');

// Find the return statement
const returnIndex = content.lastIndexOf('return (');
if (returnIndex === -1) {
  console.error('❌ Could not find return statement');
  process.exit(1);
}

// Extract the return section
const beforeReturn = content.substring(0, returnIndex);
const returnSection = content.substring(returnIndex);

console.log('📍 Found return statement at position:', returnIndex);

// Count opening and closing tags in the return section
const openingTags = (returnSection.match(/<[^\/][^>]*>/g) || []).length;
const closingTags = (returnSection.match(/<\/[^>]*>/g) || []).length;
const selfClosingTags = (returnSection.match(/<[^>]*\/>/g) || []).length;

console.log('📊 JSX Analysis:');
console.log('  Opening tags:', openingTags);
console.log('  Closing tags:', closingTags);
console.log('  Self-closing tags:', selfClosingTags);
console.log('  Expected balance:', openingTags - selfClosingTags, 'should equal', closingTags);

// Find the specific issue around line 626
const lines = content.split('\n');
console.log('\n🔍 Lines around 620-630:');
for (let i = 615; i < 630 && i < lines.length; i++) {
  console.log(`${i + 1}: ${lines[i]}`);
}

// Check for common JSX issues
const issues = [];

// Check for unclosed fragments
const fragmentOpens = (returnSection.match(/<>/g) || []).length;
const fragmentCloses = (returnSection.match(/<\/>/g) || []).length;
if (fragmentOpens !== fragmentCloses) {
  issues.push(`Fragment mismatch: ${fragmentOpens} opens, ${fragmentCloses} closes`);
}

// Check for unclosed divs
const divOpens = (returnSection.match(/<div[^>]*>/g) || []).length;
const divCloses = (returnSection.match(/<\/div>/g) || []).length;
if (divOpens !== divCloses) {
  issues.push(`Div mismatch: ${divOpens} opens, ${divCloses} closes`);
}

if (issues.length > 0) {
  console.log('\n❌ Issues found:');
  issues.forEach(issue => console.log('  -', issue));
} else {
  console.log('\n✅ No obvious structural issues found');
}

console.log('\n🔧 Creating fixed version...');