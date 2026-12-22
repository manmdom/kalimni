// Runs the browser review suite; any failing test fails the whole run.
import { spawnSync } from 'node:child_process';

const tests = ['review-level.mjs', 'review-gate.mjs', 'a11y.mjs'];
let failed = 0;
for (const test of tests) {
  console.log(`\n== ${test}`);
  const run = spawnSync(process.execPath, [`tests/${test}`], { stdio: 'inherit' });
  if (run.status !== 0) failed += 1;
}
console.log(failed === 0 ? '\nALL BROWSER TESTS PASSED' : `\n${failed} BROWSER TEST(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
