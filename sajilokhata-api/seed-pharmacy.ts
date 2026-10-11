/**
 * Pharmacy demo seed — run on a FRESH database (pharmacy branch, synchronize:true).
 *
 *   npx ts-node seed-pharmacy.ts
 *
 * Creates: demo pharmacy shop (with DDA + pharmacist info), owner login,
 * medicine categories, ~16 common Nepali medicines with batches
 * (including near-expiry + expired examples for the Expiry page demo).
 */
import * as dotenv from 'dotenv';
dotenv.config();

import * as bcrypt from 'bcryptjs';
import 'reflect-metadata';
import { DataSource } from 'typeorm';

import { Category } from './src/categories/entities/category.entity';
import { Customer } from './src/customers/entities/customer.entity';
import { Expense } from './src/expenses/entities/expense.entity';
import { KhataTransaction } from './src/khata-transactions/entities/khata-transaction.entity';
import { MedicineBatch } from './src/medicine-batches/entities/medicine-batch.entity';
import { Prescription } from './src/prescriptions/entities/prescription.entity';
import { Product } from './src/products/entities/product.entity';
import { Purchase, PurchaseItem } from './src/purchases/entities';
import { SaleItem } from './src/sales/entities/sale-items.entity';
import { Sale } from './src/sales/entities/sales.entity';
import { Shop } from './src/shops/entities/shop.entity';
import { StockMovement } from './src/stock-movements/entities/stock-movement.entity';
import { SupplierReturn } from './src/supplier-returns/entities/supplier-return.entity';
import { User } from './src/users/entities/user.entity';

const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  entities: [
    User, Shop, Category, Product, MedicineBatch, Prescription, SupplierReturn,
    Customer, Sale, SaleItem,
    KhataTransaction, Expense, StockMovement, Purchase, PurchaseItem,
  ],
  synchronize: true,
});

function plusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}
function minusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0];
}

const CATEGORIES = [
  { name: 'Tablets', description: 'Oral solid dosage' },
  { name: 'Capsules', description: 'Capsule formulations' },
  { name: 'Syrups & Liquids', description: 'Oral liquids, syrups, drops' },
  { name: 'Injections', description: 'Injectables' },
  { name: 'Topical', description: 'Ointments, creams, lotions' },
  { name: 'Supplements', description: 'Vitamins & supplements' },
];

// stock = base units (pcs). packSize = pcs per strip.
const MEDICINES: any[] = [
  { name: 'Paracetamol 500mg', genericName: 'Paracetamol', brandName: 'Crocin', strength: '500mg', dosageForm: 'tablet', packSize: 10, manufacturer: 'Deurali-Janta', schedule: 'OTC', requiresPrescription: false, purchasePrice: 1.2, sellingPrice: 2, stock: 1000, lowStockLimit: 100, batchNo: 'PCT-2401', mfg: minusDays(300), exp: plusDays(400) },
  { name: 'Amoxicillin 500mg', genericName: 'Amoxicillin', brandName: 'Amoxil', strength: '500mg', dosageForm: 'capsule', packSize: 10, manufacturer: 'Nepal Pharma', schedule: 'Rx', requiresPrescription: true, purchasePrice: 6, sellingPrice: 9, stock: 400, lowStockLimit: 50, batchNo: 'AMX-2310', mfg: minusDays(200), exp: plusDays(60) },
  { name: 'Cetirizine 10mg', genericName: 'Cetirizine', brandName: 'Cetzine', strength: '10mg', dosageForm: 'tablet', packSize: 10, manufacturer: 'Asian Pharma', schedule: 'OTC', requiresPrescription: false, purchasePrice: 1.5, sellingPrice: 3, stock: 600, lowStockLimit: 80, batchNo: 'CTZ-2405', mfg: minusDays(100), exp: plusDays(500) },
  { name: 'Omeprazole 20mg', genericName: 'Omeprazole', brandName: 'Omez', strength: '20mg', dosageForm: 'capsule', packSize: 10, manufacturer: 'Dabur Nepal', schedule: 'Rx', requiresPrescription: true, purchasePrice: 3, sellingPrice: 5, stock: 300, lowStockLimit: 40, batchNo: 'OMP-2402', mfg: minusDays(150), exp: plusDays(20) },
  { name: 'Azithromycin 500mg', genericName: 'Azithromycin', brandName: 'Azee', strength: '500mg', dosageForm: 'tablet', packSize: 5, manufacturer: 'Deurali-Janta', schedule: 'Rx', requiresPrescription: true, purchasePrice: 18, sellingPrice: 25, stock: 60, lowStockLimit: 20, batchNo: 'AZT-2312', mfg: minusDays(400), exp: minusDays(10) }, // EXPIRED demo
  { name: 'ORS Powder', genericName: 'Oral Rehydration Salts', brandName: 'Electral', strength: '21.8g', dosageForm: 'other', packSize: 1, manufacturer: 'Nepal Pharma', schedule: 'OTC', requiresPrescription: false, purchasePrice: 18, sellingPrice: 25, stock: 200, lowStockLimit: 30, batchNo: 'ORS-2403', mfg: minusDays(90), exp: plusDays(600) },
  { name: 'Vitamin C 500mg', genericName: 'Ascorbic Acid', brandName: 'Limcee', strength: '500mg', dosageForm: 'tablet', packSize: 10, manufacturer: 'Asian Pharma', schedule: 'OTC', requiresPrescription: false, purchasePrice: 2, sellingPrice: 4, stock: 500, lowStockLimit: 60, batchNo: 'VTC-2401', mfg: minusDays(120), exp: plusDays(300) },
  { name: 'Ibuprofen 400mg', genericName: 'Ibuprofen', brandName: 'Brufen', strength: '400mg', dosageForm: 'tablet', packSize: 10, manufacturer: 'Dabur Nepal', schedule: 'OTC', requiresPrescription: false, purchasePrice: 2.5, sellingPrice: 4, stock: 350, lowStockLimit: 50, batchNo: 'IBU-2311', mfg: minusDays(250), exp: plusDays(80) },
  { name: 'Cough Syrup 100ml', genericName: 'Dextromethorphan', brandName: 'Benadryl', strength: '100ml', dosageForm: 'syrup', packSize: 1, manufacturer: 'Nepal Pharma', schedule: 'OTC', requiresPrescription: false, purchasePrice: 85, sellingPrice: 110, stock: 80, lowStockLimit: 15, batchNo: 'CSY-2404', mfg: minusDays(60), exp: plusDays(550) },
  { name: 'Metformin 500mg', genericName: 'Metformin', brandName: 'Glycomet', strength: '500mg', dosageForm: 'tablet', packSize: 10, manufacturer: 'Asian Pharma', schedule: 'Rx', requiresPrescription: true, purchasePrice: 1.8, sellingPrice: 3, stock: 700, lowStockLimit: 100, batchNo: 'MET-2402', mfg: minusDays(180), exp: plusDays(350) },
  { name: 'Clonazepam 0.5mg', genericName: 'Clonazepam', brandName: 'Clonotril', strength: '0.5mg', dosageForm: 'tablet', packSize: 10, manufacturer: 'Nepal Pharma', schedule: 'Rx', requiresPrescription: true, isNarcotic: true, purchasePrice: 4, sellingPrice: 7, stock: 100, lowStockLimit: 10, batchNo: 'CLN-2401', mfg: minusDays(90), exp: plusDays(450) },
];

async function main() {
  await AppDataSource.initialize();
  console.log('Connected. Seeding pharmacy demo…');

  const shopRepo = AppDataSource.getRepository(Shop);
  const userRepo = AppDataSource.getRepository(User);
  const catRepo = AppDataSource.getRepository(Category);
  const prodRepo = AppDataSource.getRepository(Product);
  const batchRepo = AppDataSource.getRepository(MedicineBatch);
  const customerRepo = AppDataSource.getRepository(Customer);
  const rxRepo = AppDataSource.getRepository(Prescription);
  const returnRepo = AppDataSource.getRepository(SupplierReturn);

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  const shop = await shopRepo.save({
    name: 'Sajilo Pharmacy',
    address: 'Newroad, Pokhara-8, Gandaki',
    phone: '9856012345',
    ddaRegNo: 'DDA-2079-45213',
    pharmacistName: 'Sita Sharma',
    pharmacistRegNo: 'NPC-18742',
    panNo: '601234567',
    plan: 'pro',
    expiresAt,
  } as any);

  const password = await bcrypt.hash('demo1234', 10);
  await userRepo.save({
    name: 'Sita Sharma',
    email: 'demo@sajilopharmacy.com',
    password,
    role: 'owner',
    shop,
  } as any);

  const catMap: Record<string, Category> = {};
  for (const c of CATEGORIES) {
    catMap[c.name] = await catRepo.save({ ...c, shop } as any);
  }
  const catFor = (form: string) =>
    form === 'tablet' ? catMap['Tablets']
    : form === 'capsule' ? catMap['Capsules']
    : form === 'syrup' ? catMap['Syrups & Liquids']
    : form === 'injection' ? catMap['Injections']
    : form === 'ointment' ? catMap['Topical']
    : catMap['Supplements'];

  for (const m of MEDICINES) {
    const { batchNo, mfg, exp, ...rest } = m;
    const product = await prodRepo.save({
      ...rest,
      barcode: `MED-${Math.floor(100000 + Math.random() * 899999)}`,
      category: catFor(m.dosageForm),
      shop,
      isActive: true,
    } as any);
    await batchRepo.save({
      shop,
      product,
      batchNo,
      mfgDate: mfg,
      expiryDate: exp,
      quantity: m.stock,
      purchasePrice: m.purchasePrice,
      sellingPrice: m.sellingPrice,
      supplierName: m.manufacturer,
    } as any);
    if (m.name === 'Azithromycin 500mg') {
      // Demo: part of the expired batch already sent back to the distributor.
      await returnRepo.save({
        shop,
        product,
        supplierName: m.manufacturer,
        batchNo,
        quantity: 10,
        reason: 'expiry',
        amount: 10 * m.purchasePrice,
        note: 'Demo return — expired stock credit',
      } as any);
    }
  }

  // Demo patient + prescription (for Rx POS demo)
  const patient = await customerRepo.save({
    name: 'Hari Prasad Adhikari',
    phone: '9846011122',
    address: 'Pokhara-8',
    shop,
  } as any);
  const validTill = new Date();
  validTill.setDate(validTill.getDate() + 30);
  await rxRepo.save({
    shop,
    customer: patient,
    doctorName: 'Dr. Ramesh Karki',
    validTill: validTill.toISOString().split('T')[0],
    status: 'active',
    note: 'Monthly refill — hypertension',
  } as any);

  console.log('Done. Login: demo@sajilopharmacy.com / demo1234');
  await AppDataSource.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
