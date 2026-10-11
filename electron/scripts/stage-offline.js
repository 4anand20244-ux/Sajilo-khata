/* Stage everything electron-builder needs under electron/release/.
 *
 *   node electron/scripts/stage-offline.js
 *
 * Produces:
 *   release/api/dist          compiled NestJS (offline flavor, OFFLINE=true at runtime)
 *   release/api/node_modules  production deps only (pnpm deploy --prod)
 *   release/client            React build with VITE_OFFLINE=true
 *   release/wasm/sql-wasm.wasm  sql.js binary (sqlJsLocateFile points here)
 */
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const API = path.join(ROOT, "sajilokhata-api");
const CLIENT = path.join(ROOT, "client");
const RELEASE = path.join(__dirname, "..", "release");

function run(cmd, cwd) {
  console.log(`$ ${cmd}`);
  execSync(cmd, { cwd, stdio: "inherit", shell: true });
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else if (entry.isSymbolicLink()) {
      // Resolve pnpm symlinks so the bundle has real files.
      const real = fs.realpathSync(s);
      const stat = fs.statSync(real);
      if (stat.isDirectory()) copyDir(real, d);
      else {
        fs.mkdirSync(path.dirname(d), { recursive: true });
        fs.copyFileSync(real, d);
      }
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

async function main() {
  console.log("1/4 building API (nest build)…");
  run("pnpm build", API);

  console.log("2/4 building offline client…");
  const clientOut = path.join(RELEASE, "client");
  fs.rmSync(clientOut, { recursive: true, force: true });
  run(`npx vite build --mode offline --outDir "${clientOut}" --emptyOutDir`, CLIENT);

  console.log("3/4 pruning prod dependencies (pnpm deploy)…");
  const apiOut = path.join(RELEASE, "api");
  fs.rmSync(apiOut, { recursive: true, force: true });
  run(`pnpm deploy --prod "${apiOut}"`, API);
  // Ensure compiled output is present even if deploy skips it.
  copyDir(path.join(API, "dist"), path.join(apiOut, "dist"));

  console.log("4/4 staging sql.js wasm…");
  const wasmOut = path.join(RELEASE, "wasm");
  fs.rmSync(wasmOut, { recursive: true, force: true });
  fs.mkdirSync(wasmOut, { recursive: true });
  const wasmSrc = fs.realpathSync(path.join(API, "node_modules", "sql.js", "dist", "sql-wasm.wasm"));
  fs.copyFileSync(wasmSrc, path.join(wasmOut, "sql-wasm.wasm"));

  console.log("\nStaged:");
  console.log("  api/dist, api/node_modules, client/, wasm/sql-wasm.wasm");
  console.log("Next: cd electron && pnpm dist");
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
