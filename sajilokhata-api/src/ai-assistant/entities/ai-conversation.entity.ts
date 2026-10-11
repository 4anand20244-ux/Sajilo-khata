import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

import { Shop } from "../../shops/entities/shop.entity";
import { User } from "../../users/entities/user.entity";

@Entity("ai_conversations")
export class AiConversation {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Shop, { onDelete: "CASCADE" })
  @JoinColumn({ name: "shop_id" })
  shop: Shop;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column()
  title: string;

  // simple-json works on both Postgres (online) and SQLite (offline .exe)
  @Column({ type: "simple-json", nullable: true })
  messages: { role: string; content: string; chart?: any; pendingAction?: any; options?: string[] }[];

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
