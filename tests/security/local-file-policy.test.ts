import { afterEach, describe, expect, it } from "vitest";
import { mkdtemp, realpath, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const { resolveAllowedLocalFilePath } = require("../../src/core/local-file-policy.js");
const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

async function makeRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "lark-local-policy-"));
  roots.push(root);
  return root;
}

describe("Feishu local file policy", () => {
  it("allows files under explicitly configured roots", async () => {
    const root = await makeRoot();
    const file = path.join(root, "input.txt");
    await writeFile(file, "data");
    await expect(resolveAllowedLocalFilePath(file, { localFileRoots: [root] })).resolves.toBe(await realpath(file));
  });

  it("defaults to the OS temporary directory", async () => {
    const root = await makeRoot();
    const file = path.join(root, "inside.txt");
    await writeFile(file, "data");
    await expect(resolveAllowedLocalFilePath(file, {})).resolves.toBe(await realpath(file));
  });

  it("rejects files outside an explicitly configured root", async () => {
    const allowed = await makeRoot();
    const outside = await makeRoot();
    const file = path.join(outside, "outside.txt");
    await writeFile(file, "data");
    await expect(resolveAllowedLocalFilePath(file, { localFileRoots: [allowed] }))
      .rejects.toThrow(/outside configured localFileRoots/);
  });

  it("blocks symlinks that escape an allowed root", async () => {
    const root = await makeRoot();
    const outside = await makeRoot();
    const secret = path.join(outside, "secret.txt");
    await writeFile(secret, "private");
    const link = path.join(root, "linked.txt");
    await symlink(secret, link);
    await expect(resolveAllowedLocalFilePath(link, { localFileRoots: [root] })).rejects.toThrow(/outside configured localFileRoots/);
  });

  it("blocks paths whose existing parent symlink escapes the root", async () => {
    const root = await makeRoot();
    const outside = await makeRoot();
    const link = path.join(root, "out");
    await symlink(outside, link);
    await expect(resolveAllowedLocalFilePath(path.join(link, "new.txt"), { localFileRoots: [root] }))
      .rejects.toThrow(/outside configured localFileRoots/);
  });

  it("treats an explicit empty allowlist as deny-all", async () => {
    await expect(resolveAllowedLocalFilePath(path.join(os.tmpdir(), "file.txt"), { localFileRoots: [] }))
      .rejects.toThrow(/access is disabled/);
  });
});
