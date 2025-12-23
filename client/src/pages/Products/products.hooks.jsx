import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Modal, message, Form } from 'antd';
import { productService, categoryService, variantService, stockInService, inventoryService } from '../../services';
import { generateSKU, filterProductsBySearch, filterProductsByCategory, filterProductsBySupplier, sortProductsByCategory, parseExcelRowToProduct, calculateBulkPrice } from './products.utils';
import * as XLSX from 'xlsx';
import dayjs from 'dayjs';

export const useProducts = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [searchType, setSearchType] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [form] = Form.useForm();
  const [barcodeWarning, setBarcodeWarning] = useState(null);
  
  const [priceHistoryVisible, setPriceHistoryVisible] = useState(false);
  const [priceHistory, setPriceHistory] = useState([]);
  const [selectedProductName, setSelectedProductName] = useState('');
  const [barcodeScannerVisible, setBarcodeScannerVisible] = useState(false);

  const [variantsModalVisible, setVariantsModalVisible] = useState(false);
  const [selectedProductForVariants, setSelectedProductForVariants] = useState(null);
  const [variants, setVariants] = useState([]);
  const [variantForm] = Form.useForm();
  const [editingVariant, setEditingVariant] = useState(null);

  const [importModalVisible, setImportModalVisible] = useState(false);
  const [bulkPriceModalVisible, setBulkPriceModalVisible] = useState(false);
  const [bulkPriceForm] = Form.useForm();
  const [suppliers, setSuppliers] = useState([]);
  const [supplierFilter, setSupplierFilter] = useState('all');
  const fileInputRef = useRef(null);

  const loadCategories = useCallback(async () => {
    try {
      const data = await categoryService.getCategories();
      setCategories(data);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  }, []);

  const loadSuppliers = useCallback(async () => {
    try {
      const data = await stockInService.getSuppliers();
      setSuppliers(data);
    } catch (error) {
      console.error('Error loading suppliers:', error);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      let data = await productService.getProducts({ search: searchText, limit: 1000, active: 'all' });
      
      let filteredProducts = data.products || [];
      
      filteredProducts = filterProductsBySearch(filteredProducts, searchText, searchType);
      filteredProducts = filterProductsByCategory(filteredProducts, categoryFilter);
      filteredProducts = filterProductsBySupplier(filteredProducts, supplierFilter);
      filteredProducts = sortProductsByCategory(filteredProducts);
      
      setProducts(filteredProducts);
    } catch (error) {
      message.error('Lỗi tải dữ liệu sản phẩm');
    } finally {
      setLoading(false);
    }
  }, [searchText, searchType, categoryFilter, supplierFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProducts();
    }, 100);

    return () => clearTimeout(timer);
  }, [searchText, searchType, categoryFilter, supplierFilter, loadProducts]);

  useEffect(() => {
    loadCategories();
    loadSuppliers();
  }, [loadCategories, loadSuppliers]);

  const handleSearch = useCallback(() => {
    loadProducts();
  }, [loadProducts]);

  const handleAdd = useCallback(() => {
    setEditingProduct(null);
    form.resetFields();
    setBarcodeWarning(null);
    form.setFieldsValue({
      sku: '',
      vatPercent: 0,
      warrantyMonths: 0,
      isActive: true,
    });
    setModalVisible(true);
  }, [form]);

  const handleEdit = useCallback((record) => {
    setEditingProduct(record);
    setBarcodeWarning(null);
    form.setFieldsValue({
      sku: record.sku,
      barcode: record.barcode,
      name: record.name,
      description: record.description,
      categoryId: record.category_id,
      supplierId: record.supplier_id,
      unit: record.unit,
      unitLength: record.unit_length,
      priceCost: record.price_cost,
      priceSell: record.price_sell,
      vatPercent: record.vat_percent,
      stockMin: record.stock_min,
      warrantyMonths: record.warranty_months,
      imageUrl: record.image_url,
      isActive: record.is_active !== false,
    });
    setModalVisible(true);
  }, [form]);

  const handleDelete = useCallback((id) => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: 'Bạn có chắc chắn muốn xóa sản phẩm này?',
      onOk: async () => {
        try {
          await productService.deleteProduct(id);
          message.success('Đã xóa sản phẩm');
          loadProducts();
        } catch (error) {
          message.error(error.message || 'Lỗi xóa sản phẩm');
        }
      }
    });
  }, [loadProducts]);

  const handleSubmit = useCallback(async (values) => {
    try {
      console.log('Submitting product values:', values);
      
      if (!editingProduct && (!values.sku || values.sku.trim() === '')) {
        if (!values.name || values.name.trim() === '') {
          message.error('Vui lòng nhập tên sản phẩm');
          return;
        }
        values.sku = generateSKU(values.name);
        form.setFieldsValue({ sku: values.sku });
        message.info(`Đã tự động tạo mã SKU: ${values.sku}`);
      }
      
      if (editingProduct) {
        const result = await productService.updateProduct(editingProduct.id, values);
        console.log('Update result:', result);
        message.success('Đã cập nhật sản phẩm');
      } else {
        const result = await productService.createProduct(values);
        console.log('Create result:', result);
        message.success('Đã thêm sản phẩm');
      }
      setModalVisible(false);
      loadProducts();
    } catch (error) {
      console.error('Product save error:', error);
      message.error(error.message || 'Lỗi lưu sản phẩm');
    }
  }, [editingProduct, loadProducts, form]);

  const handleViewPriceHistory = useCallback(async (product) => {
    try {
      setSelectedProductName(product.name);
      const history = await productService.getPriceHistory(product.id);
      setPriceHistory(history);
      setPriceHistoryVisible(true);
    } catch (error) {
      message.error('Không thể tải lịch sử giá');
    }
  }, []);

  const handleManageVariants = useCallback(async (product) => {
    setSelectedProductForVariants(product);
    setVariantsModalVisible(true);
    loadVariants(product.id);
  }, []);

  const loadVariants = useCallback(async (productId) => {
    try {
      const data = await variantService.getProductVariants(productId);
      setVariants(data);
    } catch (error) {
      message.error('Lỗi tải danh sách biến thể');
    }
  }, []);

  const handleAddVariant = useCallback(() => {
    setEditingVariant(null);
    variantForm.resetFields();
    variantForm.setFieldsValue({ isActive: true });
  }, [variantForm]);

  const handleEditVariant = useCallback((variant) => {
    setEditingVariant(variant);
    variantForm.setFieldsValue({
      variantName: variant.variant_name,
      sku: variant.sku,
      barcode: variant.barcode,
      priceCost: variant.price_cost,
      priceSell: variant.price_sell,
      stockQuantity: variant.stock_quantity,
      stockMin: variant.stock_min,
      isActive: variant.is_active
    });
  }, [variantForm]);

  const handleSaveVariant = useCallback(async (values) => {
    try {
      if (editingVariant) {
        await variantService.updateVariant(editingVariant.id, values);
        message.success('Đã cập nhật biến thể');
      } else {
        await variantService.createVariant(selectedProductForVariants.id, values);
        message.success('Đã thêm biến thể');
      }
      variantForm.resetFields();
      setEditingVariant(null);
      loadVariants(selectedProductForVariants.id);
      loadProducts();
    } catch (error) {
      message.error(error.message || 'Lỗi lưu biến thể');
    }
  }, [editingVariant, selectedProductForVariants, variantForm, loadVariants, loadProducts]);

  const handleDeleteVariant = useCallback((variantId) => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: 'Bạn có chắc chắn muốn xóa biến thể này?',
      onOk: async () => {
        try {
          await variantService.deleteVariant(variantId);
          message.success('Đã xóa biến thể');
          loadVariants(selectedProductForVariants.id);
          loadProducts();
        } catch (error) {
          message.error(error.message || 'Lỗi xóa biến thể');
        }
      }
    });
  }, [selectedProductForVariants, loadVariants, loadProducts]);

  const categoryMap = useMemo(() => {
    return new Map(categories.map(cat => [cat.name, cat.id]));
  }, [categories]);

  const handleExportTemplate = useCallback(() => {
    const template = [
      {
        'Mã SKU (*)': 'SP001',
        'Mã vạch': '1234567890',
        'Tên sản phẩm (*)': 'Ống cút góc size 21',
        'Mô tả': 'Sản phẩm chất lượng cao',
        'Danh mục': 'Phụ kiện',
        'Đơn vị (*)': 'cái',
        'Giá vốn (*)': 50000,
        'Giá bán (*)': 75000,
        'VAT %': 10,
        'Tồn kho tối thiểu': 10,
        'Bảo hành (tháng)': 12,
      },
      {
        'Mã SKU (*)': 'SP001',
        'Mã vạch': '',
        'Tên sản phẩm (*)': 'Ống cút góc size 21',
        'Mô tả': 'Cập nhật giá mới',
        'Danh mục': 'Phụ kiện',
        'Đơn vị (*)': 'cái',
        'Giá vốn (*)': 45000,
        'Giá bán (*)': 70000,
        'VAT %': 10,
        'Tồn kho tối thiểu': 15,
        'Bảo hành (tháng)': 12,
      }
    ];
    
    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, 'Mau_Import_SanPham.xlsx');
    message.info('File mẫu: Dòng 1 là sản phẩm mới, dòng 2 là ví dụ cập nhật sản phẩm đã có (cùng SKU)');
  }, []);

  const handleImportExcel = useCallback(async (file) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        if (jsonData.length === 0) {
          message.warning('File Excel trống!');
          return;
        }

        const errors = [];
        const products = jsonData.map((row, index) => {
          const rowNum = index + 2;
          const parsed = parseExcelRowToProduct(row, rowNum, categoryMap);
          errors.push(...parsed.errors);
          // Remove errors property before returning
          const { errors: _, ...productData } = parsed;
          return productData;
        });

        const mainProducts = products.filter(p => p && p.sku && !p.isVariant);
        const variants = products.filter(p => p && p.sku && p.isVariant);

        const skuMap = new Map();
        const duplicateSkus = [];
        mainProducts.forEach((product) => {
          if (product.sku) {
            if (skuMap.has(product.sku)) {
              const firstRow = skuMap.get(product.sku);
              if (!duplicateSkus.find(d => d.sku === product.sku)) {
                duplicateSkus.push({
                  sku: product.sku,
                  rows: [firstRow.rowNum, product.rowNum]
                });
              } else {
                const dup = duplicateSkus.find(d => d.sku === product.sku);
                if (!dup.rows.includes(product.rowNum)) {
                  dup.rows.push(product.rowNum);
                }
              }
            } else {
              skuMap.set(product.sku, product);
            }
          }
        });

        if (duplicateSkus.length > 0) {
          duplicateSkus.forEach(dup => {
            errors.push(
              `SKU "${dup.sku}" xuất hiện ở nhiều dòng (${dup.rows.join(', ')}). Chỉ dòng cuối cùng (${dup.rows[dup.rows.length - 1]}) sẽ được sử dụng.`
            );
          });
        }

        if (errors.length > 0) {
          message.warning({
            content: (
              <div>
                <div style={{ marginBottom: 8, fontWeight: 'bold' }}>Cảnh báo và lỗi ({errors.length}):</div>
                <ul style={{ margin: 0, paddingLeft: 20, maxHeight: 200, overflow: 'auto' }}>
                  {errors.slice(0, 10).map((err, idx) => (
                    <li key={idx} style={{ marginBottom: 4 }}>{err}</li>
                  ))}
                  {errors.length > 10 && <li>... và {errors.length - 10} cảnh báo/lỗi khác</li>}
                </ul>
              </div>
            ),
            duration: 10
          });
        }

        const uniqueProducts = [];
        const seenSkus = new Set();
        for (let i = mainProducts.length - 1; i >= 0; i--) {
          const product = mainProducts[i];
          if (product.sku && !seenSkus.has(product.sku)) {
            uniqueProducts.unshift(product);
            seenSkus.add(product.sku);
          }
        }

        let successCount = 0;
        let updateCount = 0;
        let createCount = 0;
        let variantSuccessCount = 0;
        let variantErrorCount = 0;
        let errorCount = 0;
        let skippedCount = duplicateSkus.length > 0 ? mainProducts.length - uniqueProducts.length : 0;
        const errorDetails = [];
        const variantErrorDetails = [];

        const productIdMap = new Map();

        for (const product of uniqueProducts) {
          try {
            let existingProduct = null;
            try {
              existingProduct = await productService.getProductBySku(product.sku);
            } catch (error) {
              if (error.response?.status !== 404) {
                throw error;
              }
            }
            
            let productId;
            let productHasVariants = false;
            if (existingProduct) {
              const updateData = { ...product };
              if (updateData.imageUrl === undefined) {
                delete updateData.imageUrl;
              }
              const updatedProduct = await productService.updateProduct(existingProduct.id, updateData);
              productId = existingProduct.id;
              productHasVariants = existingProduct.has_variants || updatedProduct?.data?.has_variants || updatedProduct?.has_variants || false;
              updateCount++;
              successCount++;
            } else {
              const newProduct = await productService.createProduct(product);
              productId = newProduct.data?.id || newProduct.id;
              productHasVariants = newProduct.data?.has_variants || newProduct?.has_variants || false;
              createCount++;
              successCount++;
            }
            
            if (productId && product.stockQuantity !== undefined && product.stockQuantity !== null && !productHasVariants) {
              try {
                const newQty = parseFloat(product.stockQuantity);
                await inventoryService.adjustInventory({
                  productId: productId,
                  warehouseId: 1,
                  newQuantity: newQty,
                  reason: 'Import từ Excel',
                  notes: `Import từ Excel - Dòng ${product.rowNum} - SKU: ${product.sku}`
                });
              } catch (invError) {
                console.error('Update inventory error:', invError);
                errorDetails.push(`Dòng ${product.rowNum} (SKU: ${product.sku}): Không thể cập nhật tồn kho - ${invError.response?.data?.message || invError.message || 'Lỗi không xác định'}`);
              }
            }
            
            if (productId) {
              productIdMap.set(product.name.toLowerCase(), productId);
              productIdMap.set(product.sku.toLowerCase(), productId);
            }
          } catch (error) {
            console.error('Import error for product:', product.sku, error);
            errorCount++;
            const errorMsg = error.response?.data?.message || error.message || 'Lỗi không xác định';
            errorDetails.push(`Dòng ${product.rowNum} (SKU: ${product.sku}): ${errorMsg}`);
          }
        }

        for (const variant of variants) {
          try {
            let productId = null;
            
            if (variant.name) {
              productId = productIdMap.get(variant.name.toLowerCase());
            }
            
            if (!productId) {
              const searchResult = await productService.getProducts({ 
                search: variant.name, 
                limit: 10, 
                active: 'all' 
              });
              const foundProduct = searchResult.products?.find(
                p => p.name.toLowerCase() === variant.name.toLowerCase()
              );
              if (foundProduct) {
                productId = foundProduct.id;
                productIdMap.set(variant.name.toLowerCase(), productId);
              }
            }

            if (!productId) {
              variantErrorCount++;
              variantErrorDetails.push(
                `Dòng ${variant.rowNum} (Variant: ${variant.variantName}): Không tìm thấy sản phẩm chính "${variant.name}"`
              );
              continue;
            }

            const existingVariants = await variantService.getProductVariants(productId);
            const existingVariant = existingVariants.find(v => v.sku === variant.sku);

            if (existingVariant) {
              await variantService.updateVariant(existingVariant.id, {
                variantName: variant.variantName,
                sku: variant.sku,
                barcode: variant.barcode,
                priceCost: variant.priceCost,
                priceSell: variant.priceSell,
                stockQuantity: variant.stockQuantity !== undefined ? variant.stockQuantity : existingVariant.stock_quantity,
                stockMin: variant.stockMin,
                isActive: variant.isActive
              });
              variantSuccessCount++;
            } else {
              await variantService.createVariant(productId, {
                variantName: variant.variantName,
                sku: variant.sku,
                barcode: variant.barcode,
                priceCost: variant.priceCost,
                priceSell: variant.priceSell,
                stockQuantity: variant.stockQuantity !== undefined ? variant.stockQuantity : 0,
                stockMin: variant.stockMin,
                isActive: variant.isActive
              });
              variantSuccessCount++;
            }
          } catch (error) {
            console.error('Import error for variant:', variant.sku, error);
            variantErrorCount++;
            const errorMsg = error.response?.data?.message || error.message || 'Lỗi không xác định';
            variantErrorDetails.push(`Dòng ${variant.rowNum} (Variant SKU: ${variant.sku}): ${errorMsg}`);
          }
        }

        let resultMessage = `Import: ${successCount} sản phẩm thành công (${createCount} mới, ${updateCount} cập nhật)`;
        if (variantSuccessCount > 0) {
          resultMessage += `, ${variantSuccessCount} biến thể thành công`;
        }
        if (skippedCount > 0) {
          resultMessage += `, ${skippedCount} dòng bị bỏ qua (SKU trùng)`;
        }
        if (errorCount > 0 || variantErrorCount > 0) {
          resultMessage += `, ${errorCount + variantErrorCount} lỗi`;
        }

        const allErrors = [...errorDetails, ...variantErrorDetails];
        const hasErrors = errorCount > 0 || variantErrorCount > 0;

        if (hasErrors) {
          message.warning({
            content: (
              <div>
                <div style={{ marginBottom: 8 }}>{resultMessage}</div>
                {skippedCount > 0 && (
                  <div style={{ marginBottom: 8, color: '#fa8c16', fontSize: 12 }}>
                    ⚠️ {skippedCount} dòng bị bỏ qua do SKU trùng (chỉ giữ lại dòng cuối cùng cho mỗi SKU)
                  </div>
                )}
                <div style={{ maxHeight: 200, overflow: 'auto' }}>
                  <strong>Chi tiết lỗi:</strong>
                  <ul style={{ margin: '4px 0 0 0', paddingLeft: 20 }}>
                    {allErrors.slice(0, 5).map((err, idx) => (
                      <li key={idx} style={{ marginBottom: 2, fontSize: 12 }}>{err}</li>
                    ))}
                    {allErrors.length > 5 && <li style={{ fontSize: 12 }}>... và {allErrors.length - 5} lỗi khác</li>}
                  </ul>
                </div>
              </div>
            ),
            duration: 10
          });
        } else if (skippedCount > 0) {
          message.warning({
            content: (
              <div>
                <div style={{ marginBottom: 8 }}>{resultMessage}</div>
                <div style={{ fontSize: 12, color: '#fa8c16' }}>
                  ⚠️ {skippedCount} dòng bị bỏ qua do SKU trùng trong file Excel. Chỉ dòng cuối cùng cho mỗi SKU được sử dụng.
                </div>
              </div>
            ),
            duration: 8
          });
        } else {
          message.success(resultMessage);
        }
        loadProducts();
        setImportModalVisible(false);
      } catch (error) {
        console.error('Excel parse error:', error);
        message.error('Lỗi đọc file Excel!');
      }
    };
    reader.readAsArrayBuffer(file);
    return false;
  }, [categoryMap, loadProducts]);

  const handleExportProducts = useCallback(async () => {
    try {
      setLoading(true);
      const exportData = [];

      for (const p of products) {
        exportData.push({
          'Mã SKU': p.sku,
          'Mã vạch': p.barcode,
          'Tên sản phẩm': p.name,
          'Tên biến thể': '',
          'Mô tả': p.description,
          'Danh mục': p.category_name || '',
          'Đơn vị': p.unit,
          'Giá vốn': p.price_cost,
          'Giá bán': p.price_sell,
          'VAT %': p.vat_percent,
          'Tồn kho': p.stock_quantity || 0,
          'Tồn tối thiểu': p.stock_min,
          'Bảo hành (tháng)': p.warranty_months,
          'Hình ảnh': p.image_url || '',
          'Trạng thái': p.is_active ? 'Hoạt động' : 'Ngừng'
        });

        if (p.has_variants) {
          try {
            const variants = await variantService.getProductVariants(p.id);
            for (const variant of variants) {
              exportData.push({
                'Mã SKU': variant.sku,
                'Mã vạch': variant.barcode || '',
                'Tên sản phẩm': p.name,
                'Tên biến thể': variant.variant_name,
                'Mô tả': p.description,
                'Danh mục': p.category_name || '',
                'Đơn vị': p.unit,
                'Giá vốn': variant.price_cost || 0,
                'Giá bán': variant.price_sell || 0,
                'VAT %': p.vat_percent,
                'Tồn kho': variant.stock_quantity || 0,
                'Tồn tối thiểu': variant.stock_min || 0,
                'Bảo hành (tháng)': p.warranty_months,
                'Hình ảnh': p.image_url || '',
                'Trạng thái': variant.is_active ? 'Hoạt động' : 'Ngừng'
              });
            }
          } catch (error) {
            console.error('Error loading variants for product:', p.id, error);
          }
        }
      }

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Sản phẩm');
      XLSX.writeFile(wb, `SanPham_${dayjs().format('DDMMYYYY')}.xlsx`);
      message.success('Đã xuất danh sách sản phẩm!');
    } catch (error) {
      console.error('Export error:', error);
      message.error('Lỗi xuất file Excel!');
    } finally {
      setLoading(false);
    }
  }, [products]);

  const handleBulkPriceChange = useCallback(async (values) => {
    try {
      const { priceType, adjustType, adjustValue } = values;
      
      let productsToUpdate = products.filter(p => p.category_id === parseInt(categoryFilter) || categoryFilter === 'all');

      let successCount = 0;
      for (const product of productsToUpdate) {
        try {
          const currentPrice = priceType === 'cost' ? product.price_cost : product.price_sell;
          const newPrice = calculateBulkPrice(currentPrice, adjustType, adjustValue);

          const updateData = priceType === 'cost' 
            ? { priceCost: Math.round(newPrice) }
            : { priceSell: Math.round(newPrice) };

          await productService.updateProduct(product.id, updateData);
          successCount++;
        } catch (error) {
          console.error('Update price error:', error);
        }
      }

      message.success(`Đã cập nhật giá cho ${successCount} sản phẩm!`);
      loadProducts();
      setBulkPriceModalVisible(false);
      bulkPriceForm.resetFields();
    } catch (error) {
      message.error('Lỗi cập nhật giá hàng loạt!');
    }
  }, [products, categoryFilter, loadProducts, bulkPriceForm]);

  const handleBarcodeScanned = useCallback(async (barcode) => {
    form.setFieldsValue({ barcode });
    setBarcodeWarning(null);
    
    try {
      const existing = await productService.getProducts({ search: barcode, limit: 1 });
      if (existing.products?.length > 0) {
        const product = existing.products[0];
        if (product.barcode === barcode && product.id !== editingProduct?.id) {
          setBarcodeWarning({
            name: product.name,
            sku: product.sku,
            id: product.id
          });
          return;
        }
      }
      message.success(`Đã quét mã vạch: ${barcode}`);
    } catch (error) {
      message.success(`Đã quét mã vạch: ${barcode}`);
    }
  }, [form, editingProduct]);
  
  const handleBarcodeChange = useCallback(async (e) => {
    const barcode = e.target.value;
    setBarcodeWarning(null);
    
    if (!barcode || barcode.length < 5) return;
    
    try {
      const existing = await productService.getProducts({ search: barcode, limit: 1 });
      if (existing.products?.length > 0) {
        const product = existing.products[0];
        if (product.barcode === barcode && product.id !== editingProduct?.id) {
          setBarcodeWarning({
            name: product.name,
            sku: product.sku,
            id: product.id
          });
        }
      }
    } catch (_) {}
  }, [editingProduct]);

  return {
    // State
    products,
    categories,
    suppliers,
    loading,
    modalVisible,
    editingProduct,
    searchText,
    searchType,
    categoryFilter,
    supplierFilter,
    form,
    barcodeWarning,
    priceHistoryVisible,
    priceHistory,
    selectedProductName,
    barcodeScannerVisible,
    variantsModalVisible,
    selectedProductForVariants,
    variants,
    variantForm,
    editingVariant,
    importModalVisible,
    bulkPriceModalVisible,
    bulkPriceForm,
    fileInputRef,
    
    // Setters
    setModalVisible,
    setEditingProduct,
    setSearchText,
    setSearchType,
    setCategoryFilter,
    setSupplierFilter,
    setBarcodeWarning,
    setPriceHistoryVisible,
    setPriceHistory,
    setSelectedProductName,
    setBarcodeScannerVisible,
    setVariantsModalVisible,
    setSelectedProductForVariants,
    setVariants,
    setEditingVariant,
    setImportModalVisible,
    setBulkPriceModalVisible,
    
    // Handlers
    loadProducts,
    handleSearch,
    handleAdd,
    handleEdit,
    handleDelete,
    handleSubmit,
    handleViewPriceHistory,
    handleManageVariants,
    loadVariants,
    handleAddVariant,
    handleEditVariant,
    handleSaveVariant,
    handleDeleteVariant,
    handleExportTemplate,
    handleImportExcel,
    handleExportProducts,
    handleBulkPriceChange,
    handleBarcodeScanned,
    handleBarcodeChange,
    generateSKU,
  };
};

