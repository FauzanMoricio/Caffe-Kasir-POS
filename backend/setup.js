const bcrypt = require('bcrypt');
const pool = require('./config/db');
const fs = require('fs');
const path = require('path');

async function setupDatabase() {
    try {
        console.log('☕ Setting up Café Management database...\n');

        // Read and execute schema
        const schema = fs.readFileSync(path.join(__dirname, 'models', 'schema.sql'), 'utf-8');

        // Split and filter out the seed admin insert (we'll handle it with proper hash)
        const statements = schema.split(';').filter(s => s.trim() && !s.includes('$2b$10$YourHashWillBeHere'));

        for (const stmt of statements) {
            if (stmt.trim()) {
                await pool.query(stmt);
            }
        }
        console.log('✅ Schema created successfully');
        console.log('✅ Indexes created');
        console.log('✅ Seed data inserted (categories, menus, ingredients, recipes)');

        // Create admin user with properly hashed password
        const adminPassword = await bcrypt.hash('admin123', 10);
        await pool.query(
            'INSERT INTO users (username, password, full_name, role) VALUES ($1, $2, $3, $4) ON CONFLICT (username) DO NOTHING',
            ['admin', adminPassword, 'Administrator', 'admin']
        );
        console.log('✅ Admin user created (username: admin, password: admin123)');

        // Create default kasir user
        const kasirPassword = await bcrypt.hash('kasir123', 10);
        await pool.query(
            'INSERT INTO users (username, password, full_name, role) VALUES ($1, $2, $3, $4) ON CONFLICT (username) DO NOTHING',
            ['kasir', kasirPassword, 'Kasir Default', 'kasir']
        );
        console.log('✅ Kasir user created (username: kasir, password: kasir123)');

        console.log('\n🎉 Database setup complete!');
        console.log('📋 Tables: users, categories, menus, ingredients, menu_recipes, transactions, transaction_items, shifts, audit_logs');
        process.exit(0);
    } catch (err) {
        console.error('❌ Database setup error:', err.message);
        process.exit(1);
    }
}

setupDatabase();
