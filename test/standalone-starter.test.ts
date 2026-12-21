import { execFile } from "node:child_process";
import { chmod, cp, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { promisify } from "node:util";
import { expect, it } from "vitest";

const exec = promisify(execFile);

it("builds the copied CLI without workspace tools and runs its bin entry", async () => {
  const starter = resolve("sdk/coding-agent-cli");
  const cwd = await mkdtemp(join(tmpdir(), "cookbook-standalone-"));
  try {
    for (const file of ["src", "tsconfig.json", "package.json"]) {
      await cp(join(starter, file), join(cwd, file), { recursive: true });
    }
    await symlink(join(starter, "node_modules"), join(cwd, "node_modules"), "junction");
    const env = {
      ...process.env,
      PATH: [dirname(process.execPath), "/usr/bin", "/bin"].join(delimiter),
    };
    await exec(process.execPath, ["--run", "typecheck"], { cwd, env });
    await exec(process.execPath, ["--run", "build"], { cwd, env });
    const entry = join(cwd, "dist/index.js");
    await chmod(entry, 0o755);
    const { stdout } =
      process.platform === "win32"
        ? await exec(process.execPath, [entry, "Synthetic smoke"], { cwd, env })
        : await exec(entry, ["Synthetic smoke"], { cwd, env });
    expect(stdout).toContain("[run.completed]");
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}, 20_000);
