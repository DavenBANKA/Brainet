import test from 'node:test';
import assert from 'node:assert/strict';
import { contentAddressedKey } from './cloudflareR2Service.js';

test('dédoublonnage : même contenu = même clé, extension d’après le type réel', () => {
  const a = contentAddressedKey('images/1700_abc_photo.png', 'image/webp', Buffer.from('pixels'));
  const b = contentAddressedKey('images/1800_xyz_autre.jpg', 'image/webp', Buffer.from('pixels'));
  assert.equal(a, b);
  assert.match(a, /^images\/[0-9a-f]{2}\/[0-9a-f]{64}\.webp$/);
  assert.notEqual(a, contentAddressedKey('images/x.png', 'image/webp', Buffer.from('autres pixels')));
  assert.match(contentAddressedKey('documents/rapport.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', Buffer.from('d')), /\.docx$/);
});
