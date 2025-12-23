import React, { useState, useCallback } from 'react';
import { AutoComplete, Empty } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { formatCurrency } from '../../utils/format';
import { getImageUrl } from '../../utils/api-config';
import { LABELS } from '../../pages/POS/pos.constants';

const ProductSearch = ({
  searchCode,
  setSearchCode,
  searchOptions,
  updateSearchOptions,
  allProducts,
  loading,
  onProductSelect,
  onBarcodeSearch,
  variantService,
  productService,
  setSelectedProductForVariant,
  setProductVariants,
  setVariantModalVisible,
  setBulkItemProduct,
  setBulkItemModalVisible,
  addToCart,
  loadAllProducts,
}) => {
  const handleSearch = useCallback((value) => {
    setSearchCode(value);
    // Debounce search - only update options after user stops typing
    if (value.trim()) {
      clearTimeout(window.searchTimeout);
      window.searchTimeout = setTimeout(() => {
        updateSearchOptions(value);
      }, 300);
    } else {
      updateSearchOptions('');
    }
  }, [setSearchCode, updateSearchOptions]);

  const handleKeyDown = async (e) => {
    // Handle Enter key for SKU/Barcode search
    if (e.key === 'Enter' && searchCode.trim()) {
      e.preventDefault();
      try {
        const code = searchCode.trim();
        const foundProduct = allProducts.find(
          p => p.barcode === code || p.sku === code
        );
        
        if (foundProduct) {
          // Check if product has variants
          if (foundProduct.has_variants) {
            setSelectedProductForVariant(foundProduct);
            const variants = await variantService.getProductVariants(foundProduct.id);
            setProductVariants(variants.filter(v => v.is_active));
            setVariantModalVisible(true);
            setSearchCode('');
            updateSearchOptions('');
            return;
          }
          
          if (foundProduct.unit_length && foundProduct.unit_length > 0) {
            setBulkItemProduct(foundProduct);
            setBulkItemModalVisible(true);
          } else {
            addToCart(foundProduct);
          }
          setSearchCode('');
          updateSearchOptions('');
        } else {
          // Try to fetch from API
          try {
            const product = await productService.getProductByBarcode(code);
            if (product.has_variants) {
              setSelectedProductForVariant(product);
              const variants = await variantService.getProductVariants(product.id);
              setProductVariants(variants.filter(v => v.is_active));
              setVariantModalVisible(true);
              setSearchCode('');
              updateSearchOptions('');
            } else if (product.unit_length && product.unit_length > 0) {
              setBulkItemProduct(product);
              setBulkItemModalVisible(true);
            } else {
              addToCart(product);
            }
            loadAllProducts();
            setSearchCode('');
            updateSearchOptions('');
          } catch (error) {
            onBarcodeSearch(error);
          }
        }
      } catch (error) {
        onBarcodeSearch(error);
      }
    }
  };

  return (
    <AutoComplete
      value={searchCode}
      options={searchOptions}
      onSelect={onProductSelect}
      onSearch={handleSearch}
      onChange={(value) => {
        setSearchCode(value);
        if (value.trim()) {
          clearTimeout(window.searchTimeout);
          window.searchTimeout = setTimeout(() => {
            updateSearchOptions(value);
          }, 300);
        } else {
          updateSearchOptions('');
        }
      }}
      onKeyDown={handleKeyDown}
      style={{ width: '100%' }}
      placeholder={LABELS.SEARCH_PLACEHOLDER}
      allowClear
      size="large"
      loading={loading}
      notFoundContent={searchCode ? <Empty description={LABELS.NO_PRODUCTS_FOUND} /> : null}
      filterOption={false}
      suffixIcon={<SearchOutlined />}
    />
  );
};

export default ProductSearch;

