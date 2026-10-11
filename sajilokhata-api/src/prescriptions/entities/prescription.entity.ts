import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Customer } from '../../customers/entities';
import { Sale } from '../../sales/entities';
import { Shop } from '../../shops/entities';

@Entity('prescriptions')
export class Prescription {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Shop, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shop_id' })
  shop: Shop;

  // Patient this prescription belongs to (nullable → walk-in allowed)
  @ManyToOne(() => Customer, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'customer_id' })
  customer: Customer;

  @Column({ nullable: true })
  doctorName: string;

  @Column({ nullable: true })
  imageUrl: string;

  @Column({ nullable: true })
  imageFileId: string;

  @Column({ type: 'date', nullable: true })
  validTill: string;

  @Column({ type: 'varchar', default: 'active' })
  status: string; // active|expired|archived

  @Column({ type: 'text', nullable: true })
  note: string;

  @OneToMany(() => Sale, (sale) => sale.prescription)
  sales: Sale[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
