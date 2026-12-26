#!/usr/bin/env node
import {runSuite} from '../src/index.js';
const args=process.argv.slice(2);
const files=args.filter(a=>!a.startsWith('--'));
if(args.includes('--help') || args.length===0) {
  console.log('Usage: javajudge <cases.json> [--json]'); process.exitCode=args.length===0?1:0;
} else if(files.length!==1 || args.some(a=>a.startsWith('--')&&a!=='--json')) {
  console.error('Invalid arguments. See --help.'); process.exitCode=2;
} else {
  try {
    const report=await runSuite(files[0]);
    if(args.includes('--json')) console.log(JSON.stringify(report,null,2));
    else {
      for(const r of report.results) {
        console.log(r.status+' | '+JSON.stringify(r.name)+' | '+r.durationMs+' ms');
        if(r.status!=='PASS') {
          console.log('  expected:',JSON.stringify(r.expected));
          console.log('  actual:  ',JSON.stringify(r.actual));
          if(r.stderr || r.error) console.log('  diagnostic:',JSON.stringify(r.stderr || r.error));
        }
      }
      console.log(report.passed+'/'+report.total+' passed');
    }
    process.exitCode=report.passed===report.total?0:1;
  } catch(error) {console.error('javajudge: '+error.message);process.exitCode=2;}
}
