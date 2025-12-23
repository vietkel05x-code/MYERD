import api from './api';

export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  getMe: () => api.get('/auth/me'),
  register: (userData) => api.post('/auth/register', userData),
};

export const productService = {
  getProducts: (params) => api.get('/products', { params }),
  getProductById: (id) => api.get(`/products/${id}`),
  getProductByBarcode: (barcode) => api.get(`/products/barcode/${barcode}`),
  getProductBySku: (sku) => api.get(`/products/sku/${sku}`),
  searchProduct: (code) => api.get('/products/search', { params: { code } }),
  createProduct: (data) => api.post('/products', data),
  updateProduct: (id, data) => api.put(`/products/${id}`, data),
  deleteProduct: (id) => api.delete(`/products/${id}`),
  getLowStock: () => api.get('/products/low-stock'),
  getPriceHistory: (id) => api.get(`/products/${id}/price-history`),
};

export const variantService = {
  getProductVariants: (productId) => api.get(`/products/${productId}/variants`),
  createVariant: (productId, data) => api.post(`/products/${productId}/variants`, data),
  bulkCreateVariants: (productId, variants) => api.post(`/products/${productId}/variants/bulk`, { variants }),
  updateVariant: (variantId, data) => api.put(`/variants/${variantId}`, data),
  deleteVariant: (variantId) => api.delete(`/variants/${variantId}`),
  getVariantByBarcode: (barcode) => api.get(`/variants/barcode/${barcode}`),
};

export const inventoryService = {
  getInventory: (params) => api.get('/inventory', { params }),
  receiptInventory: (data) => api.post('/inventory/receipt', data),
  adjustInventory: (data) => api.post('/inventory/adjustment', data),
  getHistory: (params) => api.get('/inventory/history', { params }),
  checkStock: (params) => api.get('/inventory/check-stock', { params }),
};

export const salesService = {
  createSale: (data) => api.post('/sales', data),
  getSales: (params) => api.get('/sales', { params }),
  getSaleById: (id) => api.get(`/sales/${id}`),
  suspendSale: (id) => api.post(`/sales/${id}/suspend`),
  cancelSale: (id, data) => api.post(`/sales/${id}/cancel`, data),
  getSuspendedOrders: () => api.get('/sales/suspended'),
  makePayment: (id, data) => api.post(`/sales/${id}/payment`, data),
  // Draft orders
  saveDraftOrder: (data) => api.post('/sales/drafts', data),
  getDraftOrders: () => api.get('/sales/drafts'),
  completeDraftOrder: (id, data) => api.post(`/sales/drafts/${id}/complete`, data),
  deleteDraftOrder: (id) => api.delete(`/sales/drafts/${id}`),
};

export const categoryService = {
  getCategories: (params) => api.get('/categories', { params }),
  getCategoryById: (id) => api.get(`/categories/${id}`),
  createCategory: (data) => api.post('/categories', data),
  updateCategory: (id, data) => api.put(`/categories/${id}`, data),
  deleteCategory: (id) => api.delete(`/categories/${id}`),
  assignProductsToCategory: (data) => api.post('/categories/assign-products', data),
};

export const customerService = {
  getCustomers: (params) => api.get('/customers', { params }),
  getCustomerById: (id) => api.get(`/customers/${id}`),
  getCustomerHistory: (id, params) => api.get(`/customers/${id}/history`, { params }),
  createCustomer: (data) => api.post('/customers', data),
  updateCustomer: (id, data) => api.put(`/customers/${id}`, data),
  deleteCustomer: (id) => api.delete(`/customers/${id}`),
};

export const reportService = {
  getRevenue: (params) => api.get('/reports/revenue', { params }),
  getInventoryReport: (params) => api.get('/reports/inventory', { params }),
  getProfit: (params) => api.get('/reports/profit', { params }),
  getDebt: () => api.get('/reports/debt'),
  getTopSelling: (params) => api.get('/reports/top-selling', { params }),
  getDashboard: () => api.get('/reports/dashboard'),
  getTopProducts: (params) => api.get('/reports/top-products', { params }),
};

export const stockInService = {
  getStockIns: (params) => api.get('/stock-in', { params }),
  getStockInById: (id) => api.get(`/stock-in/${id}`),
  createStockIn: (data) => api.post('/stock-in', data),
  receiveStock: (id, data) => api.post(`/stock-in/${id}/receive`, data),
  cancelStockIn: (id, data) => api.post(`/stock-in/${id}/cancel`, data),
  getSuppliers: () => api.get('/stock-in/meta/suppliers'),
  getWarehouses: () => api.get('/stock-in/meta/warehouses'),
  createSupplier: (data) => api.post('/suppliers', data),
  updateSupplier: (id, data) => api.put(`/suppliers/${id}`, data),
  deleteSupplier: (id) => api.delete(`/suppliers/${id}`),
  makePayment: (id, data) => api.post(`/stock-in/${id}/payment`, data),
};
