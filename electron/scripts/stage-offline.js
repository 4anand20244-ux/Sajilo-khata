/* Stage everything electron-builder needs, then build the installer.
 *
 *   node scripts/stage-offline.js     (from electron/)
 *
 * Produces:
 *   api/dist                    compiled NestJS (offline flavor, OFFLINE=true at runtime)
 *   electron/package.json deps  API runtime deps merged into the app's dependencies
 *   electron/node_modules       installed so electron-builder packages them into the asar
 *   release/client              React build with VITE_OFFLINE=true
 *   release/wasm/sql-wasm.wasm  sql.js binary (sqlJsLocateFile points here at runtime)
 *
 * Why the API lives inside the app (asar) instead of extraResources:
 * electron-builder strips nested node_modules from extraResources, and an API
 * in extraResources cannot resolve the app's node_modules anyway. Inside the
 * asar, requires resolve up the tree exactly like a normal Node app.
 */
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const API = path.join(ROOT, "sajilokhata-api");
const CLIENT = path.join(ROOT, "client");
const HERE = __dirname;
const RELEASE = path.join(HERE, "..", "release");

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
    else fs.copyFileSync(s, d);
  }
}

async function main() {
  console.log("1/5 building API (nest build)…");
  run("pnpm build", API);

  console.log("2/5 copying API dist into the app…");
  const appApi = path.join(HERE, "..", "api");
  fs.rmSync(appApi, { recursive: true, force: true });
  copyDir(path.join(API, "dist"), path.join(appApi, "dist"));

  console.log("3/5 building offline client…");
  const clientOut = path.join(RELEASE, "client");
  fs.rmSync(clientOut, { recursive: true, force: true });
  run(`npx vite build --mode offline --outDir "${clientOut}" --emptyOutDir`, CLIENT);

  console.log("4/5 merging API runtime deps into the app package…");
  const apiPkg = JSON.parse(fs.readFileSync(path.join(API, "package.json"), "utf-8"));
  const appPkgPath = path.join(HERE, "..", "package.json");
  const appPkg = JSON.parse(fs.readFileSync(appPkgPath, "utf-8"));
  appPkg.dependencies = { ...appPkg.dependencies, ...apiPkg.dependencies };
  appPkg.author = "Sajilo Pharmacy";
  fs.writeFileSync(appPkgPath, JSON.stringify(appPkg, null, 2) + "\n");
  // Install dev tooling too (electron + electron-builder). electron-builder
  // only packages `dependencies` into the asar, so build tools stay out of the
  // shipped app while the API's runtime deps go in.
  run("npm install --no-audit --no-fund", path.join(HERE, ".."));

  console.log("5/5 staging sql.js wasm…");
  const wasmOut = path.join(RELEASE, "wasm");
  fs.rmSync(wasmOut, { recursive: true, force: true });
  fs.mkdirSync(wasmOut, { recursive: true });
  // Copy the wasm from the INSTALLED app copy, not the dev tree: the API and the
  // app resolve sql.js independently, and a version mismatch breaks the wasm
  // bindings at runtime (TypeError: Zc.O is not a function).
  const installedSqlJs = path.join(HERE, "..", "node_modules", "sql.js");
  const installedPkg = JSON.parse(
    fs.readFileSync(path.join(installedSqlJs, "package.json"), "utf-8")
  );
  const devPkg = JSON.parse(
    fs.readFileSync(path.join(API, "node_modules", "sql.js", "package.json"), "utf-8")
  );
  if (installedPkg.version !== devPkg.version) {
    console.warn(
      `  ! sql.js version differs (dev ${devPkg.version} vs app ${installedPkg.version}) — using the app build.`
    );
  }
  fs.copyFileSync(
    path.join(installedSqlJs, "dist", "sql-wasm.wasm"),
    path.join(wasmOut, "sql-wasm.wasm")
  );

  console.log("\nStaged: api/dist, app deps, client/, wasm/sql-wasm.wasm");
  console.log("Next: pnpm dist");
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});