const db = require('../config/database');

const createTables = async () => {
  try {
    // Users table
    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(100) NOT NULL,
        role VARCHAR(20) DEFAULT 'staff' CHECK (role IN ('admin', 'staff', 'manager')),
        phone VARCHAR(20),
        email VARCHAR(100),
        is_active BOOLEAN DEFAULT true,
        last_login TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Categories table
    await db.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        parent_id INTEGER REFERENCES categories(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Suppliers table
    await db.query(`
      CREATE TABLE IF NOT EXISTS suppliers (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(200) NOT NULL,
        contact_person VARCHAR(100),
        phone VARCHAR(20),
        email VARCHAR(100),
        address TEXT,
        tax_code VARCHAR(50),
        payment_terms TEXT,
        notes TEXT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Products table
    await db.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        sku VARCHAR(50) UNIQUE NOT NULL,
        barcode VARCHAR(50) UNIQUE,
        name VARCHAR(200) NOT NULL,
        description TEXT,
        category_id INTEGER REFERENCES categories(id),
        unit VARCHAR(20) DEFAULT 'cái',
        unit_length DECIMAL(10, 2),
        price_cost DECIMAL(15, 2) DEFAULT 0,
        price_sell DECIMAL(15, 2) NOT NULL,
        vat_percent DECIMAL(5, 2) DEFAULT 10,
        stock_min INTEGER DEFAULT 0,
        warranty_months INTEGER DEFAULT 0,
        image_url VARCHAR(500),
        supplier_id INTEGER REFERENCES suppliers(id),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Product variants (for products with size, color, model variations)
    await db.query(`
      CREATE TABLE IF NOT EXISTS product_variants (
        id SERIAL PRIMARY KEY,
        product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
        variant_name VARCHAR(100) NOT NULL,
        sku VARCHAR(50) UNIQUE NOT NULL,
        barcode VARCHAR(50),
        price_cost DECIMAL(15, 2),
        price_sell DECIMAL(15, 2),
        attributes JSONB,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Warehouses table
    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouses (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL,
        address TEXT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Inventory table
    await db.query(`
      CREATE TABLE IF NOT EXISTS inventory (
        id SERIAL PRIMARY KEY,
        product_id INTEGER REFERENCES products(id),
        warehouse_id INTEGER DEFAULT 1 REFERENCES warehouses(id),
        quantity INTEGER DEFAULT 0,
        lot_number VARCHAR(50),
        expiry_date DATE,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create unique index to prevent duplicate inventory records
    await db.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_product_warehouse 
      ON inventory(product_id, warehouse_id, COALESCE(lot_number, ''))
    `);

    // Customers table
    await db.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(200) NOT NULL,
        phone VARCHAR(20),
        email VARCHAR(100),
        address TEXT,
        tax_code VARCHAR(50),
        company_name VARCHAR(200),
        notes TEXT,
        loyalty_points INTEGER DEFAULT 0,
        debt_limit DECIMAL(15, 2) DEFAULT 0,
        current_debt DECIMAL(15, 2) DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Purchase Orders table
    await db.query(`
      CREATE TABLE IF NOT EXISTS purchase_orders (
        id SERIAL PRIMARY KEY,
        po_number VARCHAR(50) UNIQUE NOT NULL,
        supplier_id INTEGER REFERENCES suppliers(id),
        warehouse_id INTEGER REFERENCES warehouses(id),
        status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'partial', 'received', 'cancelled')),
        order_date DATE DEFAULT CURRENT_DATE,
        expected_date DATE,
        total_amount DECIMAL(15, 2) DEFAULT 0,
        discount_amount DECIMAL(15, 2) DEFAULT 0,
        vat_amount DECIMAL(15, 2) DEFAULT 0,
        shipping_cost DECIMAL(15, 2) DEFAULT 0,
        final_amount DECIMAL(15, 2) DEFAULT 0,
        notes TEXT,
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Purchase Order Items
    await db.query(`
      CREATE TABLE IF NOT EXISTS purchase_order_items (
        id SERIAL PRIMARY KEY,
        po_id INTEGER REFERENCES purchase_orders(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id),
        quantity INTEGER NOT NULL,
        price DECIMAL(15, 2) NOT NULL,
        discount_percent DECIMAL(5, 2) DEFAULT 0,
        vat_percent DECIMAL(5, 2) DEFAULT 10,
        amount DECIMAL(15, 2) NOT NULL,
        received_quantity INTEGER DEFAULT 0
      )
    `);

    // Sales Orders table
    await db.query(`
      CREATE TABLE IF NOT EXISTS sales_orders (
        id SERIAL PRIMARY KEY,
        invoice_number VARCHAR(50) UNIQUE NOT NULL,
        customer_id INTEGER REFERENCES customers(id),
        sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('draft', 'suspended', 'completed', 'cancelled', 'returned')),
        subtotal DECIMAL(15, 2) DEFAULT 0,
        discount_amount DECIMAL(15, 2) DEFAULT 0,
        discount_percent DECIMAL(5, 2) DEFAULT 0,
        vat_amount DECIMAL(15, 2) DEFAULT 0,
        total_amount DECIMAL(15, 2) NOT NULL,
        payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'partial', 'paid')),
        payment_method VARCHAR(50),
        paid_amount DECIMAL(15, 2) DEFAULT 0,
        notes TEXT,
        invoice_type VARCHAR(20) DEFAULT 'retail' CHECK (invoice_type IN ('retail', 'vat')),
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Sales Order Items
    await db.query(`
      CREATE TABLE IF NOT EXISTS sales_order_items (
        id SERIAL PRIMARY KEY,
        sales_order_id INTEGER REFERENCES sales_orders(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id),
        quantity INTEGER NOT NULL,
        price DECIMAL(15, 2) NOT NULL,
        discount_percent DECIMAL(5, 2) DEFAULT 0,
        discount_amount DECIMAL(15, 2) DEFAULT 0,
        vat_percent DECIMAL(5, 2) DEFAULT 10,
        amount DECIMAL(15, 2) NOT NULL
      )
    `);

    // Returns table
    await db.query(`
      CREATE TABLE IF NOT EXISTS returns (
        id SERIAL PRIMARY KEY,
        return_number VARCHAR(50) UNIQUE NOT NULL,
        sales_order_id INTEGER REFERENCES sales_orders(id),
        customer_id INTEGER REFERENCES customers(id),
        return_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        reason TEXT,
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
        total_amount DECIMAL(15, 2) DEFAULT 0,
        refund_method VARCHAR(50),
        notes TEXT,
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Return Items
    await db.query(`
      CREATE TABLE IF NOT EXISTS return_items (
        id SERIAL PRIMARY KEY,
        return_id INTEGER REFERENCES returns(id) ON DELETE CASCADE,
        sales_item_id INTEGER REFERENCES sales_order_items(id),
        product_id INTEGER REFERENCES products(id),
        quantity INTEGER NOT NULL,
        price DECIMAL(15, 2) NOT NULL,
        amount DECIMAL(15, 2) NOT NULL,
        condition VARCHAR(50)
      )
    `);

    // Warranties table
    await db.query(`
      CREATE TABLE IF NOT EXISTS warranties (
        id SERIAL PRIMARY KEY,
        warranty_number VARCHAR(50) UNIQUE NOT NULL,
        sales_order_id INTEGER REFERENCES sales_orders(id),
        product_id INTEGER REFERENCES products(id),
        customer_id INTEGER REFERENCES customers(id),
        start_date DATE DEFAULT CURRENT_DATE,
        end_date DATE,
        status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'claimed', 'completed')),
        issue_description TEXT,
        repair_cost DECIMAL(15, 2) DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Transactions table (for payments, receipts, cash flow)
    await db.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id SERIAL PRIMARY KEY,
        transaction_number VARCHAR(50) UNIQUE NOT NULL,
        transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('sale', 'purchase', 'receipt', 'payment', 'adjustment')),
        ref_type VARCHAR(50),
        ref_id INTEGER,
        amount DECIMAL(15, 2) NOT NULL,
        payment_method VARCHAR(50),
        description TEXT,
        transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Inventory Adjustments table
    await db.query(`
      CREATE TABLE IF NOT EXISTS inventory_adjustments (
        id SERIAL PRIMARY KEY,
        adjustment_number VARCHAR(50) UNIQUE NOT NULL,
        product_id INTEGER REFERENCES products(id),
        warehouse_id INTEGER REFERENCES warehouses(id),
        quantity_before INTEGER NOT NULL,
        quantity_adjusted INTEGER NOT NULL,
        quantity_after INTEGER NOT NULL,
        reason TEXT NOT NULL,
        notes TEXT,
        approved_by INTEGER REFERENCES users(id),
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Promotions table
    await db.query(`
      CREATE TABLE IF NOT EXISTS promotions (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(200) NOT NULL,
        description TEXT,
        promotion_type VARCHAR(20) CHECK (promotion_type IN ('percentage', 'fixed', 'bundle', 'buy_x_get_y')),
        discount_value DECIMAL(15, 2),
        min_purchase DECIMAL(15, 2) DEFAULT 0,
        max_discount DECIMAL(15, 2),
        start_date DATE,
        end_date DATE,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Audit Logs table
    await db.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        action VARCHAR(50) NOT NULL,
        object_type VARCHAR(50) NOT NULL,
        object_id INTEGER,
        old_values JSONB,
        new_values JSONB,
        ip_address VARCHAR(50),
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // System Settings table
    await db.query(`
      CREATE TABLE IF NOT EXISTS settings (
        id SERIAL PRIMARY KEY,
        key VARCHAR(100) UNIQUE NOT NULL,
        value TEXT,
        description TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('✓ All tables created successfully');

    // Insert default warehouse
    await db.query(`
      INSERT INTO warehouses (code, name, address) 
      VALUES ('KHO-CHINH', 'Kho Chính', 'Tại cửa hàng')
      ON CONFLICT (code) DO NOTHING
    `);

    // Insert default admin user (password: admin123)
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await db.query(`
      INSERT INTO users (username, password_hash, full_name, role) 
      VALUES ('admin', $1, 'Administrator', 'admin')
      ON CONFLICT (username) DO NOTHING
    `, [hashedPassword]);

    // Insert default categories
    await db.query(`
      INSERT INTO categories (name, description) 
      VALUES 
        ('Điện lạnh', 'Thiết bị điện lạnh'),
        ('Điện dân dụng', 'Thiết bị điện dân dụng'),
        ('Nước', 'Thiết bị cấp thoát nước'),
        ('Phụ kiện', 'Phụ kiện điện nước')
      ON CONFLICT DO NOTHING
    `);

    // Insert default settings
    await db.query(`
      INSERT INTO settings (key, value, description) 
      VALUES 
        ('vat_percent', '10', 'Thuế VAT mặc định (%)'),
        ('allow_negative_stock', 'false', 'Cho phép bán khi hết hàng'),
        ('invoice_prefix', 'HD', 'Tiền tố mã hóa đơn'),
        ('store_name', 'Cửa Hàng Điện Nước', 'Tên cửa hàng'),
        ('store_address', '123 Đường ABC, Quận XYZ', 'Địa chỉ cửa hàng'),
        ('store_phone', '0123456789', 'Số điện thoại'),
        ('store_tax_code', '', 'Mã số thuế')
      ON CONFLICT (key) DO NOTHING
    `);

    console.log('✓ Default data inserted successfully');
    console.log('\n=== Database initialization completed ===');
    console.log('Default admin account:');
    console.log('  Username: admin');
    console.log('  Password: admin123');
    console.log('\n⚠️  Please change the default password after first login!');

  } catch (error) {
    console.error('Error creating tables:', error);
    throw error;
  }
};

module.exports = { createTables };
