/* TEMP offline boot test (deleted after pass). Run: node offline-boot-test.js */
process.env.OFFLINE = "true";
process.env.OFFLINE_DATA_DIR = "C:/Users/Brijkishor Gupta/AppData/Local/Temp/opencode/offline-e2e/data";
process.env.OFFLINE_CLIENT_DIR = "C:/Users/Brijkishor Gupta/AppData/Local/Temp/opencode/offline-e2e/client";
process.env.JWT_SECRET = "test-secret";
const fs = require("fs");
const { NestFactory } = require("@nestjs/core");
const { ValidationPipe } = require("@nestjs/common");
const { AppModule } = require("./dist/app.module");
const request = require("supertest");

async function main() {
  fs.mkdirSync(process.env.OFFLINE_DATA_DIR, { recursive: true });
  fs.mkdirSync(process.env.OFFLINE_CLIENT_DIR, { recursive: true });
  fs.writeFileSync(process.env.OFFLINE_CLIENT_DIR + "/index.html", "<html>offline</html>");

  const app = await NestFactory.create(AppModule, { logger: ["error", "warn"] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.setGlobalPrefix("api");
  await app.init();
  const r = request(app.getHttpServer());
  const body = (res) => (res.body && res.body.data !== undefined ? res.body.data : res.body);
  const check = (name, cond) => { console.log((cond ? "PASS " : "FAIL ") + name); if (!cond) process.exitCode = 1; };

  const lic = await r.get("/api/license/status");
  check("license-status " + lic.status, lic.status === 200 && body(lic).mode === "offline" && body(lic).trialDaysLeft > 0);

  const reg = await r.post("/api/auth/register").send({
    name: "Owner", email: "owner@pharmacy.com", password: "pass1234",
    shopName: "Test Pharmacy", shopAddress: "Pokhara", shopPhone: "9856000000",
  });
  check("register plan=" + (body(reg) && body(reg).shop && body(reg).shop.plan), reg.status === 201 && body(reg).shop.plan === "pro");

  const reg2 = await r.post("/api/auth/register").send({
    name: "Owner2", email: "owner2@pharmacy.com", password: "pass1234",
    shopName: "Second", shopAddress: "KTM", shopPhone: "9856000001",
  });
  check("second-register-blocked " + reg2.status, reg2.status >= 400);

  const login = await r.post("/api/auth/login").send({ email: "owner@pharmacy.com", password: "pass1234" });
  const token = body(login) && body(login).access_token;
  check("login " + login.status, login.status === 201 && !!token);
  const auth = { Authorization: "Bearer " + token };

  const prod = await r.post("/api/products").set(auth).field("name", "Paracetamol 500mg")
    .field("purchasePrice", "1.2").field("sellingPrice", "2").field("stock", "100")
    .field("packSize", "10").field("schedule", "OTC");
  check("create-product " + prod.status, prod.status === 201 && !!body(prod).id);

  const sale = await r.post("/api/sales").set(auth).send({
    items: [{ productId: body(prod).id, quantity: 10, unitPrice: 2 }],
    paymentMethod: "cash",
  });
  check("create-sale total=" + (body(sale) && body(sale).totalAmount), sale.status === 201 && Number(body(sale).totalAmount) === 20);

  const unauth = await r.get("/api/products");
  check("guard-blocks-anon " + unauth.status, unauth.status === 401);

  const exp = await r.get("/api/dashboard/expiry-analytics").set(auth);
  check("expiry-analytics " + exp.status, exp.status === 200);

  const ai = await r.post("/api/ai-assistant/chat").set(auth).send({ messages: [] });
  check("ai-removed-404 " + ai.status, ai.status === 404);

  const spa = await r.get("/");
  check("spa-served " + spa.status, spa.status === 200);

  await app.close();
  console.log(process.exitCode ? "OFFLINE_E2E_FAIL" : "OFFLINE_E2E_PASS");
}
main().catch((e) => { console.error("OFFLINE_E2E_FAIL", e); process.exit(1); });
