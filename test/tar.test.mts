// Het tar-archief voor de Nextcloud-app: GNU tar moet het kunnen uitpakken.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { maakTar } from "../lib/tar.ts";

test("tar: bestanden, lange paden, uitpakken met tar", () => {
  const lang = `officeassistent/${"diep/".repeat(25)}bestand.txt`;
  const tar = maakTar({ "officeassistent/appinfo/info.xml": new TextEncoder().encode("<info/>"), [lang]: new TextEncoder().encode("x".repeat(1000)), "officeassistent/leeg": new Uint8Array() });
  assert.equal(tar.length % 512, 0);
  const map = mkdtempSync(join(tmpdir(), "tar-"));
  writeFileSync(join(map, "a.tar"), tar);
  const lijst = execFileSync("tar", ["tf", join(map, "a.tar")], { encoding: "utf8" }).trim().split("\n");
  assert.deepEqual(lijst, ["officeassistent/appinfo/info.xml", lang, "officeassistent/leeg"]);
  execFileSync("tar", ["xf", join(map, "a.tar"), "-C", map]);
  assert.equal(readFileSync(join(map, "officeassistent/appinfo/info.xml"), "utf8"), "<info/>");
  assert.equal(readFileSync(join(map, lang), "utf8").length, 1000);
});
