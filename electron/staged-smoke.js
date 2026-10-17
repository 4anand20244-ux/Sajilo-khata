/* Verifies the STAGED bundle boots like the packaged .exe would.
   Run: node staged-smoke.js  (from electron/) */
const { spawn } = require("child_process");
const http = require("http");
const path = require("path");
const fs = require("fs");
const os = require("os");

const HERE = __dirname;
const API = path.join(HERE, "release", "api");
const CLIENT = path.join(HERE, "release", "client");
const WASM = path.join(HERE, "release", "wasm");
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "sajilo-staged-"));
const PORT = 3399;

const env = {
  ...process.env,
  OFFLINE: "true",
  PORT: String(PORT),
  OFFLINE_DATA_DIR: dataDir,
  OFFLINE_CLIENT_DIR: CLIENT,
  OFFLINE_SQLJS_WASM_DIR: WASM,
  JWT_SECRET: "staged-test-secret",
  OFFLINE_LICENSE_PUBLIC_KEY: fs.readFileSync(
    path.join(HERE, "assets", "license-public-key.pem"), "utf-8"),
};

const check = (n, c, x) => { console.log((c ? "PASS " : "FAIL ") + n + (x ? " " + x : "")); if (!c) process.exitCode = 1; };

function get(p) {
  return new Promise((resolve) => {
    http.get({ host: "127.0.0.1", port: PORT, path: p }, (res) => {
      let b = "";
      res.on("data", (c) => (b += c));
      res.on("end", () => resolve({ status: res.statusCode, body: b, headers: res.headers }));
    }).on("error", () => resolve(null));
  });
}

async function waitUp(tries = 80) {
  for (let i = 0; i < tries; i++) {
    const r = await get("/api/license/status");
    if (r) return r;
    await new Promise((r) => setTimeout(r, 400));
  }
  return null;
}

async function main() {
  check("staged files present",
    fs.existsSync(path.join(API, "dist", "main.js")) &&
    fs.existsSync(path.join(CLIENT, "index.html")) &&
    fs.existsSync(path.join(WASM, "sql-wasm.wasm")));

  const child = spawn(process.execPath, [path.join(API, "dist", "main.js")], {
    env, stdio: ["ignore", "pipe", "pipe"],
  });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (out += d));

  const lic = await waitUp();
  check("staged API boots (wasm resolved from wasm dir)", !!lic, lic ? "" : out.slice(-300));
  if (!lic) { child.kill(); return; }

  const mode = (() => { try { return JSON.parse(lic.body).data.mode; } catch { return "?"; } })();
  check("offline mode", mode === "offline", "mode=" + mode);

  const root = await get("/");
  check("served built index.html", root.status === 200 && /<div id="root">/.test(root.body));

  const js = fs.readdirSync(path.join(CLIENT, "assets")).find((f) => f.startsWith("index-") && f.endsWith(".js"));
  const assetRes = await get("/assets/" + js);
  check("served built JS asset", assetRes.status === 200 && assetRes.body.length > 100000, "bytes=" + assetRes.body.length);

  const deep = await get("/dashboard/expiry");
  check("deep link fallback", deep.status === 200 && /<div id="root">/.test(deep.body));

  const reg = await post("/api/auth/register", { name: "O", email: "o@p.com", password: "pass1234", shopName: "Staged", shopAddress: "A", shopPhone: "P" });
  check("register on staged bundle", reg && reg.status === 201);

  const login = await post("/api/auth/login", { email: "o@p.com", password: "pass1234" });
  const token = JSON.parse(login.body).data.access_token;
  check("login on staged bundle", !!token);

  const anon = await post("/api/sales", { items: [{ productId: 1, quantity: 1, unitPrice: 2 }], paymentMethod: "cash" });
  check("anonymous sale rejected", anon.status === 401, "status=" + anon.status);

  const prod = await post("/api/products", { name: "Paracetamol 500mg", purchasePrice: 1.2, sellingPrice: 2, stock: 100 }, token);
  check("create medicine", prod.status === 201, "status=" + prod.status);
  const sale = await post("/api/sales", { items: [{ productId: JSON.parse(prod.body).data.id, quantity: 10, unitPrice: 2 }], paymentMethod: "cash" }, token);
  check("sell on staged bundle", sale.status === 201 && Number(JSON.parse(sale.body).data.totalAmount) === 20, "total=" + (JSON.parse(sale.body).data || {}).totalAmount);

  const lic2 = await get("/api/license/status");
  check("license endpoint on staged", lic2.status === 200);

  check("db file created", fs.existsSync(path.join(dataDir, "sajilo-pharmacy.db")));

  child.kill();
  fs.rmSync(dataDir, { recursive: true, force: true });
  console.log(process.exitCode ? "\nSTAGED_FAIL" : "\nSTAGED_PASS");
}

function post(p, payload, token) {
  const body = JSON.stringify(payload);
  return new Promise((resolve) => {
    const headers = { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) };
    if (token) headers.Authorization = `Bearer ${token}`;
    const req = http.request({ host: "127.0.0.1", port: PORT, path: p, method: "POST", headers },
      (res) => { let b = ""; res.on("data", (c) => (b += c)); res.on("end", () => resolve({ status: res.statusCode, body: b })); });
    req.on("error", () => resolve(null));
    req.write(body); req.end();
  });
}
main().catch((e) => { console.error("STAGED_FAIL", e); process.exit(1); });