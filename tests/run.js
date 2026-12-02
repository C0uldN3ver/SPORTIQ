// Draait alle tests na elkaar; exitcode 1 als er één faalt (CI blokkeert merge).
const { spawnSync } = require('child_process'), path = require('path');
const tests = ['scan', 'blueprint', 'nav', 'routes', 'perf'];
let failed = [];
for (const t of tests) {
  console.log(`\n=== ${t} ===`);
  const r = spawnSync(process.execPath, [path.join(__dirname, 'e2e', t + '.test.js')], { stdio: 'inherit' });
  if (r.status !== 0) failed.push(t);
}
console.log(failed.length ? `\nGEFAALD: ${failed.join(', ')}` : '\nAlle testsuites geslaagd.');
process.exit(failed.length ? 1 : 0);
