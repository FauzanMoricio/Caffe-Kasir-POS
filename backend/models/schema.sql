-- Café Management System - Database Schema
-- Production Blueprint v1.0

-- Drop tables if exist (for fresh setup)
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS transaction_items CASCADE;
DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS menu_recipes CASCADE;
DROP TABLE IF EXISTS menus CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS ingredients CASCADE;
DROP TABLE IF EXISTS shifts CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'kasir')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 2. Categories
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 3. Menus
CREATE TABLE menus (
  id SERIAL PRIMARY KEY,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  image_url TEXT,
  cost_price DECIMAL(12,2) DEFAULT 0,
  selling_price DECIMAL(12,2) NOT NULL,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 4. Ingredients
CREATE TABLE ingredients (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  unit VARCHAR(20) NOT NULL CHECK (unit IN ('gram', 'ml', 'pcs', 'kg', 'liter')),
  current_stock DECIMAL(12,2) DEFAULT 0,
  minimum_stock DECIMAL(12,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 5. Menu Recipes (linking menus to ingredients)
CREATE TABLE menu_recipes (
  id SERIAL PRIMARY KEY,
  menu_id INTEGER REFERENCES menus(id) ON DELETE CASCADE,
  ingredient_id INTEGER REFERENCES ingredients(id) ON DELETE CASCADE,
  quantity_used DECIMAL(12,2) NOT NULL,
  UNIQUE(menu_id, ingredient_id)
);

-- 6. Shifts
CREATE TABLE shifts (
  id SERIAL PRIMARY KEY,
  cashier_id INTEGER REFERENCES users(id),
  opening_cash DECIMAL(12,2) NOT NULL DEFAULT 0,
  closing_cash DECIMAL(12,2),
  total_cash_sales DECIMAL(12,2) DEFAULT 0,
  total_non_cash_sales DECIMAL(12,2) DEFAULT 0,
  difference DECIMAL(12,2),
  notes TEXT,
  opened_at TIMESTAMP DEFAULT NOW(),
  closed_at TIMESTAMP
);

-- 7. Transactions
CREATE TABLE transactions (
  id SERIAL PRIMARY KEY,
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  cashier_id INTEGER REFERENCES users(id),
  shift_id INTEGER REFERENCES shifts(id),
  total_amount DECIMAL(12,2) NOT NULL,
  payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('cash', 'qris', 'transfer')),
  status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('completed', 'refunded', 'pending_refund')),
  refund_reason TEXT,
  refund_approved_by INTEGER REFERENCES users(id),
  refund_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 8. Transaction Items
CREATE TABLE transaction_items (
  id SERIAL PRIMARY KEY,
  transaction_id INTEGER REFERENCES transactions(id) ON DELETE CASCADE,
  menu_id INTEGER REFERENCES menus(id),
  menu_name VARCHAR(100) NOT NULL,
  qty INTEGER NOT NULL,
  price DECIMAL(12,2) NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL
);

-- 9. Audit Logs
CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  action VARCHAR(50) NOT NULL,
  entity_type VARCHAR(50),
  entity_id INTEGER,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_transactions_invoice ON transactions(invoice_number);
CREATE INDEX idx_transactions_created ON transactions(created_at);
CREATE INDEX idx_transactions_shift ON transactions(shift_id);
CREATE INDEX idx_transaction_items_txn ON transaction_items(transaction_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at);
CREATE INDEX idx_shifts_cashier ON shifts(cashier_id);
CREATE INDEX idx_menus_category ON menus(category_id);

-- Seed: Default admin user (password: admin123)
INSERT INTO users (username, password, full_name, role)
VALUES ('admin', '$2b$10$YourHashWillBeHere', 'Administrator', 'admin');

-- Seed: Categories
INSERT INTO categories (name, description) VALUES
('Coffee', 'Hot and iced coffee beverages'),
('Non-Coffee', 'Non-coffee beverages'),
('Snack', 'Light snacks and pastries'),
('Meal', 'Main meals and dishes');

-- Seed: Sample Menus
INSERT INTO menus (category_id, name, description, cost_price, selling_price) VALUES
(1, 'Espresso', 'Single shot espresso', 5000, 15000),
(1, 'Americano', 'Espresso with hot water', 6000, 18000),
(1, 'Cappuccino', 'Espresso with steamed milk foam', 8000, 22000),
(1, 'Caffe Latte', 'Espresso with steamed milk', 8000, 22000),
(1, 'Iced Latte', 'Espresso with cold milk and ice', 9000, 25000),
(2, 'Matcha Latte', 'Premium matcha with milk', 10000, 28000),
(2, 'Chocolate', 'Rich hot chocolate', 8000, 22000),
(2, 'Lemon Tea', 'Fresh lemon tea', 5000, 15000),
(3, 'Croissant', 'Butter croissant', 7000, 18000),
(3, 'Roti Bakar', 'Toasted bread with butter and jam', 5000, 15000),
(4, 'Nasi Goreng', 'Indonesian fried rice', 12000, 28000),
(4, 'Mie Goreng', 'Indonesian fried noodles', 10000, 25000);

-- Seed: Ingredients
INSERT INTO ingredients (name, unit, current_stock, minimum_stock) VALUES
('Coffee Beans', 'gram', 5000, 500),
('Milk', 'ml', 10000, 1000),
('Sugar', 'gram', 3000, 300),
('Matcha Powder', 'gram', 500, 50),
('Chocolate Powder', 'gram', 1000, 100),
('Lemon', 'pcs', 50, 10),
('Tea Leaves', 'gram', 500, 50),
('Bread', 'pcs', 30, 5),
('Butter', 'gram', 500, 50),
('Rice', 'gram', 5000, 500),
('Noodles', 'gram', 3000, 300),
('Ice Cubes', 'pcs', 200, 30);

-- Seed: Recipes (Menu-Ingredient links)
INSERT INTO menu_recipes (menu_id, ingredient_id, quantity_used) VALUES
(1, 1, 18),   -- Espresso: 18g coffee
(2, 1, 18),   -- Americano: 18g coffee
(3, 1, 18),   -- Cappuccino: 18g coffee
(3, 2, 150),  -- Cappuccino: 150ml milk
(4, 1, 18),   -- Latte: 18g coffee
(4, 2, 200),  -- Latte: 200ml milk
(5, 1, 18),   -- Iced Latte: 18g coffee
(5, 2, 200),  -- Iced Latte: 200ml milk
(5, 12, 5),   -- Iced Latte: 5 ice cubes
(6, 4, 5),    -- Matcha: 5g matcha
(6, 2, 250),  -- Matcha: 250ml milk
(7, 5, 25),   -- Chocolate: 25g cocoa
(7, 2, 200),  -- Chocolate: 200ml milk
(8, 6, 1),    -- Lemon Tea: 1 lemon
(8, 7, 5),    -- Lemon Tea: 5g tea
(9, 9, 20),   -- Croissant: 20g butter
(10, 8, 2),   -- Roti Bakar: 2 bread
(10, 9, 15),  -- Roti Bakar: 15g butter
(11, 10, 200),-- Nasi Goreng: 200g rice
(12, 11, 150);-- Mie Goreng: 150g noodles
