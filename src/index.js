import { spawn } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { readFile } from 'node:fs/promises';
import { resolve, dirname, extname } from 'node:path';

const integerIn = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
export function normalizeOutput(value) {
  return value.replace(/\r\n?/g, '\n').split('\n').map(line => line.trimEnd()).join('\n').trimEnd();
}

export function parseSuite(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new TypeError('Suite must be an object');
  if (typeof data.source !== 'string' || extname(data.source) !== '.java') throw new TypeError('source must be a .java path');
  const timeoutMs = data.timeoutMs ?? 5000;
  if (!integerIn(timeoutMs, 100, 60000)) throw new TypeError('timeoutMs must be an integer from 100 to 60000');
  if (!Array.isArray(data.cases) || data.cases.length === 0 || data.cases.length > 100) throw new TypeError('Provide 1 to 100 cases');
  const cases = data.cases.map((c, i) => {
    if (!c || typeof c.input !== 'string' || typeof c.expected !== 'string') throw new TypeError('Case '+(i+1)+' needs string input and expected');
    if (Buffer.byteLength(c.input) > 262144 || Buffer.byteLength(c.expected) > 262144) throw new TypeError('Case data exceeds 256 KiB');
    if (c.name !== undefined && typeof c.name !== 'string') throw new TypeError('Case name must be a string');
    return { name: c.name ?? 'Case '+(i+1), input: c.input, expected: c.expected };
  });
  return {source:data.source, timeoutMs, cases};
}

export function execute(command, args, { input = '', timeoutMs = 5000, outputLimit = 262144, cwd } = {}) {
  return new Promise(resolveResult => {
    const started = performance.now();
    let child;
    let out = [], err = [], total = 0, reason = null, done = false;
    let timer;
    const finish = (code, signal, launchError) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolveResult({ code, signal, reason: reason ?? (launchError ? 'LAUNCH_ERROR' : null), stdout:Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8'), error:launchError?.message, durationMs: Math.round(performance.now()-started) });
    };
    try { child = spawn(command, args, { cwd, shell:false, windowsHide:true, stdio:['pipe','pipe','pipe'] }); }
    catch (error) { finish(null,null,error); return; }
    const stop = why => { if (!reason) { reason = why; child.kill('SIGKILL'); } };
    const capture = (arr, chunk) => {
      const remaining = Math.max(0, outputLimit-total);
      if (remaining) arr.push(chunk.subarray(0,remaining));
      total += chunk.length;
      if(total>outputLimit) stop('OUTPUT_LIMIT');
    };
    child.stdout.on('data', chunk => capture(out,chunk));
    child.stderr.on('data', chunk => capture(err,chunk));
    child.stdin.on('error', () => {}); // Child may exit before reading all input.
    child.on('error', error => finish(null,null,error));
    child.on('close', (code,signal) => finish(code,signal));
    timer = setTimeout(() => stop('TIMEOUT'), timeoutMs);
    child.stdin.end(input);
  });
}

export function classify(result, expected) {
  if (result.reason) return result.reason;
  if (result.code !== 0) return 'RUNTIME_ERROR';
  return normalizeOutput(result.stdout) === normalizeOutput(expected) ? 'PASS' : 'WRONG_ANSWER';
}

export async function runSuite(file, {javaCommand='java'} = {}) {
  const location = resolve(file);
  const suite = parseSuite(JSON.parse(await readFile(location,'utf8')));
  const source = resolve(dirname(location),suite.source);
  const results=[];
  for(const c of suite.cases) {
    const execution = await execute(javaCommand,[source],{input:c.input,timeoutMs:suite.timeoutMs,cwd:dirname(source)});
    results.push({name:c.name,status:classify(execution,c.expected),expected:c.expected,actual:execution.stdout,stderr:execution.stderr,durationMs:execution.durationMs,error:execution.error});
  }
  return {source:suite.source,total:results.length,passed:results.filter(r=>r.status==='PASS').length,results};
}
