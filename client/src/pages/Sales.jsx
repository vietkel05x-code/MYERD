import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, DatePicker, Input, Modal, Descriptions, Divider, Select, message, Statistic, Row, Col, Card, Form, InputNumber } from 'antd';
import { EyeOutlined, StopOutlined, SearchOutlined, DownloadOutlined, CalendarOutlined, DollarOutlined } from '@ant-design/icons';
import { salesService, customerService } from '../services';
import dayjs from 'dayjs';
import { formatCurrency } from '../utils/format';
import * as XLSX from 'xlsx';

const { RangePicker } = DatePicker;
const { Option } = Select;

const Sales = () => {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState([dayjs().subtract(30, 'days'), dayjs()]);
  const [orderFilter, setOrderFilter] = useState('all'); // 'all' or 'guest'
  const [selectedCustomer, setSelectedCustomer] = useState(null); // specific customer ID
  const [customers, setCustomers] = useState([]);
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedSale, setSelectedSale] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [paymentForm] = Form.useForm();
  const [payingSale, setPayingSale] = useState(null);

  useEffect(() => {
    loadSales();
  }, [dateRange]);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const data = await customerService.getCustomers();
      setCustomers(data);
    } catch (error) {
      console.error('❌ Error loading customers:', error);
    }
  };

  const handleExportExcel = () => {
    try {
      const filteredSales = sales.filter(sale => {
        if (orderFilter === 'guest' && sale.customer_id) return false;
        if (selectedCustomer && sale.customer_id !== selectedCustomer) return false;
        return true;
      });

      const exportData = filteredSales.map(sale => ({
        'Mã HĐ': sale.invoice_number,
        'Ngày': dayjs(sale.sale_date).format('DD/MM/YYYY HH:mm'),
        'Khách hàng': sale.customer_name || 'Khách lẻ',
        'Tổng tiền': parseFloat(sale.total_amount),
        'Đã thanh toán': parseFloat(sale.paid_amount || 0),
        'Trạng thái': sale.status === 'completed' ? 'Hoàn thành' : sale.status === 'suspended' ? 'Giữ' : 'Đã hủy',
        'Người tạo': sale.created_by_name
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Đơn hàng');
      
      const fileName = `DonHang_${dayjs().format('DDMMYYYY_HHmmss')}.xlsx`;
      XLSX.writeFile(wb, fileName);
      message.success('Xuất file Excel thành công!');
    } catch (error) {
      console.error('Export error:', error);
      message.error('Lỗi khi xuất file Excel');
    }
  };

  const setQuickDateRange = (type) => {
    let start, end = dayjs();
    switch(type) {
      case 'today':
        start = dayjs().startOf('day');
        break;
      case 'yesterday':
        start = dayjs().subtract(1, 'day').startOf('day');
        end = dayjs().subtract(1, 'day').endOf('day');
        break;
      case 'week':
        start = dayjs().startOf('week');
        break;
      case 'month':
        start = dayjs().startOf('month');
        break;
      case 'last-month':
        start = dayjs().subtract(1, 'month').startOf('month');
        end = dayjs().subtract(1, 'month').endOf('month');
        break;
      default:
        start = dayjs().subtract(30, 'days');
    }
    setDateRange([start, end]);
  };

  const loadSales = async () => {
    setLoading(true);
    try {
      const params = {
        startDate: dateRange[0]?.format('YYYY-MM-DD'),
        endDate: dateRange[1]?.format('YYYY-MM-DD'),
      };
      const data = await salesService.getSales(params);
      setSales(data);
    } catch (error) {
      console.error('❌ Error loading sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusTag = (status) => {
    const statusMap = {
      completed: { color: 'success', text: 'Hoàn thành' },
      suspended: { color: 'warning', text: 'Giữ' },
      cancelled: { color: 'error', text: 'Đã hủy' },
      draft: { color: 'default', text: 'Nháp' }
    };
    const s = statusMap[status] || statusMap.completed;
    return <Tag color={s.color}>{s.text}</Tag>;
  };

  const getPaymentStatusTag = (status) => {
    const statusMap = {
      paid: { color: 'success', text: 'Đã thanh toán' },
      partial: { color: 'warning', text: 'Thanh toán 1 phần' },
      pending: { color: 'error', text: 'Chưa thanh toán' }
    };
    const s = statusMap[status] || statusMap.pending;
    return <Tag color={s.color}>{s.text}</Tag>;
  };

  const handleViewDetail = async (saleId) => {
    setDetailLoading(true);
    setDetailVisible(true);
    try {
      const data = await salesService.getSaleById(saleId);
      setSelectedSale(data);
    } catch (error) {
      console.error('Error loading sale detail:', error);
      setDetailVisible(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handlePayment = (sale) => {
    setPayingSale(sale);
    const remaining = parseFloat(sale.total_amount) - parseFloat(sale.paid_amount || 0);
    paymentForm.setFieldsValue({
      paymentAmount: remaining
    });
    setPaymentModalVisible(true);
  };

  const handleSubmitPayment = async (values) => {
    try {
      await salesService.makePayment(payingSale.id, {
        amount: values.paymentAmount,
        paymentMethod: values.paymentMethod || 'cash',
        notes: values.notes
      });
      message.success('Đã ghi nhận thanh toán!');
      setPaymentModalVisible(false);
      paymentForm.resetFields();
      loadSales();
    } catch (error) {
      message.error(error.message || 'Lỗi thanh toán!');
    }
  };

  const columns = [
    {
      title: 'Mã HĐ',
      dataIndex: 'invoice_number',
      key: 'invoice',
      width: 150,
    },
    {
      title: 'Ngày',
      dataIndex: 'sale_date',
      key: 'date',
      width: 120,
      render: (val) => {
        try {
          return dayjs(val).format('DD/MM/YYYY HH:mm');
        } catch (e) {
          console.error('Date render error:', e, val);
          return val;
        }
      }
    },
    {
      title: 'Khách hàng',
      dataIndex: 'customer_name',
      key: 'customer',
      render: (val) => val || 'Khách lẻ'
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'total_amount',
      key: 'total',
      width: 130,
      render: (val) => {
        try {
          return formatCurrency(parseFloat(val));
        } catch (e) {
          console.error('Currency render error:', e, val);
          return val;
        }
      },
      align: 'right'
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (val) => {
        try {
          return getStatusTag(val);
        } catch (e) {
          console.error('Status render error:', e, val);
          return val;
        }
      }
    },
    {
      title: 'Thanh toán',
      dataIndex: 'payment_status',
      key: 'payment',
      width: 150,
      render: (val) => {
        try {
          return getPaymentStatusTag(val);
        } catch (e) {
          console.error('Payment status render error:', e, val);
          return val;
        }
      }
    },
    {
      title: 'Còn nợ',
      key: 'remaining',
      width: 120,
      align: 'right',
      render: (_, record) => {
        const remaining = parseFloat(record.total_amount || 0) - parseFloat(record.paid_amount || 0);
        return (
          <span style={{ color: remaining > 0 ? '#ff4d4f' : '#52c41a', fontWeight: 500 }}>
            {formatCurrency(remaining)}
          </span>
        );
      }
    },
    {
      title: 'Người tạo',
      dataIndex: 'created_by_name',
      key: 'creator',
      width: 120,
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 210,
      render: (_, record) => {
        const remaining = parseFloat(record.total_amount || 0) - parseFloat(record.paid_amount || 0);
        return (
          <Space size="small">
            <Button 
              type="link" 
              icon={<EyeOutlined />} 
              size="small"
              onClick={() => handleViewDetail(record.id)}
            >
              Xem
            </Button>
            {remaining > 0 && (
              <Button 
                type="link" 
                icon={<DollarOutlined />} 
                size="small"
                onClick={() => handlePayment(record)}
                style={{ color: '#52c41a' }}
              >
                Thanh toán
              </Button>
            )}
          </Space>
        );
      }
    }
  ];

  const filteredSales = sales.filter(sale => {
    if (orderFilter === 'guest' && sale.customer_id) return false;
    if (selectedCustomer && sale.customer_id !== selectedCustomer) return false;
    return true;
  });

  const totalRevenue = filteredSales.reduce((sum, sale) => sum + parseFloat(sale.total_amount || 0), 0);
  const totalPaid = filteredSales.reduce((sum, sale) => sum + parseFloat(sale.paid_amount || 0), 0);
  const totalOrders = filteredSales.length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ marginTop: 0, marginBottom: 0 }}>Quản lý đơn hàng</h2>
          <Button type="primary" icon={<DownloadOutlined />} onClick={handleExportExcel}>
            Xuất Excel
          </Button>
        </div>

        <Space style={{ marginBottom: 12 }} wrap>
          <Button size="small" icon={<CalendarOutlined />} onClick={() => setQuickDateRange('today')}>Hôm nay</Button>
          <Button size="small" icon={<CalendarOutlined />} onClick={() => setQuickDateRange('yesterday')}>Hôm qua</Button>
          <Button size="small" icon={<CalendarOutlined />} onClick={() => setQuickDateRange('week')}>Tuần này</Button>
          <Button size="small" icon={<CalendarOutlined />} onClick={() => setQuickDateRange('month')}>Tháng này</Button>
          <Button size="small" icon={<CalendarOutlined />} onClick={() => setQuickDateRange('last-month')}>Tháng trước</Button>
        </Space>

        <div style={{ marginBottom: 12, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <RangePicker
          value={dateRange}
          onChange={setDateRange}
          format="DD/MM/YYYY"
        />
        <Select
          value={orderFilter}
          onChange={setOrderFilter}
          style={{ width: 180 }}
          placeholder="Loại đơn hàng"
        >
          <Option value="all">Tất cả đơn hàng</Option>
          <Option value="guest">Khách lẻ</Option>
        </Select>
        <Select
          value={selectedCustomer}
          onChange={setSelectedCustomer}
          style={{ width: 250 }}
          placeholder="Chọn khách hàng"
          showSearch
          allowClear
          filterOption={(input, option) => {
            const searchText = `${option.name} ${option.phone}`.toLowerCase();
            return searchText.includes(input.toLowerCase());
          }}
        >
          {customers.map(customer => (
            <Option key={customer.id} value={customer.id} name={customer.name} phone={customer.phone}>
              {customer.name} - {customer.phone}
            </Option>
          ))}
        </Select>
        <Button type="primary" icon={<SearchOutlined />} onClick={loadSales}>
          Tìm kiếm
        </Button>
        </div>

        <Row gutter={16} style={{ marginBottom: 0 }}>
          <Col span={6}>
            <Card size="small" style={{ background: '#e6f7ff', borderColor: '#91d5ff' }}>
              <Statistic title="Tổng đơn hàng" value={totalOrders} suffix="đơn" valueStyle={{ fontSize: 18 }} />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small" style={{ background: '#f6ffed', borderColor: '#b7eb8f' }}>
              <Statistic title="Tổng doanh thu" value={totalRevenue} formatter={(value) => formatCurrency(value)} valueStyle={{ fontSize: 18, color: '#52c41a' }} />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small" style={{ background: '#fff7e6', borderColor: '#ffd591' }}>
              <Statistic title="Đã thanh toán" value={totalPaid} formatter={(value) => formatCurrency(value)} valueStyle={{ fontSize: 18, color: '#fa8c16' }} />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small" style={{ background: '#fff1f0', borderColor: '#ffccc7' }}>
              <Statistic title="Giá trị TB/đơn" value={avgOrderValue} formatter={(value) => formatCurrency(value)} valueStyle={{ fontSize: 18, color: '#f5222d' }} />
            </Card>
          </Col>
        </Row>
      </div>

      <div style={{ flex: 1}}>
        <Table
          columns={columns}
          dataSource={filteredSales}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 20 }}
          sticky={{ offsetHeader: 0 }}
        />
      </div>
      

      <Modal
        title="Chi tiết đơn hàng"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailVisible(false)}>
            Đóng
          </Button>
        ]}
        width={1000}
        centered
      >
        {detailLoading ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>Đang tải...</div>
        ) : selectedSale ? (
          <>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="Mã đơn" span={1}>
                {selectedSale.id}
              </Descriptions.Item>
              <Descriptions.Item label="Ngày tạo" span={1}>
                {dayjs(selectedSale.created_at).format('DD/MM/YYYY HH:mm')}
              </Descriptions.Item>
              <Descriptions.Item label="Khách hàng" span={1}>
                {selectedSale.customer_name || 'Khách lẻ'}
              </Descriptions.Item>
              <Descriptions.Item label="Người tạo" span={1}>
                {selectedSale.created_by_name}
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái" span={1}>
                {getStatusTag(selectedSale.status)}
              </Descriptions.Item>
              <Descriptions.Item label="Thanh toán" span={1}>
                {getPaymentStatusTag(selectedSale.payment_status)}
              </Descriptions.Item>
            </Descriptions>

            <Divider>Danh sách sản phẩm</Divider>

            <Table
            
              dataSource={selectedSale.items}
              rowKey="id"
              pagination={false}
              size="small"
              columns={[
                {
                  title: 'Tên sản phẩm',
                  dataIndex: 'display_name',
                  key: 'product_name',
                  render: (text, record) => {
                    // Fallback to product_name if display_name is not available
                    return text || record.product_name || 'N/A';
                  }
                },
                {
                  title: 'Số lượng',
                  dataIndex: 'quantity',
                  key: 'quantity',
                  width: 80,
                  align: 'center'
                },
                {
                  title: 'Đơn giá',
                  dataIndex: 'price',
                  key: 'price',
                  width: 120,
                  align: 'right',
                  render: (val) => formatCurrency(val)
                },
                {
                  title: 'VAT (%)',
                  dataIndex: 'vat_percent',
                  key: 'vat',
                  width: 80,
                  align: 'center',
                  render: (val) => `${val}%`
                },
                {
                  title: 'Thành tiền',
                  key: 'total',
                  width: 130,
                  align: 'right',
                  render: (_, record) => {
                    const subtotal = record.quantity * record.price;
                    const vat = subtotal * (record.vat_percent / 100);
                    return formatCurrency(subtotal + vat);
                  }
                }
              ]}
            />

            <Divider />

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{ fontSize: 15 }}>
                <div style={{ display: 'flex', marginBottom: 8, alignItems: 'center' }}>
                  <strong style={{ width: 150, textAlign: 'left' }}>Tổng tiền hàng</strong>
                  <strong style={{ width: 20, textAlign: 'center' }}>:</strong>
                  <span style={{ textAlign: 'left', flex: 1 }}>{formatCurrency(selectedSale.subtotal)}</span>
                </div>
                <div style={{ display: 'flex', marginBottom: 8, alignItems: 'center' }}>
                  <strong style={{ width: 150, textAlign: 'left' }}>VAT</strong>
                  <strong style={{ width: 20, textAlign: 'center' }}>:</strong>
                  <span style={{ textAlign: 'left', flex: 1 }}>{formatCurrency(selectedSale.vat_amount)}</span>
                </div>
                {selectedSale.discount_amount > 0 && (
                  <div style={{ display: 'flex', marginBottom: 8, alignItems: 'center', color: '#ff4d4f' }}>
                    <strong style={{ width: 150, textAlign: 'left' }}>Giảm giá</strong>
                    <strong style={{ width: 20, textAlign: 'center' }}>:</strong>
                    <span style={{ textAlign: 'left', flex: 1 }}>-{formatCurrency(selectedSale.discount_amount)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', marginBottom: 8, alignItems: 'center', color: '#1890ff' }}>
                  <strong style={{ width: 150, textAlign: 'left' }}>Tổng thanh toán</strong>
                  <strong style={{ width: 20, textAlign: 'center' }}>:</strong>
                  <span style={{ textAlign: 'left', flex: 1 }}>{formatCurrency(selectedSale.total_amount)}</span>
                </div>
                {selectedSale.paid_amount > 0 && (
                  <div style={{ display: 'flex', marginBottom: 8, alignItems: 'center', color: '#52c41a' }}>
                    <strong style={{ width: 150, textAlign: 'left' }}>Đã thanh toán</strong>
                    <strong style={{ width: 20, textAlign: 'center' }}>:</strong>
                    <span style={{ textAlign: 'left', flex: 1 }}>{formatCurrency(selectedSale.paid_amount)}</span>
                  </div>
                )}
                {parseFloat(selectedSale.total_amount) - parseFloat(selectedSale.paid_amount || 0) > 0 && (
                  <div style={{ display: 'flex', marginBottom: 8, alignItems: 'center', color: '#ff4d4f' }}>
                    <strong style={{ width: 150, textAlign: 'left' }}>Còn nợ</strong>
                    <strong style={{ width: 20, textAlign: 'center' }}>:</strong>
                    <span style={{ textAlign: 'left', flex: 1 }}>{formatCurrency(parseFloat(selectedSale.total_amount) - parseFloat(selectedSale.paid_amount || 0))}</span>
                  </div>
                )}
              </div>
            </div>

            {selectedSale.notes && (
              <>
                <Divider />
                <div>
                  <strong>Ghi chú:</strong> {selectedSale.notes}
                </div>
              </>
            )}
          </>
        ) : null}
      </Modal>

      {/* Payment Modal */}
      <Modal
        title={`Thanh toán đơn hàng ${payingSale?.invoice_number}`}
        open={paymentModalVisible}
        onCancel={() => {
          setPaymentModalVisible(false);
          paymentForm.resetFields();
        }}
        onOk={() => paymentForm.submit()}
        okText="Xác nhận thanh toán"
      >
        {payingSale && (
          <Form form={paymentForm} layout="vertical" onFinish={handleSubmitPayment}>
            <div style={{ marginBottom: 16, padding: 12, background: '#f0f0f0', borderRadius: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span>Tổng đơn hàng:</span>
                <strong>{formatCurrency(parseFloat(payingSale.total_amount))}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span>Đã thanh toán:</span>
                <strong style={{ color: '#52c41a' }}>{formatCurrency(parseFloat(payingSale.paid_amount || 0))}</strong>
              </div>
              <Divider style={{ margin: '8px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 16 }}>Còn nợ:</span>
                <strong style={{ fontSize: 18, color: '#ff4d4f' }}>
                  {formatCurrency(parseFloat(payingSale.total_amount) - parseFloat(payingSale.paid_amount || 0))}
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
                    const remaining = parseFloat(payingSale.total_amount) - parseFloat(payingSale.paid_amount || 0);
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

export default Sales;
