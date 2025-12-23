import React from 'react';
import { Input, Select } from 'antd';
import { LABELS, FILTER_ALL, FILTER_NONE } from '../../pages/Products/products.constants';

const ProductSearch = ({
  searchText,
  onSearchTextChange,
  onSearch,
  categoryFilter,
  onCategoryFilterChange,
  supplierFilter,
  onSupplierFilterChange,
  categories,
  suppliers,
  productsCount,
  hasSearchText,
}) => {
  return (
    <>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', marginBottom: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 250 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>{LABELS.SEARCH_LABEL}</label>
          <Input
            placeholder={LABELS.SEARCH_PLACEHOLDER}
            value={searchText}
            onChange={(e) => onSearchTextChange(e.target.value)}
            onPressEnter={onSearch}
            size="large"
            allowClear
          />
        </div>
        <div style={{ minWidth: 200 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>{LABELS.CATEGORY_LABEL}</label>
          <Select
            value={categoryFilter}
            onChange={onCategoryFilterChange}
            size="large"
            style={{ width: '100%' }}
            placeholder="Chọn danh mục"
          >
            <Select.Option value={FILTER_ALL}>{LABELS.ALL_CATEGORIES}</Select.Option>
            <Select.Option value={FILTER_NONE}>
              <span style={{ color: '#999' }}>{LABELS.UNCATEGORIZED}</span>
            </Select.Option>
            {categories.map(cat => (
              <Select.Option key={cat.id} value={cat.id}>
                {cat.name} ({cat.product_count || 0})
              </Select.Option>
            ))}
          </Select>
        </div>
        <div style={{ minWidth: 200 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>{LABELS.SUPPLIER_LABEL}</label>
          <Select
            value={supplierFilter}
            onChange={onSupplierFilterChange}
            size="large"
            style={{ width: '100%' }}
            placeholder="Chọn NCC"
          >
            <Select.Option value={FILTER_ALL}>{LABELS.ALL_SUPPLIERS}</Select.Option>
            <Select.Option value={FILTER_NONE}>
              <span style={{ color: '#999' }}>{LABELS.NO_SUPPLIER}</span>
            </Select.Option>
            {suppliers.map(sup => (
              <Select.Option key={sup.id} value={sup.id}>
                {sup.name}
              </Select.Option>
            ))}
          </Select>
        </div>
      </div>
      <div style={{ fontSize: 13, color: '#666', fontWeight: 500 }}>
        {LABELS.TOTAL_PRODUCTS}: <strong style={{ color: '#1890ff', fontSize: 14 }}>{productsCount}</strong>
        {hasSearchText && <span> ({LABELS.FOUND})</span>}
      </div>
    </>
  );
};

export default ProductSearch;

