import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeOutput, parseSuite, execute, classify, runSuite} from '../src/index.js';
import {fileURLToPath} from 'node:url';

test('normalization preserves leading and internal whitespace',()=>{
  assert.equal(normalizeOutput('  hi  \r\nthere \r\n\r\n'),'  hi\nthere');
});
test('suite validation rejects invalid data',()=>{
  assert.throws(()=>parseSuite({source:'x.js',cases:[]}));
  assert.throws(()=>parseSuite({source:'X.java',timeoutMs:1,cases:[{input:'',expected:''}]}));
  assert.throws(()=>parseSuite({source:'X.java',cases:[{input:42,expected:''}]}));
});
test('suite validation accepts minimal data',()=>{
  assert.equal(parseSuite({source:'X.java',cases:[{input:'',expected:'ok'}]}).timeoutMs,5000);
});
test('runner feeds input and reports wrong answers',async()=>{
  const r=await execute(process.execPath,['-e','process.stdin.pipe(process.stdout)'],{input:'hello\n'});
  assert.equal(classify(r,'hello'),'PASS');
  assert.equal(classify(r,'bye'),'WRONG_ANSWER');
});
test('runner handles nonzero exit',async()=>{
  const r=await execute(process.execPath,['-e','process.exitCode=3']);
  assert.equal(classify(r,''),'RUNTIME_ERROR');
});
test('runner handles timeout',async()=>{
  const r=await execute(process.execPath,['-e','setInterval(()=>{},1000)'],{timeoutMs:200});
  assert.equal(r.reason,'TIMEOUT');
});
test('runner bounds output',async()=>{
  const r=await execute(process.execPath,['-e','process.stdout.write("x".repeat(10000))'],{outputLimit:128});
  assert.equal(r.reason,'OUTPUT_LIMIT');
  assert.ok(Buffer.byteLength(r.stdout)<=128);
});
test('runner reports launch failure',async()=>{
  const r=await execute('nonexistent-javajudge-executable-73301',[]);
  assert.equal(r.reason,'LAUNCH_ERROR');
});
test('sample suite runs against actual Java',async t=>{
  const probe=await execute('java',['-version']);
  if(probe.reason==='LAUNCH_ERROR') return t.skip('Java unavailable');
  const report=await runSuite(fileURLToPath(new URL('../examples/cases.json',import.meta.url)));
  assert.equal(report.passed,3,JSON.stringify(report));
});
