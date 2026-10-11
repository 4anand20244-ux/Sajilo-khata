import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { MedicineBatch } from '../../medicine-batches/entities';
import { Product } from '../../products/entities';
import { Shop } from '../../shops/entities';

/**
 * Stock sent BACK to the distributor — expired, damaged, or otherwise
 * unsellable. Decrements batch + product stock and records the recovered value.
 */
@Entity('supplier_returns')
export class SupplierReturn {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Shop, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shop_id' })
  shop: Shop;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @ManyToOne(() => MedicineBatch, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'batch_id' })
  batch: MedicineBatch;

  @Column({ nullable: true })
  supplierName: string;

  @Column({ nullable: true })
  batchNo: string;

  @Column({ type: 'int' })
  quantity: number; // pcs returned

  @Column({ type: 'varchar', default: 'expiry' })
  reason: string; // expiry|damaged|other

  // Refund/credit value recovered from the supplier
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  amount: number;

  @Column({ type: 'text', nullable: true })
  note: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
