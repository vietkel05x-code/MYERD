/**
 * Generate SKU from product name
 */
export const generateSKU = (productName) => {
  if (!productName || productName.trim() === '') {
    return `SP${Date.now().toString().slice(-8)}`;
  }
  
  // Remove Vietnamese diacritics
  const removeDiacritics = (str) => {
    return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  };
  
  // Convert to uppercase, remove diacritics, take first letters of words
  const words = removeDiacritics(productName.toUpperCase())
    .split(/\s+/)
    .filter(word => word.length > 0);
  
  if (words.length === 0) {
    return `SP${Date.now().toString().slice(-8)}`;
  }
  
  // Take first 2-3 letters from each word, max 3 words
  let sku = '';
  const maxWords = Math.min(words.length, 3);
  for (let i = 0; i < maxWords; i++) {
    const word = words[i].replace(/[^A-Z0-9]/g, '');
    if (word.length >= 2) {
      sku += word.substring(0, Math.min(3, word.length));
    } else if (word.length === 1) {
      sku += word;
    }
  }
  
  // If SKU is too short, pad with numbers
  if (sku.length < 3) {
    sku += Date.now().toString().slice(-5);
  }
  
  // Limit to 20 characters
  return sku.substring(0, 20).toUpperCase();
};

/**
 * Filter products by search text and type
 */
export const filterProductsBySearch = (products, searchText, searchType) => {
  if (!searchText) return products;
  
  const searchLower = searchText.toLowerCase();
  return products.filter(product => {
    if (searchType === 'all') {
      return (
        product.name?.toLowerCase().includes(searchLower) ||
        product.sku?.toLowerCase().includes(searchLower) ||
        product.barcode?.toLowerCase().includes(searchLower)
      );
    } else if (searchType === 'name') {
      return product.name?.toLowerCase().includes(searchLower);
    } else if (searchType === 'sku') {
      return product.sku?.toLowerCase().includes(searchLower);
    } else if (searchType === 'barcode') {
      return product.barcode?.toLowerCase().includes(searchLower);
    }
    return true;
  });
};

/**
 * Filter products by category
 */
export const filterProductsByCategory = (products, categoryFilter) => {
  if (categoryFilter === 'all') return products;
  if (categoryFilter === 'none') {
    return products.filter(product => !product.category_id);
  }
  return products.filter(product => product.category_id === parseInt(categoryFilter));
};

/**
 * Filter products by supplier
 */
export const filterProductsBySupplier = (products, supplierFilter) => {
  if (supplierFilter === 'all') return products;
  if (supplierFilter === 'none') {
    return products.filter(product => !product.supplier_id);
  }
  return products.filter(product => product.supplier_id === parseInt(supplierFilter));
};

/**
 * Sort products by category name
 */
export const sortProductsByCategory = (products) => {
  return [...products].sort((a, b) => {
    if (a.category_name && !b.category_name) return -1;
    if (!a.category_name && b.category_name) return 1;
    if (a.category_name && b.category_name) {
      return a.category_name.localeCompare(b.category_name, 'vi');
    }
    return 0;
  });
};

/**
 * Parse Excel row to product data
 */
export const parseExcelRowToProduct = (row, rowNum, categoryMap) => {
  const sku = row['Mã SKU (*)'] || row['Mã SKU'];
  const name = row['Tên sản phẩm (*)'] || row['Tên sản phẩm'];
  const unit = row['Đơn vị (*)'] || row['Đơn vị'];
  const priceCost = row['Giá vốn (*)'] || row['Giá vốn'];
  const priceSell = row['Giá bán (*)'] || row['Giá bán'];

  const errors = [];

  // Validate required fields
  if (!sku || sku.toString().trim() === '') {
    errors.push(`Dòng ${rowNum}: Thiếu "Mã SKU"`);
  }
  if (!name || name.toString().trim() === '') {
    errors.push(`Dòng ${rowNum}: Thiếu "Tên sản phẩm"`);
  }
  if (!unit || unit.toString().trim() === '') {
    errors.push(`Dòng ${rowNum}: Thiếu "Đơn vị"`);
  }
  if (priceCost === undefined || priceCost === null || priceCost === '') {
    errors.push(`Dòng ${rowNum}: Thiếu "Giá vốn"`);
  }
  if (priceSell === undefined || priceSell === null || priceSell === '') {
    errors.push(`Dòng ${rowNum}: Thiếu "Giá bán"`);
  }

  // Validate numeric fields
  const parsedPriceCost = parseFloat(priceCost);
  const parsedPriceSell = parseFloat(priceSell);
  if (priceCost !== undefined && priceCost !== null && priceCost !== '' && (isNaN(parsedPriceCost) || parsedPriceCost < 0)) {
    errors.push(`Dòng ${rowNum}: "Giá vốn" không hợp lệ (phải là số >= 0)`);
  }
  if (priceSell !== undefined && priceSell !== null && priceSell !== '' && (isNaN(parsedPriceSell) || parsedPriceSell < 0)) {
    errors.push(`Dòng ${rowNum}: "Giá bán" không hợp lệ (phải là số >= 0)`);
  }

  const parsedVatPercent = parseFloat(row['VAT %']);
  if (row['VAT %'] !== undefined && row['VAT %'] !== null && row['VAT %'] !== '' && (isNaN(parsedVatPercent) || parsedVatPercent < 0 || parsedVatPercent > 100)) {
    errors.push(`Dòng ${rowNum}: "VAT %" không hợp lệ (phải là số từ 0-100)`);
  }

  const parsedStockMin = parseInt(row['Tồn kho tối thiểu']);
  if (row['Tồn kho tối thiểu'] !== undefined && row['Tồn kho tối thiểu'] !== null && row['Tồn kho tối thiểu'] !== '' && (isNaN(parsedStockMin) || parsedStockMin < 0)) {
    errors.push(`Dòng ${rowNum}: "Tồn kho tối thiểu" không hợp lệ (phải là số nguyên >= 0)`);
  }

  const parsedWarranty = parseInt(row['Bảo hành (tháng)']);
  if (row['Bảo hành (tháng)'] !== undefined && row['Bảo hành (tháng)'] !== null && row['Bảo hành (tháng)'] !== '' && (isNaN(parsedWarranty) || parsedWarranty < 0)) {
    errors.push(`Dòng ${rowNum}: "Bảo hành (tháng)" không hợp lệ (phải là số nguyên >= 0)`);
  }

  // Parse stock quantity
  const stockQuantity = row['Tồn kho'];
  const parsedStockQuantity = stockQuantity !== undefined && stockQuantity !== null && stockQuantity !== '' 
    ? parseFloat(stockQuantity) 
    : null;
  if (stockQuantity !== undefined && stockQuantity !== null && stockQuantity !== '' && 
      (isNaN(parsedStockQuantity) || parsedStockQuantity < 0)) {
    errors.push(`Dòng ${rowNum}: "Tồn kho" không hợp lệ (phải là số >= 0)`);
  }

  // Check category exists
  const categoryName = row['Danh mục'];
  if (categoryName && categoryName.toString().trim() !== '' && !categoryMap.has(categoryName)) {
    errors.push(`Dòng ${rowNum}: Danh mục "${categoryName}" không tồn tại trong hệ thống`);
  }

  // Check if this is a variant row
  const variantName = row['Tên biến thể'];
  const isVariant = variantName && variantName.toString().trim() !== '';

  // Parse status
  const status = row['Trạng thái'];
  let isActive = true;
  if (status !== undefined && status !== null && status !== '') {
    const statusStr = status.toString().trim().toLowerCase();
    isActive = statusStr === 'hoạt động' || statusStr === 'active' || statusStr === '1' || statusStr === 'true';
  }

  // Parse image URL
  const imageUrl = row['Hình ảnh'];
  const parsedImageUrl = imageUrl !== undefined && imageUrl !== null && imageUrl !== '' 
    ? imageUrl.toString().trim() 
    : undefined;

  return {
    rowNum,
    isVariant,
    sku: sku?.toString().trim() || '',
    barcode: row['Mã vạch']?.toString().trim() || '',
    name: name?.toString().trim() || '',
    variantName: isVariant ? variantName.toString().trim() : '',
    description: row['Mô tả']?.toString().trim() || '',
    categoryId: categoryName ? categoryMap.get(categoryName) || null : null,
    unit: unit?.toString().trim() || 'cái',
    priceCost: parsedPriceCost || 0,
    priceSell: parsedPriceSell || 0,
    vatPercent: parsedVatPercent || 0,
    stockMin: parsedStockMin || 0,
    stockQuantity: parsedStockQuantity !== null ? parsedStockQuantity : undefined,
    warrantyMonths: parsedWarranty || 0,
    imageUrl: parsedImageUrl,
    isActive: isActive,
    errors: errors
  };
};

/**
 * Calculate bulk price adjustment
 */
export const calculateBulkPrice = (currentPrice, adjustType, adjustValue) => {
  if (adjustType === 'percent') {
    return currentPrice * (1 + adjustValue / 100);
  } else {
    return currentPrice + adjustValue;
  }
};

