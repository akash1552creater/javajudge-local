# JavaJudge Local

A small, dependency-free command-line test runner for Java DSA practice, assignments, and teaching material. Run your own Java solution against reproducible input/output cases before submitting it to a coding platform.

## Requirements

- Node.js 20 or newer
- JDK 17 or newer (with Java source-file launching enabled)
- Run only Java source you trust: this is not an online judge or sandbox.

## Quick start

```bash
node bin/javajudge.js examples/cases.json
node bin/javajudge.js examples/cases.json --json
npm test
```

Expected result for the bundled example: three cases pass. You can also run `npm link` locally, then invoke `javajudge examples/cases.json`.

## Your own suite

Create a Java file containing the main method and a JSON file next to it:

```json
{
  "source": "Main.java",
  "timeoutMs": 10000,
  "cases": [
    {"name":"basic", "input":"2 3\n", "expected":"5\n"},
    {"name":"edge", "input":"0 0\n", "expected":"0\n"}
  ]
}
```

Paths are resolved relative to the suite file. Inputs and expected outputs must be strings. Every case is run in a separate Java process via the Java source launcher. The time limit includes JVM startup and source compilation; it is useful for stopping hung programs, not algorithm benchmarking.

### Results

| Status | Meaning |
| --- | --- |
| PASS | Output matches after newline and trailing-whitespace normalization |
| WRONG_ANSWER | Output differs |
| RUNTIME_ERROR | Process exits unsuccessfully (including compilation failure) |
| TIMEOUT | Direct Java process exceeded the time limit |
| OUTPUT_LIMIT | Combined stdout and stderr exceeded 256 KiB |
| LAUNCH_ERROR | Java could not start |

Exit codes: 0 for all cases passing, 1 for failures, 2 for invalid arguments or suite data. JSON mode emits structured results for local automation.

### Limitations

- Single-file Java programs, no custom classpaths or multi-file project compilation.
- No isolation of filesystem, network, memory, native processes, or spawned descendants. Never run untrusted submissions.
- No partial credit or floating-point tolerance.
- No performance comparison across computers.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Potential improvements: numeric tolerance, richer diffs, multi-file compilation support and example collections. Keep programming exercises original or properly licensed.

## License

MIT. See the [LICENSE](LICENSE) file.
