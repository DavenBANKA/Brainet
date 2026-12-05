/** Distance de Hamming entre deux empreintes dHash 64 bits (16 caractères hexadécimaux). */
export function distanceHamming(a, b) {
  let x = BigInt(`0x${a}`) ^ BigInt(`0x${b}`), n = 0;
  while (x) { n += Number(x & 1n); x >>= 1n; }
  return n;
}
