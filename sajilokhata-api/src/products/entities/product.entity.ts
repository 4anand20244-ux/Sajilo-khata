import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { Category } from '../../categories/entities';
import { MedicineBatch } from '../../medicine-batches/entities';
import { PurchaseItem } from '../../purchases/entities';
import { SaleItem } from '../../sales/entities';
import { Shop } from '../../shops/entities';
import { StockMovement } from '../../stock-movements/entities';

@Entity('products')
export class Product {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => Shop, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'shop_id' })
    shop: Shop;

    @Column()
    name: string;

    // ── Pharmacy medicine master (V1) ──
    // Display name stays in `name` (e.g. "Paracetamol 500mg").
    // These extra fields power search, POS display, invoice & expiry logic.
    // All nullable/optional so existing general-store rows keep working.
    @Column({ nullable: true })
    genericName: string;

    @Column({ nullable: true })
    brandName: string;

    @Column({ nullable: true })
    strength: string; // e.g. "500mg", "250mg/5ml"

    @Column({ type: 'varchar', default: 'tablet' })
    dosageForm: string; // tablet|capsule|syrup|injection|drops|ointment|other

    // Units per strip/pack. Base stock unit is always pcs/tablets.
    // e.g. packSize=10 means 1 strip = 10 pcs. packSize=1 = sold per pc.
    @Column({ type: 'int', default: 1 })
    packSize: number;

    @Column({ nullable: true })
    manufacturer: string;

    @Column({ default: false })
    requiresPrescription: boolean;

    // Controlled / narcotic medicine (DDA Schedule H-type tracking).
    // Narcotic sales appear in the controlled-drugs register report.
    @Column({ default: false })
    isNarcotic: boolean;

    @Column({ type: 'varchar', default: 'OTC' })
    schedule: string; // OTC|Rx

    @Column({ nullable: true })
    rackLocation: string;

    // @Column()
    // sku: string;

    @Column({ nullable: true })
    imageUrl: string;

    @Column({ nullable: true })
    imageFileId: string; // for delete/update later

    @Column({ nullable: true })
    barcode: string;

    // @Column({ default: 'General' })
    // category: string;

    @ManyToOne(() => Category, {
        nullable: true,
        onDelete: 'SET NULL',
    })
    @JoinColumn({ name: 'category_id' })
    category: Category;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    purchasePrice: number;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    sellingPrice: number;

    @Column({ type: 'int', default: 0 })
    stock: number;

    @Column({ type: 'int', default: 5 })
    lowStockLimit: number;

    @Column({ default: true })
    isActive: boolean;

    @OneToMany(() => SaleItem, (saleItem) => saleItem.product)
    saleItems: SaleItem[];

    @OneToMany(() => PurchaseItem, (purchaseItem) => purchaseItem.product)
    purchaseItems: PurchaseItem[];

    @OneToMany(() => StockMovement, (movement) => movement.product)
    stockMovements: StockMovement[];

    @OneToMany(() => MedicineBatch, (batch) => batch.product)
    batches: MedicineBatch[];

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}