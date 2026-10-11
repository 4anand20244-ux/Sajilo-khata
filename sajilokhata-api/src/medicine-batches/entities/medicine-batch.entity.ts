import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Product } from '../../products/entities';
import { Shop } from '../../shops/entities';

@Entity('medicine_batches')
@Index(['shop', 'expiryDate'])
@Index(['product', 'expiryDate'])
export class MedicineBatch {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Shop, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shop_id' })
  shop: Shop;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @Column()
  batchNo: string;

  @Column({ type: 'date', nullable: true })
  mfgDate: string;

  @Column({ type: 'date', nullable: true })
  expiryDate: string;

  // Quantity tracked in BASE units (pcs/tablets), never strips.
  @Column({ type: 'int', default: 0 })
  quantity: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  purchasePrice: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  sellingPrice: number;

  @Column({ nullable: true })
  supplierName: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
