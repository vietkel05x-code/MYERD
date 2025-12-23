import React, { useState, useEffect } from 'react';
import {
  Table, Button, Input, Space, Modal, Form, message, Tag, Drawer, Divider, Checkbox, Card
} from 'antd';
import { categoryService, productService } from '../services';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [form] = Form.useForm();
  const [searchText, setSearchText] = useState('');

  // Drawer states
  const [assignDrawerVisible, setAssignDrawerVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignSearchText, setAssignSearchText] = useState('');

  // Detail drawer states
  const [detailDrawerVisible, setDetailDrawerVisible] = useState(false);
  const [categoryProducts, setCategoryProducts] = useState([]);

  // Helper function to normalize Vietnamese text for search
  const normalizeVietnamese = (str) => {
    if (!str) return '';
    return str
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd');
  };

  useEffect(() => {
    loadCategories();
    loadProducts();
  }, []);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await categoryService.getCategories();
      setCategories(data);
    } catch (error) {
      message.error('Lỗi tải danh sách danh mục');
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    try {
      const data = await productService.getProducts({ limit: 1000, active: 'all' });
      setProducts(data.products || []);
    } catch (error) {
      console.error('Error loading products:', error);
    }
  };

  const handleAdd = () => {
    setEditingCategory(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingCategory(record);
    form.setFieldsValue({
      name: record.name,
      description: record.description,
    });
    setModalVisible(true);
  };

  const handleSubmit = async (values) => {
    try {
      setLoading(true);
      if (editingCategory) {
        await categoryService.updateCategory(editingCategory.id, values);
        message.success('Cập nhật danh mục thành công');
      } else {
        await categoryService.createCategory(values);
        message.success('Tạo danh mục thành công');
      }
      await loadCategories();
      setModalVisible(false);
      form.resetFields();
    } catch (error) {
      message.error(error.message || 'Lỗi xử lý danh mục');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (record) => {
    Modal.confirm({
      title: 'Xóa danh mục',
      content: `Bạn chắc chắn muốn xóa danh mục "${record.name}"?`,
      okText: 'Xóa',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          setLoading(true);
          await categoryService.deleteCategory(record.id);
          message.success('Xóa danh mục thành công');
          await loadCategories();
        } catch (error) {
          message.error(error.message || 'Lỗi xóa danh mục');
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const handleOpenAssignDrawer = (category) => {
    setSelectedCategory(category);
    setSelectedProductIds([]);
    setAssignSearchText('');
    setAssignDrawerVisible(true);
  };

  const handleOpenDetailDrawer = (category) => {
    setSelectedCategory(category);
    const catProducts = products.filter(p => p.category_id === category.id);
    setCategoryProducts(catProducts);
    setDetailDrawerVisible(true);
  };

  const handleRemoveProductFromCategory = async (productId) => {
    Modal.confirm({
      title: 'Xóa sản phẩm khỏi danh mục',
      content: 'Bạn chắc chắn muốn xóa sản phẩm này khỏi danh mục?',
      okText: 'Xóa',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          setLoading(true);
          // Get current product data first
          const currentProducts = await productService.getProducts({ limit: 1000, active: 'all' });
          const currentProduct = (currentProducts.products || []).find(p => p.id === productId);
          
          if (currentProduct) {
            // Update with only the fields backend expects
            await productService.updateProduct(productId, {
              sku: currentProduct.sku,
              barcode: currentProduct.barcode,
              name: currentProduct.name,
              description: currentProduct.description,
              categoryId: null, // Remove from category
              unit: currentProduct.unit,
              unitLength: currentProduct.unit_length,
              priceCost: currentProduct.price_cost,
              priceSell: currentProduct.price_sell,
              vatPercent: currentProduct.vat_percent,
              stockMin: currentProduct.stock_min,
              warrantyMonths: currentProduct.warranty_months,
              imageUrl: currentProduct.image_url,
              supplierId: currentProduct.supplier_id,
              isActive: currentProduct.is_active
            });
          }
          
          message.success('Đã xóa sản phẩm khỏi danh mục');
          
          // Reload categories and products
          const updatedCategories = await categoryService.getCategories();
          setCategories(updatedCategories);
          
          const updatedProducts = await productService.getProducts({ limit: 1000, active: 'all' });
          setProducts(updatedProducts.products || []);
          
          // Update the detail drawer products list
          const updatedCategoryProducts = (updatedProducts.products || []).filter(p => p.category_id === selectedCategory.id);
          setCategoryProducts(updatedCategoryProducts);
        } catch (error) {
          message.error(error.message || 'Lỗi xóa sản phẩm');
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const handleAssignProducts = async () => {
    if (!selectedCategory || selectedProductIds.length === 0) {
      message.warning('Vui lòng chọn sản phẩm để gán');
      return;
    }

    try {
      setAssignLoading(true);
      await categoryService.assignProductsToCategory({
        categoryId: selectedCategory.id,
        productIds: selectedProductIds,
      });
      message.success(`Đã gán ${selectedProductIds.length} sản phẩm vào danh mục`);
      await loadCategories();
      await loadProducts();
      setAssignDrawerVisible(false);
      setSelectedProductIds([]);
      setSelectedCategory(null);
    } catch (error) {
      message.error(error.message || 'Lỗi gán sản phẩm');
    } finally {
      setAssignLoading(false);
    }
  };

  // Only show products that don't have a category yet
  const availableProducts = products.filter(p => !p.category_id);
  
  const filteredProducts = assignSearchText
    ? availableProducts.filter(p => {
        const searchNormalized = normalizeVietnamese(assignSearchText.trim());
        const name = normalizeVietnamese(p.name || '');
        const sku = normalizeVietnamese(p.sku || '');
        const barcode = normalizeVietnamese(p.barcode || '');
        return name.includes(searchNormalized) || sku.includes(searchNormalized) || barcode.includes(searchNormalized);
      })
    : availableProducts;

  const columns = [
    {
      title: 'Tên danh mục',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      render: (text, record) => (
        <div>
          <div style={{ fontWeight: 600 }}>{text}</div>
          {record.description && (
            <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>{record.description}</div>
          )}
        </div>
      ),
    },
    {
      title: 'Số sản phẩm',
      dataIndex: 'product_count',
      key: 'product_count',
      width: 120,
      render: (count) => (
        <Tag color={count > 0 ? 'blue' : 'default'}>{count || 0}</Tag>
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 140,
      render: (_, record) => (
        <Space size="small">
          <Button
            size="small"
            onClick={() => handleOpenDetailDrawer(record)}
          >
            Xem chi tiết
          </Button>
          <Button
            type="primary"
            size="small"
            onClick={() => handleOpenAssignDrawer(record)}
          >
            Gán sản phẩm
          </Button>
          <Button
            size="small"
            onClick={() => handleEdit(record)}
          >
            Sửa
          </Button>
          <Button
            size="small"
            danger
            onClick={() => handleDelete(record)}
          >
            Xóa
          </Button>
        </Space>
      ),
    },
  ];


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
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
          <h2 style={{ marginTop: 0 }}>Quản lý danh mục</h2>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 12 }}>
          <div style={{ flex: 1, minWidth: 250 }}>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Tìm kiếm</label>
            <Input
              placeholder="Nhập tên danh mục..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              size="large"
              allowClear
            />
          </div>
          <Button type="primary" onClick={handleAdd} size="large">
            Thêm danh mục
          </Button>
        </div>
        <div style={{ fontSize: 13, color: '#666', fontWeight: 500 }}>
          Tổng số danh mục: <strong style={{ color: '#1890ff', fontSize: 14 }}>{categories.length}</strong>
        </div>
      </div>

      <div style={{ flex: 1 }}>
        <Table
          columns={columns}
          dataSource={categories.filter(c =>
            !searchText || c.name.toLowerCase().includes(searchText.toLowerCase())
          )}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 50 }}
          locale={{ emptyText: 'Danh sách danh mục trống' }}
          sticky={{ offsetHeader: 0 }}
        />
      </div>

      {/* Create/Edit Modal */}
      <Modal
        title={editingCategory ? 'Cập nhật danh mục' : 'Thêm danh mục mới'}
        open={modalVisible}
        onOk={() => form.submit()}
        onCancel={() => {
          setModalVisible(false);
          form.resetFields();
        }}
        confirmLoading={loading}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            name="name"
            label="Tên danh mục"
            rules={[
              { required: true, message: 'Vui lòng nhập tên danh mục' },
              { min: 2, message: 'Tên danh mục ít nhất 2 ký tự' },
            ]}
          >
            <Input placeholder="Nhập tên danh mục" />
          </Form.Item>

          <Form.Item
            name="description"
            label="Mô tả"
          >
            <Input.TextArea
              rows={3}
              placeholder="Mô tả danh mục (không bắt buộc)"
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Assign Products Drawer */}
      <Drawer
        title={`Gán sản phẩm vào danh mục: ${selectedCategory?.name}`}
        placement="right"
        onClose={() => {
          setAssignDrawerVisible(false);
          setSelectedProductIds([]);
          setAssignSearchText('');
          setSelectedCategory(null);
        }}
        open={assignDrawerVisible}
        width={700}
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={() => {
              setAssignDrawerVisible(false);
              setSelectedProductIds([]);
              setAssignSearchText('');
              setSelectedCategory(null);
            }}>
              Hủy
            </Button>
            <Button
              type="primary"
              onClick={handleAssignProducts}
              loading={assignLoading}
              disabled={selectedProductIds.length === 0}
            >
              Gán {selectedProductIds.length} sản phẩm
            </Button>
          </div>
        }
      >
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Tìm kiếm sản phẩm</label>
          <Input
            placeholder="Tìm theo tên, SKU hoặc Barcode..."
            value={assignSearchText}
            onChange={(e) => setAssignSearchText(e.target.value)}
            size="large"
            allowClear
          />
        </div>

        <Divider>
          Sản phẩm chưa có danh mục ({filteredProducts.length})
        </Divider>

        <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
          {filteredProducts.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#999', padding: '20px 0' }}>
              {assignSearchText ? 'Không tìm thấy sản phẩm' : 'Tất cả sản phẩm đã được gán danh mục'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredProducts.map(product => (
                <Card
                  key={product.id}
                  size="small"
                  onClick={() => {
                    setSelectedProductIds(prev =>
                      prev.includes(product.id)
                        ? prev.filter(id => id !== product.id)
                        : [...prev, product.id]
                    );
                  }}
                  style={{
                    backgroundColor: selectedProductIds.includes(product.id) ? '#e6f7ff' : '#fff',
                    border: selectedProductIds.includes(product.id) ? '2px solid #1890ff' : '1px solid #d9d9d9',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Checkbox
                      checked={selectedProductIds.includes(product.id)}
                      onChange={() => {
                        setSelectedProductIds(prev =>
                          prev.includes(product.id)
                            ? prev.filter(id => id !== product.id)
                            : [...prev, product.id]
                        );
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600 }}>{product.name}</div>
                      <div style={{ fontSize: 12, color: '#999' }}>
                        SKU: {product.sku}
                        {product.barcode && ` | Barcode: ${product.barcode}`}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </Drawer>

      {/* Detail Drawer */}
      <Drawer
        title={`Chi tiết danh mục: ${selectedCategory?.name}`}
        placement="right"
        onClose={() => {
          setDetailDrawerVisible(false);
          setSelectedCategory(null);
          setCategoryProducts([]);
        }}
        open={detailDrawerVisible}
        width={700}
      >
        {selectedCategory && (
          <>
            <div style={{ marginBottom: 24 }}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontWeight: 600 }}>Tên danh mục:</label>
                <div style={{ marginTop: 4, fontSize: 16 }}>{selectedCategory.name}</div>
              </div>
              {selectedCategory.description && (
                <div>
                  <label style={{ fontWeight: 600 }}>Mô tả:</label>
                  <div style={{ marginTop: 4, color: '#666' }}>{selectedCategory.description}</div>
                </div>
              )}
            </div>

            <Divider>
              Sản phẩm trong danh mục ({categoryProducts.length})
            </Divider>

            {categoryProducts.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#999', padding: '40px 0' }}>
                Danh mục này không có sản phẩm
              </div>
            ) : (
              <Table
                columns={[
                  {
                    title: 'Tên sản phẩm',
                    dataIndex: 'name',
                    key: 'name',
                    render: (text) => <strong>{text}</strong>,
                  },
                  {
                    title: 'SKU',
                    dataIndex: 'sku',
                    key: 'sku',
                    width: 100,
                  },
                  {
                    title: 'Barcode',
                    dataIndex: 'barcode',
                    key: 'barcode',
                    width: 120,
                    render: (text) => text || <span style={{ color: '#999' }}>-</span>,
                  },
                  {
                    title: 'Hành động',
                    key: 'action',
                    width: 100,
                    render: (_, record) => (
                      <Button
                        size="small"
                        danger
                        onClick={() => handleRemoveProductFromCategory(record.id)}
                      >
                        Xóa
                      </Button>
                    ),
                  },
                ]}
                dataSource={categoryProducts}
                rowKey="id"
                pagination={{ pageSize: 20 }}
                size="small"
              />
            )}
          </>
        )}
      </Drawer>
    </div>
  );
};

export default Categories;

