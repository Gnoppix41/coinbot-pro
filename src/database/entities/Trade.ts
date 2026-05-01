import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity('trades')
@Index(['cycleName', 'timestamp'])
export class Trade {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  cycleName!: string;

  @Column()
  success!: boolean;

  @Column({ type: 'decimal', precision: 20, scale: 8 })
  profitUSDT!: number;

  @Column({ type: 'decimal', precision: 20, scale: 8 })
  amountUSDT!: number;

  @Column({ type: 'jsonb', nullable: true })
  details?: any;

  @CreateDateColumn()
  timestamp!: Date;
}