#!/usr/bin/env node
// Usage: node tools/hash.js "answer one" "answer two"
// Prints the hash to paste into data/world.js (field `hash`).
const { hash } = require('../js/util.js');
const args = process.argv.slice(2);
if (!args.length) { console.log('Usage: node tools/hash.js "ANSWER" ["ANSWER2" ...]'); process.exit(1); }
args.forEach(a => console.log(a.padEnd(40), hash(a)));
