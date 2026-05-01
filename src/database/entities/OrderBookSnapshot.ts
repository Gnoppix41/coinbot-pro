import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity('order_book_snapshots')
@Index(['symbol', 'timestamp'])
export class OrderBookSnapshot {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  symbol!: string;

  @Column({ type: 'jsonb' })
  bids!: any;

  @Column({ type: 'jsonb' })
  asks!: any;

  @CreateDateColumn()
  timestamp!: Date;
}