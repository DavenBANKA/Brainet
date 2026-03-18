const fs = require('fs');
const path = require('path');

// Créer un fichier ICO avec plusieurs tailles (16x16, 32x32, 48x48, 256x256)
function createMultiSizeIcon() {
    // En-tête ICO (6 bytes)
    const icoHeader = Buffer.from([
        0x00, 0x00, // Reserved (must be 0)
        0x01, 0x00, // Type (1 = ICO)
        0x04, 0x00  // Number of images (4 sizes)
    ]);

    // Fonction pour créer une image de taille donnée
    function createImageData(size) {
        const imageSize = size * size * 4; // RGBA
        const imageData = Buffer.alloc(imageSize);
        
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const offset = (y * size + x) * 4;
                
                // Dessiner un "B" proportionnel à la taille
                const margin = Math.floor(size * 0.15);
                const thickness = Math.max(1, Math.floor(size * 0.08));
                const midY = Math.floor(size * 0.5);
                
                const isB = (
                    // Barre verticale gauche
                    (x >= margin && x < margin + thickness && y >= margin && y < size - margin) ||
                    // Barre horizontale du haut
                    (x >= margin && x < size - margin - thickness && y >= margin && y < margin + thickness) ||
                    // Barre horizontale du milieu
                    (x >= margin && x < size - margin - thickness * 1.5 && y >= midY - thickness/2 && y < midY + thickness/2) ||
                    // Barre horizontale du bas
                    (x >= margin && x < size - margin - thickness && y >= size - margin - thickness && y < size - margin) ||
                    // Côté droit du haut
                    (x >= size - margin - thickness && x < size - margin && y >= margin + thickness && y < midY - thickness/2) ||
                    // Côté droit du bas
                    (x >= size - margin - thickness && x < size - margin && y >= midY + thickness/2 && y < size - margin - thickness)
                );
                
                if (isB) {
                    imageData[offset] = 0xFF;     // B (Blue)
                    imageData[offset + 1] = 0xFF; // G (Green)
                    imageData[offset + 2] = 0xFF; // R (Red) - White "B"
                    imageData[offset + 3] = 0xFF; // A (Alpha)
                } else {
                    imageData[offset] = 0xEB;     // B (Blue)
                    imageData[offset + 1] = 0x63; // G (Green)
                    imageData[offset + 2] = 0x25; // R (Red) - #2563eb
                    imageData[offset + 3] = 0xFF; // A (Alpha)
                }
            }
        }
        
        return imageData;
    }

    // Créer les 4 tailles d'images
    const sizes = [16, 32, 48, 256];
    const images = sizes.map(size => ({
        size,
        data: createImageData(size),
        andMask: Buffer.alloc(Math.ceil(size * size / 8)) // AND mask
    }));

    // Calculer les offsets
    let currentOffset = 6 + (16 * sizes.length); // Header + directory entries
    const dirEntries = [];

    for (let i = 0; i < sizes.length; i++) {
        const size = sizes[i];
        const imageSize = size * size * 4;
        const andMaskSize = Math.ceil(size * size / 8);
        const bmpHeaderSize = 40;
        const totalSize = bmpHeaderSize + imageSize + andMaskSize;

        // Directory entry (16 bytes)
        const dirEntry = Buffer.alloc(16);
        dirEntry[0] = size === 256 ? 0 : size;  // Width (0 means 256)
        dirEntry[1] = size === 256 ? 0 : size;  // Height (0 means 256)
        dirEntry[2] = 0;                        // Color count
        dirEntry[3] = 0;                        // Reserved
        dirEntry.writeUInt16LE(1, 4);           // Color planes
        dirEntry.writeUInt16LE(32, 6);          // Bits per pixel
        dirEntry.writeUInt32LE(totalSize, 8);   // Size of bitmap data
        dirEntry.writeUInt32LE(currentOffset, 12); // Offset

        dirEntries.push(dirEntry);
        currentOffset += totalSize;
    }

    // Créer les données BMP pour chaque taille
    const bmpData = [];
    for (let i = 0; i < sizes.length; i++) {
        const size = sizes[i];
        const imageData = images[i].data;
        const andMask = images[i].andMask;

        // BMP header (40 bytes)
        const bmpHeader = Buffer.alloc(40);
        bmpHeader.writeUInt32LE(40, 0);           // Header size
        bmpHeader.writeUInt32LE(size, 4);         // Width
        bmpHeader.writeUInt32LE(size * 2, 8);     // Height (doubled for AND mask)
        bmpHeader.writeUInt16LE(1, 12);           // Planes
        bmpHeader.writeUInt16LE(32, 14);          // Bits per pixel
        bmpHeader.writeUInt32LE(0, 16);           // Compression
        bmpHeader.writeUInt32LE(imageData.length + andMask.length, 20); // Image size

        bmpData.push(Buffer.concat([bmpHeader, imageData, andMask]));
    }

    // Combiner tous les buffers
    const iconBuffer = Buffer.concat([
        icoHeader,
        ...dirEntries,
        ...bmpData
    ]);

    return iconBuffer;
}

// Créer le dossier assets s'il n'existe pas
const assetsDir = path.join(__dirname, 'assets');
if (!fs.existsSync(assetsDir)) {
    fs.mkdirSync(assetsDir);
}

// Générer l'icône
const iconData = createMultiSizeIcon();
const iconPath = path.join(assetsDir, 'icon.ico');

fs.writeFileSync(iconPath, iconData);

console.log('✅ Icône multi-tailles créée avec succès:', iconPath);
console.log('🎨 Icône: Lettre "B" blanche sur fond bleu Brainet (#2563eb)');
console.log('📏 Tailles: 16x16, 32x32, 48x48, 256x256 pixels');
console.log('💾 Taille du fichier:', Math.round(iconData.length / 1024), 'KB');