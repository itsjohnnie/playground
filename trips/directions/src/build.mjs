import { writeFileSync, existsSync } from 'fs';
const out = '/workspace/playground/trips/directions';
const only = process.argv.slice(2);
for (let i = 1; i <= 11; i++) {
  const n = String(i).padStart(2, '0');
  if (only.length && !only.includes(n)) continue;
  if (!existsSync(`./d${n}.mjs`)) continue;
  const mod = await import(`./d${n}.mjs`);
  writeFileSync(`${out}/${n}.html`, mod.default());
  console.log('built', n);
}
