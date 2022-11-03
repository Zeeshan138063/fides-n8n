import { INode } from 'n8n-workflow';
import { MigrationInterface, QueryRunner } from 'typeorm';
import * as config from '../../../../config';
import { logMigrationEnd, logMigrationStart } from '../../utils/migrationHelpers';
import { runInBatches } from '../../utils/migrationHelpers';
import { v4 as uuid } from 'uuid';

// add Fides Parameter Data in workflow objects

export class AddFidesParameterData1666794693331 implements MigrationInterface {

    name = 'AddFidesParameterData1666794693331';

    async up(queryRunner: QueryRunner): Promise<void> {
        logMigrationStart(this.name);

        const tablePrefix = config.getEnv('database.tablePrefix');

        await queryRunner.query(
            `ALTER TABLE \`${tablePrefix}workflow_entity\` ADD COLUMN "fidesParameterData" text`,
        );

        logMigrationEnd(this.name);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
		const tablePrefix = config.getEnv('database.tablePrefix');

		await queryRunner.query(`ALTER TABLE \`${tablePrefix}workflow_entity\` RENAME TO "temporary_workflow_entity"`);
		await queryRunner.query(
			`CREATE TABLE \`${tablePrefix}workflow_entity\` (
				"id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "name" varchar(128) NOT NULL, "active" boolean NOT NULL, "nodes" text NOT NULL, "connections" text NOT NULL, "createdAt" datetime NOT NULL, "updatedAt" datetime NOT NULL, "settings" text, "staticData" text, "pinData" text`,
		);
		await queryRunner.query(
			`INSERT INTO \`${tablePrefix}workflow_entity\` ("id", "name", "active", "nodes", "connections", "createdAt", "updatedAt", "settings", "staticData", "pinData") SELECT "id", "name", "active", "nodes", "connections", "createdAt", "updatedAt", "settings", "staticData", "pinData" FROM "temporary_workflow_entity"`,
		);
		await queryRunner.query(`DROP TABLE "temporary_workflow_entity"`);
	}
}