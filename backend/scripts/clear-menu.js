/*
 * One-off script to delete all menu data (menu_items and categories)
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', 'config.env') });

const db = require('../config/database');

async function clearMenu() {
  try {
    console.log('Connecting to database...');
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      console.log('Deleting menu_items...');
      await conn.execute('DELETE FROM menu_items');
      console.log('Deleting categories...');
      await conn.execute('DELETE FROM categories');
      await conn.commit();
      console.log('✅ All menu items and categories deleted.');
    } catch (err) {
      await conn.rollback();
      console.error('❌ Failed to clear menu:', err.message);
      process.exitCode = 1;
    } finally {
      conn.release();
      process.exit();
    }
  } catch (e) {
    console.error('❌ DB connection error:', e.message);
    process.exit(1);
  }
}

clearMenu();


