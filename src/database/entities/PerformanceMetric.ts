import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('performance_metrics')
export class PerformanceMetric {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  avgCycleScanMs?: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  avgDepthProcessMs?: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  avgTradeExecMs?: number;

  @Column({ default: 0 })
  totalOpportunities!: number;

  @Column({ default: 0 })
  totalTrades!: number;

  @CreateDateColumn()
  timestamp!: Date;
}