import esbuild from "esbuild";
import fs from "fs";
import os from "os";
import path from "path";
import { spawnSync } from "child_process";

const output = path.join(os.tmpdir(), `feynman-core-tests-${process.pid}.cjs`);

try {
  await esbuild.build({
    entryPoints: ["tests/core.test.ts"],
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node18",
    outfile: output,
    logLevel: "warning",
  });

  const result = spawnSync(process.execPath, [output], { stdio: "inherit" });
  process.exitCode = result.status ?? 1;
} finally {
  fs.rmSync(output, { force: true });
}
