const db = require('../config/database');

// Revenue report
exports.getRevenueReport = async (req, res) => {
  try {
    const { startDate, endDate, groupBy = 'day' } = req.query;

    let dateFormat;
    switch (groupBy) {
      case 'month':
        dateFormat = 'YYYY-MM';
        break;
      case 'week':
        dateFormat = 'YYYY-IW';
        break;
      default:
        dateFormat = 'YYYY-MM-DD';
    }

    let query = `
      SELECT 
        TO_CHAR(created_at, $1) as period,
        COUNT(*) as total_orders,
        SUM(total_amount) as total_revenue,
        SUM(paid_amount) as total_paid,
        SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END) as paid_orders
      FROM sales_orders
      WHERE status != 'cancelled'
    `;
    const params = [dateFormat];
    let paramIndex = 2;

    if (startDate) {
      query += ` AND DATE(created_at) >= $${paramIndex++}`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND DATE(created_at) <= $${paramIndex++}`;
      params.push(endDate);
    }

    query += ' GROUP BY period ORDER BY period DESC';

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Revenue report error:', error);
    res.status(500).json({ message: 'Lỗi tạo báo cáo doanh thu' });
  }
};

// Inventory report
exports.getInventoryReport = async (req, res) => {
  try {
    const { lowStock, category } = req.query;

    let query = `
      SELECT 
        p.id, p.sku, p.name, p.unit, p.price_cost, p.price_sell, p.stock_min,
        c.name as category_name,
        COALESCE(i.quantity, 0) as stock_quantity,
        COALESCE(i.quantity, 0) * p.price_cost as stock_value
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN inventory i ON p.id = i.product_id
      WHERE p.is_active = true
    `;
    const params = [];
    let paramIndex = 1;

    if (lowStock === 'true') {
      query += ` AND COALESCE(i.quantity, 0) <= p.stock_min`;
    }

    if (category) {
      query += ` AND p.category_id = $${paramIndex++}`;
      params.push(category);
    }

    query += ' ORDER BY p.name';

    const result = await db.query(query, params);

    // Calculate summary
    const summary = {
      totalProducts: result.rows.length,
      totalStockValue: result.rows.reduce((sum, row) => sum + parseFloat(row.stock_value || 0), 0),
      lowStockCount: result.rows.filter(row => row.stock_quantity <= row.stock_min).length
    };

    res.json({
      items: result.rows,
      summary
    });
  } catch (error) {
    console.error('Inventory report error:', error);
    res.status(500).json({ message: 'Lỗi tạo báo cáo tồn kho' });
  }
};

// Profit report
exports.getProfitReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let query = `
      SELECT 
        so.invoice_number,
        so.created_at as sale_date,
        so.total_amount as revenue,
        SUM(soi.quantity * p.price_cost) as cost,
        so.total_amount - SUM(soi.quantity * p.price_cost) as profit,
        c.name as customer_name
      FROM sales_orders so
      JOIN sales_order_items soi ON so.id = soi.sales_order_id
      JOIN products p ON soi.product_id = p.id
      LEFT JOIN customers c ON so.customer_id = c.id
      WHERE so.status = 'completed'
    `;
    const params = [];
    let paramIndex = 1;

    if (startDate) {
      query += ` AND DATE(so.created_at) >= $${paramIndex++}`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND DATE(so.created_at) <= $${paramIndex++}`;
      params.push(endDate);
    }

    query += `
      GROUP BY so.id, so.invoice_number, so.created_at, so.total_amount, c.name
      ORDER BY so.created_at DESC
    `;

    const result = await db.query(query, params);

    // Calculate summary
    const summary = {
      totalRevenue: result.rows.reduce((sum, row) => sum + parseFloat(row.revenue || 0), 0),
      totalCost: result.rows.reduce((sum, row) => sum + parseFloat(row.cost || 0), 0),
      totalProfit: result.rows.reduce((sum, row) => sum + parseFloat(row.profit || 0), 0)
    };

    res.json({
      items: result.rows,
      summary
    });
  } catch (error) {
    console.error('Profit report error:', error);
    res.status(500).json({ message: 'Lỗi tạo báo cáo lợi nhuận' });
  }
};

// Debt report
exports.getDebtReport = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        c.id, c.code, c.name, c.phone, c.debt_limit,
        c.current_debt,
        COUNT(so.id) as unpaid_orders,
        COALESCE(SUM(so.total_amount - so.paid_amount), 0) as total_debt
      FROM customers c
      LEFT JOIN sales_orders so ON c.id = so.customer_id 
        AND so.payment_status != 'paid' 
        AND so.status != 'cancelled'
      WHERE c.current_debt > 0 OR COUNT(so.id) > 0
      GROUP BY c.id, c.code, c.name, c.phone, c.debt_limit, c.current_debt
      ORDER BY c.current_debt DESC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Debt report error:', error);
    res.status(500).json({ message: 'Lỗi tạo báo cáo công nợ' });
  }
};

// Top selling products
exports.getTopSellingProducts = async (req, res) => {
  try {
    const { startDate, endDate, limit = 10 } = req.query;

    let query = `
      SELECT 
        p.id, p.sku, p.name, p.unit,
        SUM(soi.quantity) as total_sold,
        SUM(soi.amount) as total_revenue,
        COUNT(DISTINCT soi.sales_order_id) as order_count
      FROM sales_order_items soi
      JOIN products p ON soi.product_id = p.id
      JOIN sales_orders so ON soi.sales_order_id = so.id
      WHERE so.status != 'cancelled'
    `;
    const params = [];
    let paramIndex = 1;

    if (startDate) {
      query += ` AND DATE(so.created_at) >= $${paramIndex++}`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND DATE(so.created_at) <= $${paramIndex++}`;
      params.push(endDate);
    }

    query += `
      GROUP BY p.id, p.sku, p.name, p.unit
      ORDER BY total_sold DESC
      LIMIT $${paramIndex}
    `;
    params.push(limit);

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Top selling products error:', error);
    res.status(500).json({ message: 'Lỗi lấy sản phẩm bán chạy' });
  }
};

// Dashboard statistics - OPTIMIZED: Single query instead of 4 separate queries
exports.getDashboardStats = async (req, res) => {
  try {
    // Single query using CTEs for all dashboard stats
    const result = await db.query(`
      WITH today_sales AS (
        SELECT 
          COUNT(*) as total_orders,
          COALESCE(SUM(total_amount), 0) as total_revenue,
          COALESCE(SUM(paid_amount), 0) as total_paid
        FROM sales_orders
        WHERE DATE(created_at) = CURRENT_DATE AND status != 'cancelled'
      ),
      low_stock AS (
        SELECT COUNT(*) as count
        FROM inventory i
        JOIN products p ON i.product_id = p.id
        WHERE i.quantity <= p.stock_min AND p.is_active = true
      ),
      pending_orders AS (
        SELECT COUNT(*) as count
        FROM sales_orders
        WHERE payment_status != 'paid' AND status = 'completed'
      ),
      total_customers AS (
        SELECT COUNT(*) as count
        FROM customers
        WHERE is_active = true
      )
      SELECT 
        ts.total_orders,
        ts.total_revenue,
        ts.total_paid,
        ls.count as low_stock_count,
        po.count as pending_orders_count,
        tc.count as total_customers
      FROM today_sales ts
      CROSS JOIN low_stock ls
      CROSS JOIN pending_orders po
      CROSS JOIN total_customers tc
    `);

    const row = result.rows[0];
    res.json({
      todaySales: {
        total_orders: parseInt(row.total_orders) || 0,
        total_revenue: parseFloat(row.total_revenue) || 0,
        total_paid: parseFloat(row.total_paid) || 0
      },
      lowStockCount: parseInt(row.low_stock_count) || 0,
      pendingOrdersCount: parseInt(row.pending_orders_count) || 0,
      customers: {
        total_customers: parseInt(row.total_customers) || 0
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Lỗi lấy thống kê dashboard' });
  }
};
