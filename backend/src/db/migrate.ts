import { readFileSync } from 'fs';
import { join } from 'path';
import { database } from '../config/database.js';
import { logger } from '../utils/logger.js';

/**
 * Simple SQL splitter that handles $$ dollar-quoted strings
 */
function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = '';
  let i = 0;
  
  while (i < sql.length) {
    // Check for $$ (dollar-quoted string start)
    if (sql[i] === '$' && sql[i + 1] === '$') {
      // Found $$ - copy everything until we find the closing $$
      current += '$$';
      i += 2;
      
      // Find closing $$
      while (i < sql.length) {
        if (sql[i] === '$' && sql[i + 1] === '$') {
          current += '$$';
          i += 2;
          break;
        }
        current += sql[i];
        i++;
      }
      continue;
    }
    
    // Check for statement separator
    if (sql[i] === ';' && current.trim()) {
      statements.push(current.trim());
      current = '';
      i++;
      continue;
    }
    
    current += sql[i];
    i++;
  }
  
  // Add last statement
  if (current.trim()) {
    statements.push(current.trim());
  }
  
  return statements;
}

/**
 * Run database migrations
 */
async function runMigrations(): Promise<void> {
  logger.info('Starting database migrations...');

  const migrationFiles = [
    '001_create_users.sql',
    '002_create_core_tables.sql',
    '003_create_collaboration_tables.sql',
    '004_create_notifications_tables.sql',
  ];

  for (const file of migrationFiles) {
    try {
      const filePath = join(__dirname, 'migrations', file);
      const sql = readFileSync(filePath, 'utf-8');

      logger.info({ file }, 'Running migration');

      const statements = splitSqlStatements(sql);
      logger.info({ file, statementCount: statements.length }, 'Split into statements');

      for (let idx = 0; idx < statements.length; idx++) {
        const statement = statements[idx];
        // Skip comments and empty statements
        if (!statement.trim() || statement.startsWith('--')) {
          continue;
        }
        try {
          await database.query(statement);
        } catch (err: any) {
          // Log but continue if it's a "duplicate_object" error (code 42710)
          // or "duplicate_table" (42P07) - these are expected if rerunning migrations
          const errorCode = err?.code;
          if (errorCode === '42710' || errorCode === '42P07' || errorCode === '42701' || errorCode === '42P01') {
            logger.warn({ file, statementIdx: idx, errorCode }, 'Object already exists, continuing');
            continue;
          }
          // Re-throw other errors
          throw err;
        }
      }

      logger.info({ file }, 'Migration completed');
    } catch (error) {
      logger.error({ file, error }, 'Migration failed');
      throw error;
    }
  }

  logger.info('All migrations completed successfully');
  await database.close();
}

runMigrations().catch((error) => {
  logger.error({ error }, 'Migration process failed');
  process.exit(1);
});
