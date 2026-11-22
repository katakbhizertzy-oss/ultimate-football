// Merges the v8 animation metadata (js/gl/poses8*.js) into assets/animations/animation-config.json.
// Run:  node --experimental-default-type=module tools/gen_v8_config.mjs
import fs from 'node:fs';
import { v8Config } from '../js/gl/poses8.js';
const path = new URL('../assets/animations/animation-config.json', import.meta.url);
const cfg = JSON.parse(fs.readFileSync(path, 'utf8'));
const add = v8Config(); let n = 0;
for (const [k, v] of Object.entries(add)) { cfg.animations[k] = v; n++; }
cfg.version = 3;
fs.writeFileSync(path, JSON.stringify(cfg));
console.log('v8 animations written:', n, '| total:', Object.keys(cfg.animations).length);
