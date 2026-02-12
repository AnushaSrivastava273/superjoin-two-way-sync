
import { pool } from './db';

async function fixSchema() {
    try {
        console.log('🔧 Fixing database schema...');

        // Fix sync_metadata
        try {
            console.log('Checking sync_metadata...');
            await pool.query('ALTER TABLE sync_metadata MODIFY column id INT AUTO_INCREMENT');
            console.log('✅ sync_metadata id set to AUTO_INCREMENT');
        } catch (error: any) {
            console.warn('⚠️ Could not alter sync_metadata (might already be correct or table empty?):', error.message);
        }

        // Fix inventory (just in case)
        try {
            console.log('Checking inventory...');
            await pool.query('ALTER TABLE inventory MODIFY column id INT AUTO_INCREMENT');
            console.log('✅ inventory id set to AUTO_INCREMENT');
        } catch (error: any) {
            console.warn('⚠️ Could not alter inventory:', error.message);
        }

        console.log('✨ Schema fix complete.');
        process.exit(0);
    } catch (error) {
        console.error('❌ Critical error fixing schema:', error);
        process.exit(1);
    }
}

fixSchema();
