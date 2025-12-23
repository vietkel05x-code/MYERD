import React from 'react';
import { Button, Space } from 'antd';
import { PlusOutlined, UploadOutlined, DownloadOutlined, DollarOutlined } from '@ant-design/icons';
import { useProducts } from './products.hooks';
import { LABELS } from './products.constants';
import ProductTable from '../../components/products/ProductTable';
import ProductSearch from '../../components/products/ProductSearch';
import ProductFormModal from '../../components/products/ProductFormModal';
import PriceHistoryModal from '../../components/products/PriceHistoryModal';
import VariantsModal from '../../components/products/VariantsModal';
import ImportModal from '../../components/products/ImportModal';
import BulkPriceModal from '../../components/products/BulkPriceModal';

const Products = () => {
  const {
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
  } = useProducts();

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ 
        position: 'sticky', 
        top: 0, 
        zIndex: 10, 
        background: '#fff', 
        paddingTop: 16,
        paddingBottom: 12,
        borderBottom: '1px solid #f0f0f0',
        marginBottom: 0
      }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>{LABELS.PAGE_TITLE}</h2>
          <Space>
            <Button icon={<UploadOutlined />} onClick={() => setImportModalVisible(true)}>
              {LABELS.IMPORT_EXCEL}
            </Button>
            <Button icon={<DownloadOutlined />} onClick={handleExportProducts}>
              {LABELS.EXPORT_EXCEL}
            </Button>
            <Button icon={<DollarOutlined />} onClick={() => setBulkPriceModalVisible(true)} type="dashed">
              {LABELS.BULK_PRICE_ADJUST}
            </Button>
            <Button type="primary" onClick={handleAdd} icon={<PlusOutlined />}>
              {LABELS.ADD_PRODUCT}
            </Button>
          </Space>
        </div>

        <ProductSearch
          searchText={searchText}
          onSearchTextChange={setSearchText}
          onSearch={handleSearch}
          categoryFilter={categoryFilter}
          onCategoryFilterChange={setCategoryFilter}
          supplierFilter={supplierFilter}
          onSupplierFilterChange={setSupplierFilter}
          categories={categories}
          suppliers={suppliers}
          productsCount={products.length}
          hasSearchText={!!searchText}
        />
      </div>

      <div style={{ flex: 1 }}>
        <ProductTable
          products={products}
          loading={loading}
          searchText={searchText}
          onManageVariants={handleManageVariants}
          onViewPriceHistory={handleViewPriceHistory}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </div>

      <ProductFormModal
        visible={modalVisible}
        editingProduct={editingProduct}
        form={form}
        categories={categories}
        barcodeWarning={barcodeWarning}
        onCancel={() => {
          setModalVisible(false);
          setEditingProduct(null);
          form.resetFields();
          setBarcodeWarning(null);
        }}
        onSubmit={handleSubmit}
        onBarcodeChange={handleBarcodeChange}
        onBarcodeScanned={handleBarcodeScanned}
        barcodeScannerVisible={barcodeScannerVisible}
        onBarcodeScannerClose={() => setBarcodeScannerVisible(false)}
        onBarcodeScannerOpen={() => setBarcodeScannerVisible(true)}
        onBarcodeWarningClose={() => setBarcodeWarning(null)}
        generateSKU={generateSKU}
      />

      <PriceHistoryModal
        visible={priceHistoryVisible}
        productName={selectedProductName}
        priceHistory={priceHistory}
        onClose={() => setPriceHistoryVisible(false)}
      />

      <VariantsModal
        visible={variantsModalVisible}
        product={selectedProductForVariants}
        variants={variants}
        variantForm={variantForm}
        editingVariant={editingVariant}
        onClose={() => {
          setVariantsModalVisible(false);
          setEditingVariant(null);
          variantForm.resetFields();
        }}
        onSaveVariant={handleSaveVariant}
        onEditVariant={handleEditVariant}
        onDeleteVariant={handleDeleteVariant}
        onCancelEdit={() => {
          setEditingVariant(null);
          variantForm.resetFields();
          variantForm.setFieldsValue({ isActive: true });
        }}
      />

      <ImportModal
        visible={importModalVisible}
        onClose={() => setImportModalVisible(false)}
        onImport={handleImportExcel}
        onDownloadTemplate={handleExportTemplate}
      />

      <BulkPriceModal
        visible={bulkPriceModalVisible}
        form={bulkPriceForm}
        productsCount={products.length}
        categoryFilter={categoryFilter}
        onClose={() => {
          setBulkPriceModalVisible(false);
          bulkPriceForm.resetFields();
        }}
        onSubmit={handleBulkPriceChange}
      />
    </div>
  );
};

export default Products;

