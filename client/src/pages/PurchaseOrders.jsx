import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Select, InputNumber, Space, Tag, message, DatePicker, Divider } from 'antd';
import { PlusOutlined, EyeOutlined, DeleteOutlined, DollarOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { formatCurrency } from '../utils/format';
import { productService, stockInService } from '../services';

const { Option } = Select;
const { TextArea } = Input;
const { RangePicker } = DatePicker;

const PurchaseOrders = () => {
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [form] = Form.useForm();
  const [items, setItems] = useState([]);
  
  // Filter states
  const [dateRange, setDateRange] = useState([dayjs().subtract(30, 'days'), dayjs()]);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('all');
  
  // Payment states
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [paymentForm] = Form.useForm();
  const [payingOrder, setPayingOrder] = useState(null);

  useEffect(() => {
    loadOrders();
    loadSuppliers();
    loadProducts();
  }, []);

  const loadOrders = async (filters = {}) => {
    setLoading(true);
    try {
      const params = {
        startDate: filters.startDate || dateRange[0].format('YYYY-MM-DD'),
        endDate: filters.endDate || dateRange[1].format('YYYY-MM-DD'),
        ...(filters.supplierId && { supplierId: filters.supplierId }),
        ...(filters.status && filters.status !== 'all' && { status: filters.status }),
      };
      const data = await stockInService.getStockIns(params);
      setOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error loading orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const loadSuppliers = async () => {
    try {
      const data = await stockInService.getSuppliers();
      setSuppliers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error loading suppliers:', error);
      setSuppliers([]);
    }
  };

  const loadProducts = async () => {
    try {
      const data = await productService.getProducts({ isActive: true });
      setProducts(data.products || []);
    } catch (error) {
      console.error('Error loading products:', error);
      setProducts([]);
    }
  };

  const handleAddItem = () => {
    const newItem = {
      key: Date.now(),
      productId: null,
      productName: '',
      quantity: 1,
      price: 0,
    };
    setItems([...items, newItem]);
  };

  const handleRemoveItem = (key) => {
    setItems(items.filter(item => item.key !== key));
  };

  const handleItemChange = (key, field, value) => {
    setItems(items.map(item => {
      if (item.key === key) {
        if (field === 'productId') {
          const product = products.find(p => p.id === value);
          return {
            ...item,
            productId: value,
            productName: product?.name,
            price: product?.price_cost || 0,
          };
        }
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      
      if (items.length === 0) {
        message.error('Vui lòng thêm ít nhất 1 sản phẩm');
        return;
      }

      const orderData = {
        supplierId: values.supplierId,
        items: items.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
          discountPercent: 0,
          vatPercent: 0,
        })),
        notes: values.notes,
        shippingCost: 0,
        discountAmount: 0
      };

      console.log('Sending order data:', orderData);
      await stockInService.createStockIn(orderData);
      message.success('Đã tạo phiếu nhập hàng thành công!');
      
      setModalVisible(false);
      form.resetFields();
      setItems([]);
      loadOrders();
    } catch (error) {
      console.error('Error creating order:', error);
      message.error(error?.message || 'Lỗi tạo phiếu nhập hàng');
    }
  };

  const calculateTotal = () => {
    return items.reduce((sum, item) => {
      const qty = parseFloat(item.quantity) || 0;
      const price = parseFloat(item.price) || 0;
      return sum + (qty * price);
    }, 0);
  };

  const handleFilter = () => {
    loadOrders({
      startDate: dateRange[0].format('YYYY-MM-DD'),
      endDate: dateRange[1].format('YYYY-MM-DD'),
      supplierId: selectedSupplier,
      status: selectedStatus,
    });
  };
  const handlePayment = (order) => {
    setPayingOrder(order);
    const totalToPay = parseFloat(order.final_amount || order.total_amount);
    const remaining = totalToPay - parseFloat(order.paid_amount || 0);
    paymentForm.setFieldsValue({
      paymentAmount: remaining
    });
    setPaymentModalVisible(true);
  };

  const handleSubmitPayment = async (values) => {
    try {
      await stockInService.makePayment(payingOrder.id, {
        amount: values.paymentAmount,
        paymentMethod: values.paymentMethod || 'cash',
        notes: values.notes
      });
      message.success('Đã ghi nhận thanh toán!');
      setPaymentModalVisible(false);
      paymentForm.resetFields();
      loadOrders();
    } catch (error) {
      message.error(error.message || 'Lỗi thanh toán!');
    }
  };
  const columns = [
    {
      title: 'Mã phiếu',
      dataIndex: 'po_number',
      key: 'po_number',
      width: 120,
    },
    {
      title: 'Ngày nhập',
      dataIndex: 'created_at',
      key: 'date',
      width: 150,
      render: (val) => dayjs(val).format('DD/MM/YYYY HH:mm'),
    },
    {
      title: 'Nhà cung cấp',
      dataIndex: 'supplier_name',
      key: 'supplier',
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'total_amount',
      key: 'total',
      width: 130,
      align: 'right',
      render: (val) => formatCurrency(val),
    },
    {
      title: 'Đã trả',
      dataIndex: 'paid_amount',
      key: 'paid',
      width: 130,
      align: 'right',
      render: (val) => <span style={{ color: '#52c41a' }}>{formatCurrency(val || 0)}</span>,
    },
    {
      title: 'Còn nợ',
      key: 'remaining',
      width: 130,
      align: 'right',
      render: (_, record) => {
        const totalToPay = parseFloat(record.final_amount || record.total_amount || 0);
        const remaining = totalToPay - parseFloat(record.paid_amount || 0);
        return (
          <span style={{ color: remaining > 0 ? '#ff4d4f' : '#52c41a', fontWeight: 500 }}>
            {formatCurrency(remaining)}
          </span>
        );
      }
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 130,
      render: (status) => {
        const statusConfig = {
          draft: { color: 'blue', label: 'Nháp' },
          partial: { color: 'orange', label: 'Nhập 1 phần' },
          received: { color: 'green', label: 'Đã nhập đủ' },
          cancelled: { color: 'red', label: 'Đã hủy' },
        };
        const config = statusConfig[status] || { color: 'default', label: status };
        return <Tag color={config.color}>{config.label}</Tag>;
      },
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 180,
      render: (_, record) => {
        const totalToPay = parseFloat(record.final_amount || record.total_amount || 0);
        const remaining = totalToPay - parseFloat(record.paid_amount || 0);
        return (
          <Space size="small">
            <Button
              type="link"
              icon={<EyeOutlined />}
              onClick={async () => {
                try {
                  const details = await stockInService.getStockInById(record.id);
                  setSelectedOrder(details);
                  setDetailVisible(true);
                } catch (error) {
                  message.error('Không thể tải chi tiết phiếu nhập');
                }
              }}
            >
              Xem
            </Button>
            {remaining > 0 && record.status !== 'cancelled' && (
              <Button
                type="link"
                icon={<DollarOutlined />}
                onClick={() => handlePayment(record)}
                style={{ color: '#52c41a' }}
              >
                Thanh toán
              </Button>
            )}
          </Space>
        );
      },
    },
  ];

  const itemColumns = [
    {
      title: 'Sản phẩm',
      dataIndex: 'productId',
      key: 'product',
      render: (_, record) => (
        <Select
          style={{ width: '100%' }}
          placeholder="Chọn sản phẩm"
          value={record.productId}
          onChange={(value) => handleItemChange(record.key, 'productId', value)}
          showSearch
          optionFilterProp="children"
          filterOption={(input, option) =>
            (option?.children ?? '').toString().toLowerCase().includes(input.toLowerCase())
          }
        >
          {products.map(p => (
            <Option key={p.id} value={p.id}>
              {p.name} ({p.sku})
            </Option>
          ))}
        </Select>
      ),
    },
    {
      title: 'Số lượng',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 120,
      render: (_, record) => (
        <InputNumber
          min={1}
          value={record.quantity}
          onChange={(value) => handleItemChange(record.key, 'quantity', value)}
          style={{ width: '100%' }}
        />
      ),
    },
    {
      title: 'Đơn giá',
      dataIndex: 'price',
      key: 'price',
      width: 150,
      render: (_, record) => (
        <InputNumber
          min={0}
          value={record.price}
          onChange={(value) => handleItemChange(record.key, 'price', value)}
          style={{ width: '100%' }}
          formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}
          parser={value => value.replace(/\s/g, '')}
        />
      ),
    },
    {
      title: 'Thành tiền',
      key: 'total',
      width: 150,
      align: 'right',
      render: (_, record) => formatCurrency(record.quantity * record.price),
    },
    {
      title: '',
      key: 'action',
      width: 60,
      render: (_, record) => (
        <Button
          type="link"
          danger
          icon={<DeleteOutlined />}
          onClick={() => handleRemoveItem(record.key)}
        />
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h2>Nhập hàng</h2>
      </div>

      {/* Filter controls */}
      <div style={{ marginBottom: 16, padding: 16, background: '#fafafa', borderRadius: 8 }}>
        <Space size="middle" wrap>
          <div>
            <label style={{ marginRight: 8 }}>Thời gian:</label>
            <RangePicker
              value={dateRange}
              onChange={(dates) => setDateRange(dates || [dayjs().subtract(30, 'days'), dayjs()])}
              format="DD/MM/YYYY"
              style={{ width: 240 }}
            />
          </div>
          
          <div>
            <label style={{ marginRight: 8 }}>Nhà cung cấp:</label>
            <Select
              placeholder="Tất cả nhà cung cấp"
              value={selectedSupplier}
              onChange={setSelectedSupplier}
              style={{ width: 200 }}
              allowClear
            >
              {suppliers.map(s => (
                <Option key={s.id} value={s.id}>{s.name}</Option>
              ))}
            </Select>
          </div>

          <div>
            <label style={{ marginRight: 8 }}>Trạng thái:</label>
            <Select
              value={selectedStatus}
              onChange={setSelectedStatus}
              style={{ width: 150 }}
            >
              <Option value="all">Tất cả</Option>
              <Option value="draft">Nháp</Option>
              <Option value="partial">Nhập 1 phần</Option>
              <Option value="received">Đã nhập đủ</Option>
              <Option value="cancelled">Đã hủy</Option>
            </Select>
          </div>

          <Button type="primary" onClick={handleFilter}>
            Lọc
          </Button>

          <Button
            type="default"
            icon={<PlusOutlined />}
            onClick={() => {
              setModalVisible(true);
              setItems([]);
              form.resetFields();
            }}
          >
            Tạo phiếu nhập
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={orders}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 20 }}
      />

      <Modal
        title="Tạo phiếu nhập hàng"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        width={900}
        centered
        footer={[
          <Button key="cancel" onClick={() => setModalVisible(false)}>
            Hủy
          </Button>,
          <Button key="submit" type="primary" onClick={handleSubmit}>
            Tạo phiếu nhập
          </Button>,
        ]}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label="Nhà cung cấp"
            name="supplierId"
            rules={[{ required: true, message: 'Vui lòng chọn nhà cung cấp' }]}
          >
            <Select placeholder="Chọn nhà cung cấp">
              {suppliers.map(s => (
                <Option key={s.id} value={s.id}>
                  {s.name} - {s.phone}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <strong>Danh sách sản phẩm</strong>
              <Button type="dashed" icon={<PlusOutlined />} onClick={handleAddItem}>
                Thêm sản phẩm
              </Button>
            </div>
            <Table
              columns={itemColumns}
              dataSource={items}
              pagination={false}
              size="small"
            />
          </div>

          <div style={{ textAlign: 'right', fontSize: 16, marginBottom: 16 }}>
            <strong>Tổng tiền:</strong>{' '}
            <span style={{ color: '#1890ff', fontSize: 18 }}>{formatCurrency(calculateTotal())}</span>
          </div>

          <Form.Item label="Ghi chú" name="notes">
            <TextArea rows={3} placeholder="Ghi chú về phiếu nhập..." />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Chi tiết phiếu nhập"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailVisible(false)}>
            Đóng
          </Button>,
        ]}
        width={900}
        centered
      >
        {selectedOrder && (
          <div>
            {/* Price change alerts */}
            {selectedOrder.price_changes && selectedOrder.price_changes.length > 0 && (
              <div style={{ 
                marginBottom: 24, 
                padding: 12, 
                background: '#fff7e6', 
                border: '1px solid #ffd591',
                borderRadius: 6
              }}>
                <strong>⚠️ Thay đổi giá:</strong>
                {selectedOrder.price_changes.map((change, idx) => {
                  const diff = change.new_price - change.old_price;
                  const percent = ((diff / change.old_price) * 100).toFixed(1);
                  const isIncrease = diff > 0;
                  return (
                    <div key={idx} style={{ marginTop: 8 }}>
                      • <strong>{change.product_name}</strong>: {' '}
                      {formatCurrency(change.old_price)} → {formatCurrency(change.new_price)}
                      <span style={{ 
                        color: isIncrease ? 'red' : 'green',
                        fontWeight: 'bold',
                        marginLeft: 8
                      }}>
                        ({isIncrease ? '+' : ''}{percent}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ marginBottom: 24 }}>
              <p><strong>Mã phiếu:</strong> {selectedOrder.po_number}</p>
              <p><strong>Nhà cung cấp:</strong> {selectedOrder.supplier_name}</p>
              {selectedOrder.supplier_phone && (
                <p><strong>Số điện thoại:</strong> {selectedOrder.supplier_phone}</p>
              )}
              <p><strong>Ngày tạo:</strong> {dayjs(selectedOrder.created_at).format('DD/MM/YYYY HH:mm')}</p>
              {selectedOrder.expected_date && (
                <p><strong>Ngày dự kiến:</strong> {dayjs(selectedOrder.expected_date).format('DD/MM/YYYY')}</p>
              )}
              <p><strong>Trạng thái:</strong> {
                (() => {
                  const statusConfig = {
                    draft: { color: 'blue', label: 'Nháp' },
                    partial: { color: 'orange', label: 'Nhập 1 phần' },
                    received: { color: 'green', label: 'Đã nhập đủ' },
                    cancelled: { color: 'red', label: 'Đã hủy' },
                  };
                  const config = statusConfig[selectedOrder.status] || { color: 'default', label: selectedOrder.status };
                  return <Tag color={config.color}>{config.label}</Tag>;
                })()
              }</p>
              {selectedOrder.notes && (
                <p><strong>Ghi chú:</strong> {selectedOrder.notes}</p>
              )}
            </div>

            <h4>Danh sách sản phẩm:</h4>
            <Table
              dataSource={selectedOrder.items || []}
              rowKey="id"
              pagination={false}
              size="small"
              columns={[
                {
                  title: 'Sản phẩm',
                  dataIndex: 'product_name',
                  key: 'product',
                },
                {
                  title: 'Đơn vị',
                  dataIndex: 'unit',
                  key: 'unit',
                  width: 80,
                },
                {
                  title: 'SL đặt',
                  dataIndex: 'quantity',
                  key: 'quantity',
                  width: 80,
                  align: 'right',
                },
                {
                  title: 'SL đã nhập',
                  dataIndex: 'received_quantity',
                  key: 'received',
                  width: 100,
                  align: 'right',
                },
                {
                  title: 'Đơn giá',
                  dataIndex: 'price',
                  key: 'price',
                  width: 120,
                  align: 'right',
                  render: (val) => formatCurrency(val),
                },
                {
                  title: 'Thành tiền',
                  dataIndex: 'amount',
                  key: 'amount',
                  width: 140,
                  align: 'right',
                  render: (val) => formatCurrency(val),
                },
              ]}
              summary={(pageData) => {
                const total = pageData.reduce((sum, record) => sum + parseFloat(record.amount || 0), 0);
                return (
                  <Table.Summary.Row>
                    <Table.Summary.Cell colSpan={5} align="right">
                      <strong>Tổng cộng:</strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell align="right">
                      <strong style={{ color: '#1890ff' }}>{formatCurrency(total)}</strong>
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                );
              }}
            />

            <Divider />

            <div style={{ marginTop: 16, textAlign: 'right' }}>
              <p><strong>Tổng tiền hàng:</strong> {formatCurrency(selectedOrder.total_amount)}</p>
              {selectedOrder.discount_amount > 0 && (
                <p><strong>Giảm giá:</strong> -{formatCurrency(selectedOrder.discount_amount)}</p>
              )}
              {selectedOrder.shipping_cost > 0 && (
                <p><strong>Phí vận chuyển:</strong> {formatCurrency(selectedOrder.shipping_cost)}</p>
              )}
              <p style={{ fontSize: 16, color: '#1890ff' }}>
                <strong>Tổng thanh toán:</strong> {formatCurrency(selectedOrder.final_amount || selectedOrder.total_amount)}
              </p>
              {selectedOrder.paid_amount > 0 && (
                <p style={{ color: '#52c41a' }}>
                  <strong>Đã thanh toán:</strong> {formatCurrency(selectedOrder.paid_amount)}
                </p>
              )}
              {(() => {
                const totalToPay = parseFloat(selectedOrder.final_amount || selectedOrder.total_amount);
                const remaining = totalToPay - parseFloat(selectedOrder.paid_amount || 0);
                return remaining > 0 && (
                  <p style={{ fontSize: 16, color: '#ff4d4f' }}>
                    <strong>Còn nợ:</strong> {formatCurrency(remaining)}
                  </p>
                );
              })()}
            </div>
          </div>
        )}
      </Modal>

      {/* Payment Modal */}
      <Modal
        title={`Thanh toán phiếu nhập ${payingOrder?.po_number}`}
        open={paymentModalVisible}
        onCancel={() => {
          setPaymentModalVisible(false);
          paymentForm.resetFields();
        }}
        onOk={() => paymentForm.submit()}
        okText="Xác nhận thanh toán"
      >
        {payingOrder && (
          <Form form={paymentForm} layout="vertical" onFinish={handleSubmitPayment}>
            <div style={{ marginBottom: 16, padding: 12, background: '#f0f0f0', borderRadius: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span>Nhà cung cấp:</span>
                <strong>{payingOrder.supplier_name}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span>Tổng đơn hàng:</span>
                <strong>{formatCurrency(parseFloat(payingOrder.final_amount || payingOrder.total_amount))}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span>Đã thanh toán:</span>
                <strong style={{ color: '#52c41a' }}>{formatCurrency(parseFloat(payingOrder.paid_amount || 0))}</strong>
              </div>
              <Divider style={{ margin: '8px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 16 }}>Còn nợ:</span>
                <strong style={{ fontSize: 18, color: '#ff4d4f' }}>
                  {formatCurrency(parseFloat(payingOrder.final_amount || payingOrder.total_amount) - parseFloat(payingOrder.paid_amount || 0))}
                </strong>
              </div>
            </div>

            <Form.Item
              name="paymentAmount"
              label="Số tiền thanh toán"
              rules={[
                { required: true, message: 'Vui lòng nhập số tiền!' },
                {
                  validator: (_, value) => {
                    const totalToPay = parseFloat(payingOrder.final_amount || payingOrder.total_amount);
                    const remaining = totalToPay - parseFloat(payingOrder.paid_amount || 0);
                    if (value > remaining) {
                      return Promise.reject('Số tiền không được vượt quá số nợ!');
                    }
                    return Promise.resolve();
                  }
                }
              ]}
            >
              <InputNumber
                style={{ width: '100%' }}
                formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={value => value.replace(/\$\s?|(,*)/g, '')}
                size="large"
                min={0}
              />
            </Form.Item>

            <Form.Item name="paymentMethod" label="Phương thức" initialValue="cash">
              <Select size="large">
                <Select.Option value="cash">Tiền mặt</Select.Option>
                <Select.Option value="bank">Chuyển khoản</Select.Option>
                <Select.Option value="card">Thẻ</Select.Option>
              </Select>
            </Form.Item>

            <Form.Item name="notes" label="Ghi chú">
              <Input.TextArea rows={3} placeholder="Ghi chú thanh toán..." />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  );
};

export default PurchaseOrders;
