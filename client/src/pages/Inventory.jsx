import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, InputNumber, Input, Select, message, Tag, Image, Space } from 'antd';
import { PlusOutlined, EditOutlined } from '@ant-design/icons';
import { inventoryService, productService, categoryService } from '../services';
import { formatCurrency } from '../utils/format';
import { getImageUrl } from '../utils/api-config';

const Inventory = () => {
  const [inventory, setInventory] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalType, setModalType] = useState(null); // 'receipt' or 'adjust'
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all'); // all, low, out

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [invData, prodData, catData] = await Promise.all([
        inventoryService.getInventory(),
        productService.getProducts({ limit: 1000, active: 'all' }),
        categoryService.getCategories()
      ]);
      setInventory(invData);
      setProducts(prodData.products || []);
      setCategories(catData);
    } catch (error) {
      message.error('Lỗi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  // Filter inventory
  const filteredInventory = inventory.filter(item => {
    // Search filter
    if (searchText) {
      const searchLower = searchText.toLowerCase();
      const matchSearch = 
        item.name?.toLowerCase().includes(searchLower) ||
        item.sku?.toLowerCase().includes(searchLower);
      if (!matchSearch) return false;
    }

    // Category filter
    if (categoryFilter !== 'all') {
      if (categoryFilter === 'none' && item.category_id) return false;
      if (categoryFilter !== 'none' && item.category_id !== parseInt(categoryFilter)) return false;
    }

    // Stock filter
    if (stockFilter === 'low' && item.quantity > item.stock_min) return false;
    if (stockFilter === 'out' && item.quantity > 0) return false;

    return true;
  });

  const handleReceipt = () => {
    setModalType('receipt');
    form.resetFields();
    setModalVisible(true);
  };

  const handleAdjust = (record) => {
    setModalType('adjust');
    form.setFieldsValue({
      productId: record.product_id,
      newQuantity: record.quantity,
    });
    setModalVisible(true);
  };

  const handleSubmit = async (values) => {
    try {
      if (modalType === 'receipt') {
        await inventoryService.receiptInventory(values);
        message.success('Nhập kho thành công');
      } else {
        await inventoryService.adjustInventory(values);
        message.success('Điều chỉnh tồn kho thành công');
      }
      setModalVisible(false);
      loadData();
    } catch (error) {
      message.error(error.message || 'Có lỗi xảy ra');
    }
  };

  const columns = [
    {
      title: 'Ảnh',
      dataIndex: 'image_url',
      key: 'image',
      width: 80,
      render: (url) => url ? (
        <Image src={getImageUrl(url)} width={60} height={60} style={{ objectFit: 'cover' }} />
      ) : (
        <div style={{ width: 60, height: 60, backgroundColor: '#f0f0f0', borderRadius: 4 }} />
      )
    },
    {
      title: 'Mã SKU',
      dataIndex: 'sku',
      key: 'sku',
      width: 110,
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Đơn vị',
      dataIndex: 'unit',
      key: 'unit',
      width: 70,
    },
    {
      title: 'Tồn kho',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 100,
      render: (val, record) => (
        <span style={{ 
          color: val <= record.stock_min ? 'red' : 'inherit',
          fontWeight: val <= record.stock_min ? 'bold' : 'normal'
        }}>
          {val} {record.unit}
          {val <= record.stock_min && <Tag color="red" style={{ marginLeft: 8 }}>Thấp</Tag>}
        </span>
      )
    },
    {
      title: 'Tối thiểu',
      dataIndex: 'stock_min',
      key: 'min',
      width: 90,
    },
    {
      title: 'Giá trị tồn',
      key: 'value',
      width: 120,
      render: (_, record) => {
        const value = record.quantity * record.price_cost;
        return formatCurrency(value);
      },
      align: 'right'
    },
    {
      title: 'Kho',
      dataIndex: 'warehouse_name',
      key: 'warehouse',
      width: 100,
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <Button 
          type="link" 
          icon={<EditOutlined />}
          onClick={() => handleAdjust(record)}
          size="small"
        >
          Điều chỉnh
        </Button>
      )
    }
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
          <h2 style={{ marginTop: 0 }}>Quản lý tồn kho</h2>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 12 }}>
          <div style={{ flex: 1, minWidth: 250 }}>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Tìm kiếm</label>
            <Input
              placeholder="Nhập tên hoặc mã SKU..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              size="large"
              allowClear
            />
          </div>

          <div style={{ minWidth: 200 }}>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Danh mục</label>
            <Select
              value={categoryFilter}
              onChange={setCategoryFilter}
              size="large"
              style={{ width: '100%' }}
            >
              <Select.Option value="all">Tất cả danh mục</Select.Option>
              <Select.Option value="none">
                <span style={{ color: '#999' }}>Chưa phân loại</span>
              </Select.Option>
              {categories.map(cat => (
                <Select.Option key={cat.id} value={cat.id}>
                  {cat.name}
                </Select.Option>
              ))}
            </Select>
          </div>

          <div style={{ minWidth: 180 }}>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Trạng thái tồn</label>
            <Select
              value={stockFilter}
              onChange={setStockFilter}
              size="large"
              style={{ width: '100%' }}
            >
              <Select.Option value="all">Tất cả</Select.Option>
              <Select.Option value="low">
                <Tag color="orange">Tồn thấp</Tag>
              </Select.Option>
              <Select.Option value="out">
                <Tag color="red">Hết hàng</Tag>
              </Select.Option>
            </Select>
          </div>
        </div>

        <Space style={{ fontSize: 13, color: '#666', fontWeight: 500 }}>
          <span>Tổng: <strong style={{ color: '#1890ff', fontSize: 14 }}>{filteredInventory.length}</strong> sản phẩm</span>
          <span>•</span>
          <span>Giá trị tồn: <strong style={{ color: '#52c41a', fontSize: 14 }}>
            {formatCurrency(filteredInventory.reduce((sum, item) => sum + (item.quantity * item.price_cost), 0))}
          </strong></span>
          <span>•</span>
          <span style={{ color: '#ff4d4f' }}>
            Tồn thấp: <strong>{filteredInventory.filter(i => i.quantity <= i.stock_min).length}</strong>
          </span>
        </Space>
      </div>

      <div style={{ flex: 1 }}>
        <Table
          columns={columns}
          dataSource={filteredInventory}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 50 }}
          sticky={{ offsetHeader: 0 }}
        />
      </div>

      <Modal
        title={modalType === 'receipt' ? 'Nhập kho' : 'Điều chỉnh tồn kho'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        centered
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item 
            name="productId" 
            label="Sản phẩm" 
            rules={[{ required: true, message: 'Vui lòng chọn sản phẩm' }]}
          >
            <Select
              showSearch
              placeholder="Chọn sản phẩm"
              optionFilterProp="children"
              disabled={modalType === 'adjust'}
            >
              {products.map(p => (
                <Select.Option key={p.id} value={p.id}>
                  {p.sku} - {p.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          {modalType === 'receipt' ? (
            <>
              <Form.Item 
                name="quantity" 
                label="Số lượng nhập" 
                rules={[{ required: true, message: 'Vui lòng nhập số lượng' }]}
              >
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>

              <Form.Item name="lotNumber" label="Số lô">
                <Input />
              </Form.Item>

              <Form.Item name="notes" label="Ghi chú">
                <Input.TextArea rows={3} />
              </Form.Item>
            </>
          ) : (
            <>
              <Form.Item 
                name="newQuantity" 
                label="Số lượng mới" 
                rules={[{ required: true, message: 'Vui lòng nhập số lượng' }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>

              <Form.Item 
                name="reason" 
                label="Lý do điều chỉnh" 
                rules={[{ required: true, message: 'Vui lòng nhập lý do' }]}
              >
                <Input.TextArea rows={3} placeholder="Kiểm kê phát hiện sai lệch, hư hỏng..." />
              </Form.Item>

              <Form.Item name="notes" label="Ghi chú thêm">
                <Input.TextArea rows={2} />
              </Form.Item>
            </>
          )}
        </Form>
      </Modal>
    </div>
  );
};

export default Inventory;
