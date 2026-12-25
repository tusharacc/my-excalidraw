// electron-builder afterSign hook: sign the app with the local self-signed identity.
// (electron-builder refuses untrusted identities, but Apple's codesign accepts them.)
// Signs inside-out: Mach-O files, then nested bundles, then the app itself.
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const IDENTITY = process.env.MAC_SIGN_IDENTITY || "My Excalidraw Local Signing";
const ENTITLEMENTS = path.join(__dirname, "..", "build", "entitlements.mac.plist");

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isSymbolicLink()) continue;
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const isMachO = (f) => {
  const fd = fs.openSync(f, "r"); const b = Buffer.alloc(4);
  fs.readSync(fd, b, 0, 4, 0); fs.closeSync(fd);
  const m = b.readUInt32BE(0);
  return [0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe, 0xcafebabe].includes(m);
};
const depth = (p) => p.split(path.sep).length;
const sign = (target) =>
  execFileSync("codesign", ["--force", "--timestamp=none", "--options", "runtime", "--entitlements", ENTITLEMENTS, "--sign", IDENTITY, target], { stdio: "pipe" });

exports.default = async function (context) {
  if (context.electronPlatformName !== "darwin") return;
  const app = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  const contents = path.join(app, "Contents");

  const files = walk(contents).filter((f) => !f.endsWith(".app") && isMachO(f));
  const bundles = [];
  (function findBundles(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!e.isDirectory() || e.isSymbolicLink()) continue;
      const p = path.join(dir, e.name);
      findBundles(p);
      if (/\.(app|framework)$/.test(e.name)) bundles.push(p);
    }
  })(contents);

  // Mach-O files inside bundles get sealed by the bundle; sign loose ones and bundle internals deepest-first.
  for (const f of files.sort((a, b) => depth(b) - depth(a))) sign(f);
  for (const b of bundles.sort((a, b) => depth(b) - depth(a))) sign(b);
  sign(app);
  execFileSync("codesign", ["--verify", "--deep", "--strict", app], { stdio: "inherit" });
  console.log(`  • signed with "${IDENTITY}"`);
};
