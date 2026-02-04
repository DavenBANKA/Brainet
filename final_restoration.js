const fs = require('fs');
const path = require('path');

const replacements = [
    // Brand Restoration
    [/Intelli-Guard/g, 'Brainet-Guard'],
    [/INTELLI/g, 'BRAINET'],
    [/Intelli/g, 'Brainet'],
    [/intelli/g, 'brainet'],
    [/Intelligence/g, 'Brainetgence'], // Restoring the pun

    // Encoding Repair (Standard French characters)
    [/Ã‰/g, 'É'],
    [/Ã©/g, 'é'],
    [/Ã¨/g, 'è'],
    [/Ãª/g, 'ê'],
    [/Ã«/g, 'ë'],
    [/Ã /g, 'à'],
    [/Ã§/g, 'ç'],
    [/Ã´/g, 'ô'],
    [/Ã®/g, 'î'],
    [/â„¢/g, '™'],
    [/Ã»/g, 'û'],
    [/Ã¢/g, 'â'],
    [/â€¢/g, '•'],
    [/Ã¹/g, 'ù'],
];

function walk(dir) {
    if (dir.includes('node_modules')) return;

    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            walk(fullPath);
        } else if (file.endsWith('.js') || file.endsWith('.css') || file.endsWith('.html')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let original = content;

            for (const [re, rep] of replacements) {
                content = content.replace(re, rep);
            }

            if (content !== original) {
                console.log(`Restored and Fixed: ${fullPath}`);
                fs.writeFileSync(fullPath, content, 'utf8');
            }
        }
    }
}

console.log("Starting full brand and encoding restoration...");
walk('c:/Projet/Brainet/frontend/src');
walk('c:/Projet/Brainet/frontend/public'); // index.html only
console.log("Restoration complete.");
