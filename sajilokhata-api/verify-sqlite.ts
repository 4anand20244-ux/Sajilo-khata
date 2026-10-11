/* TEMP verification (deleted after pass): all entities on SQLite. */
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Admin } from './src/admin/entities/admin.entity';
import { AiConversation } from './src/ai-assistant/entities/ai-conversation.entity';
import { AuditLog } from './src/audit-log/entities/audit-log.entity';
import { Category } from './src/categories/entities/category.entity';
import { Customer } from './src/customers/entities/customer.entity';
import { Expense } from './src/expenses/entities/expense.entity';
import { KhataTransaction } from './src/khata-transactions/entities/khata-transaction.entity';
import { MedicineBatch } from './src/medicine-batches/entities/medicine-batch.entity';
import { Payment } from './src/payment/entities/payment.entity';
import { PosSession } from './src/pos-sessions/entities/pos-session.entity';
import { Prescription } from './src/prescriptions/entities/prescription.entity';
import { Product } from './src/products/entities/product.entity';
import { Purchase, PurchaseItem } from './src/purchases/entities';
import { Sale, SaleItem } from './src/sales/entities';
import { Shop } from './src/shops/entities/shop.entity';
import { StockMovement } from './src/stock-movements/entities/stock-movement.entity';
import { SupplierReturn } from './src/supplier-returns/entities/supplier-return.entity';
import { User } from './src/users/entities/user.entity';

async function main() {
  const ds = new DataSource({
    type: 'better-sqlite3',
    database: ':memory:',
    entities: [Admin, AiConversation, AuditLog, Category, Customer, Expense, KhataTransaction, MedicineBatch, Payment, PosSession, Prescription, Product, Purchase, PurchaseItem, Sale, SaleItem, Shop, StockMovement, SupplierReturn, User],
    synchronize: true,
  });
  await ds.initialize();
  console.log('SCHEMA_OK');

  const shop = await ds.getRepository(Shop).save({ name: 'T', address: 'A', phone: 'P', plan: 'trial' });
  const user = await ds.getRepository(User).save({ name: 'U', email: 'u@x.com', password: 'h', role: 'owner', shop });
  const product = await ds.getRepository(Product).save({ name: 'Paracetamol 500mg', purchasePrice: 1.2, sellingPrice: 2, stock: 100, shop });
  await ds.getRepository(MedicineBatch).save({ shop, product, batchNo: 'B1', expiryDate: '2027-01-01', quantity: 100 });
  const customer = await ds.getRepository(Customer).save({ name: 'C', shop });
  const rx = await ds.getRepository(Prescription).save({ shop, customer, doctorName: 'Dr X', status: 'active' });
  const sale = await ds.getRepository(Sale).save({
    shop, user, customer, prescription: rx, invoiceNumber: 'INV-1',
    subtotal: 20, discount: 0, tax: 0, totalAmount: 20, paidAmount: 20, dueAmount: 0,
    paymentMethod: 'cash', paymentStatus: 'paid',
  });
  await ds.getRepository(SaleItem).save({ sale, product, quantity: 10, unitPrice: 2, purchasePrice: 1.2, subtotal: 20, profit: 8, batchNo: 'B1' });
  await ds.getRepository(Purchase).save({ shop, invoiceNumber: 'PUR-1', totalAmount: 10, paidAmount: 10, dueAmount: 0, paymentMethod: 'cash', paymentStatus: 'paid' });
  await ds.getRepository(SupplierReturn).save({ shop, product, quantity: 5, reason: 'expiry', amount: 6 });
  await ds.getRepository(Expense).save({ shop, title: 'Rent', amount: 5000 });
  await ds.getRepository(KhataTransaction).save({ shop, customer, type: 'credit', amount: 100 });
  await ds.getRepository(StockMovement).save({ shop, product, type: 'out', quantity: 10 });
  await ds.getRepository(AiConversation).save({ shop, user, title: 'T', messages: [{ role: 'user', content: 'hi' }] });
  await ds.getRepository(AuditLog).save({ shop, action: 'CREATE', entityType: 'T', oldValues: { a: 1 }, newValues: { b: [1, 2] } });
  await ds.getRepository(Category).save({ name: 'Tablets', shop });
  await ds.getRepository(Payment).save({ shop, pidx: 'p1', amount: 100, purchaseOrderId: 'o1' });
  await ds.getRepository(PosSession).save({ sessionCode: 'ABC123', shopId: shop.id });

  const back = await ds.getRepository(Sale).findOne({ where: { id: sale.id }, relations: { prescription: true, customer: true } });
  console.log('SALE_ENUM=' + back?.paymentMethod + '/' + back?.paymentStatus + ' RX=' + (back as any)?.prescription?.doctorName);
  const conv = await ds.getRepository(AiConversation).findOneByOrFail({ title: 'T' });
  console.log('JSON_ARR=' + Array.isArray(conv.messages));
  console.log('ALL_ENTITIES_PASS');
  await ds.destroy();
}
main().catch((e) => { console.error('VERIFY_FAIL', e); process.exit(1); });
