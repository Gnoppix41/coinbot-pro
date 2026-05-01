"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.$npmConfigName1775494776024 = void 0;
class $npmConfigName1775494776024 {
    constructor() {
        this.name = ' $npmConfigName1775494776024';
    }
    async up(queryRunner) {
        await queryRunner.query(`DROP INDEX "public"."idx_trades_cycle_timestamp"`);
        await queryRunner.query(`DROP INDEX "public"."idx_orderbook_symbol_timestamp"`);
        await queryRunner.query(`ALTER TABLE "trades" DROP COLUMN "cycleName"`);
        await queryRunner.query(`ALTER TABLE "trades" ADD "cycleName" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "trades" ALTER COLUMN "timestamp" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "trades" ALTER COLUMN "timestamp" SET DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "performance_metrics" ALTER COLUMN "totalOpportunities" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "performance_metrics" ALTER COLUMN "totalTrades" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "performance_metrics" ALTER COLUMN "timestamp" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "performance_metrics" ALTER COLUMN "timestamp" SET DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "order_book_snapshots" DROP COLUMN "symbol"`);
        await queryRunner.query(`ALTER TABLE "order_book_snapshots" ADD "symbol" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "order_book_snapshots" ALTER COLUMN "timestamp" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "order_book_snapshots" ALTER COLUMN "timestamp" SET DEFAULT now()`);
        await queryRunner.query(`CREATE INDEX "IDX_88db0ef041cd32bfc9f56ff4bd" ON "trades" ("cycleName", "timestamp") `);
        await queryRunner.query(`CREATE INDEX "IDX_5432a50410dbe8797705ad6f55" ON "order_book_snapshots" ("symbol", "timestamp") `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX "public"."IDX_5432a50410dbe8797705ad6f55"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_88db0ef041cd32bfc9f56ff4bd"`);
        await queryRunner.query(`ALTER TABLE "order_book_snapshots" ALTER COLUMN "timestamp" SET DEFAULT CURRENT_TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "order_book_snapshots" ALTER COLUMN "timestamp" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "order_book_snapshots" DROP COLUMN "symbol"`);
        await queryRunner.query(`ALTER TABLE "order_book_snapshots" ADD "symbol" character varying(50) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "performance_metrics" ALTER COLUMN "timestamp" SET DEFAULT CURRENT_TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "performance_metrics" ALTER COLUMN "timestamp" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "performance_metrics" ALTER COLUMN "totalTrades" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "performance_metrics" ALTER COLUMN "totalOpportunities" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "trades" ALTER COLUMN "timestamp" SET DEFAULT CURRENT_TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "trades" ALTER COLUMN "timestamp" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "trades" DROP COLUMN "cycleName"`);
        await queryRunner.query(`ALTER TABLE "trades" ADD "cycleName" character varying(255) NOT NULL`);
        await queryRunner.query(`CREATE INDEX "idx_orderbook_symbol_timestamp" ON "order_book_snapshots" ("symbol", "timestamp") `);
        await queryRunner.query(`CREATE INDEX "idx_trades_cycle_timestamp" ON "trades" ("cycleName", "timestamp") `);
    }
}
exports.$npmConfigName1775494776024 = $npmConfigName1775494776024;
