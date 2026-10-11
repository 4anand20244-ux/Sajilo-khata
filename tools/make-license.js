/* Seller tool: generate the RSA license keypair (run ONCE, keep private key safe).
 *
 *   node tools/make-license.js genkeys --out ./seller-keys
 *
 * Writes seller-keys/license-private.pem (NEVER commit, NEVER ship) and prints
 * the public key — paste it into electron/assets/license-public-key.pem and
 * rebuild the installer. The private key signs per-pharmacy keys; the app
 * verifies them fully offline.
 */
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

function usage() {
  console.log("Usage:");
  console.log("  node tools/make-license.js genkeys --out ./seller-keys");
  console.log("  node tools/make-license.js sign --private <key.pem> --shop <name> --machine <machineId>");
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const arg = (flag) => {
    const i = rest.indexOf(flag);
    return i >= 0 ? rest[i + 1] : null;
  };

  if (cmd === "genkeys") {
    const out = arg("--out") || "./seller-keys";
    fs.mkdirSync(out, { recursive: true });
    const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
    });
    fs.writeFileSync(path.join(out, "license-private.pem"), privateKey, { mode: 0o600 });
    fs.writeFileSync(path.join(out, "license-public.pem"), publicKey);
    console.log(`Private key: ${path.join(out, "license-private.pem")}  (KEEP SECRET, NEVER SHIP)`);
    console.log(`Public key:  ${path.join(out, "license-public.pem")}  (embed in installer)`);
    console.log("\nNext: copy license-public.pem content into electron/assets/license-public-key.pem");
    return;
  }

  if (cmd === "sign") {
    const privPath = arg("--private");
    const shopName = arg("--shop");
    const machineId = arg("--machine");
    if (!privPath || !shopName || !machineId) return usage();
    const privateKey = fs.readFileSync(privPath, "utf-8");
    const payload = {
      shopName,
      machineId,
      issuedAt: new Date().toISOString(),
      plan: "lifetime",
    };
    const canonical = JSON.stringify(payload);
    const signature = crypto.sign("sha256", Buffer.from(canonical), { key: privateKey }).toString("base64");
    const key = Buffer.from(canonical).toString("base64") + "." + signature;
    console.log("\n--- LICENSE KEY (send to buyer) ---");
    console.log(key);
    console.log("------------------------------------\n");
    console.log(`Shop: ${shopName} | Machine: ${machineId} | Plan: lifetime`);
    return;
  }

  usage();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
