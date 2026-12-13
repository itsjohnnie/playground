import { writeFileSync } from 'fs';
const out = '/workspace/playground/trips/directions/v2';
for (const n of process.argv.slice(2)) { const mod = await import(`./v${n}.mjs?${Date.now()}`); writeFileSync(`${out}/0${n}.html`, mod.default()); console.log('built', n); }
