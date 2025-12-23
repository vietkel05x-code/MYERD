import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Space, Modal, Form, message, Tag, Statistic, Row, Col, Card, Select, Badge } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, HistoryOutlined, DownloadOutlined, CrownOutlined } from '@ant-design/icons';
import { customerService } from '../services';
import { formatCurrency } from '../utils/format';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [customerTypeFilter, setCustomerTypeFilter] = useState('all'); // all, vip, regular, new
  const [form] = Form.useForm();
  
  // History modal states
  const [historyVisible, setHistoryVisible] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [customerHistory, setCustomerHistory] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const data = await customerService.getCustomers({ search: searchText });
      setCustomers(data);
    } catch (error) {
      message.error('Lỗi tải danh sách khách hàng');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingCustomer(null);
    form.resetFields();
    form.setFieldsValue({ code: `KH${Date.now().toString().slice(-6)}` });
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingCustomer(record);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleDelete = (id) => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: 'Bạn có chắc muốn xóa khách hàng này?',
      onOk: async () => {
        try {
          await customerService.deleteCustomer(id);
          message.success('Đã xóa khách hàng');
          loadCustomers();
        } catch (error) {
          message.error(error.message || 'Lỗi xóa khách hàng');
        }
      }
    });
  };

  const handleSubmit = async (values) => {
    try {
      if (editingCustomer) {
        await customerService.updateCustomer(editingCustomer.id, values);
        message.success('Đã cập nhật khách hàng');
      } else {
        await customerService.createCustomer(values);
        message.success('Đã thêm khách hàng');
      }
      setModalVisible(false);
      loadCustomers();
    } catch (error) {
      message.error(error.message || 'Lỗi lưu khách hàng');
    }
  };

  const handleViewHistory = async (customer) => {
    setSelectedCustomer(customer);
    setHistoryVisible(true);
    setHistoryLoading(true);
    try {
      const history = await customerService.getCustomerHistory(customer.id, {
        limit: 50
      });
      setCustomerHistory(history);
    } catch (error) {
      message.error('Không thể tải lịch sử giao dịch');
      setCustomerHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleExportCustomers = () => {
    const exportData = filteredCustomers.map(c => ({
      'Mã KH': c.code,
      'Tên khách hàng': c.name,
      'Số điện thoại': c.phone,
      'Địa chỉ': c.address || '',
      'Email': c.email || '',
      'Phân loại': getCustomerType(c),
      'Công nợ': parseFloat(c.current_debt || 0),
      'Ghi chú': c.notes || ''
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Khách hàng');
    XLSX.writeFile(wb, `KhachHang_${dayjs().format('DDMMYYYY')}.xlsx`);
    message.success('Đã xuất danh sách khách hàng!');
  };

  const getCustomerType = (customer) => {
    // Logic phân loại: VIP nếu mua >= 50tr, Mới nếu < 1tr, còn lại là Thường
    const totalSpent = parseFloat(customer.total_spent || 0);
    if (totalSpent >= 50000000) return 'VIP';
    if (totalSpent < 1000000) return 'Mới';
    return 'Thường';
  };

  const getCustomerTypeTag = (customer) => {
    const type = getCustomerType(customer);
    const config = {
      'VIP': { color: 'gold', icon: <CrownOutlined /> },
      'Thường': { color: 'blue', icon: null },
      'Mới': { color: 'green', icon: null }
    };
    const { color, icon } = config[type];
    return <Tag color={color} icon={icon}>{type}</Tag>;
  };

  const filteredCustomers = customers.filter(c => {
    if (customerTypeFilter === 'all') return true;
    const type = getCustomerType(c);
    if (customerTypeFilter === 'vip') return type === 'VIP';
    if (customerTypeFilter === 'regular') return type === 'Thường';
    if (customerTypeFilter === 'new') return type === 'Mới';
    return true;
  });

  const columns = [
    { title: 'Mã KH', dataIndex: 'code', key: 'code', width: 180 },
    { title: 'Tên khách hàng', dataIndex: 'name', key: 'name' },
    { 
      title: 'Phân loại', 
      key: 'type', 
      width: 100,
      render: (_, record) => getCustomerTypeTag(record)
    },
    { title: 'Số điện thoại', dataIndex: 'phone', key: 'phone', width: 130 },
    { title: 'Địa chỉ', dataIndex: 'address', key: 'address' },
    {
      title: 'Tổng mua',
      dataIndex: 'total_spent',
      key: 'total_spent',
      width: 130,
      render: (val) => formatCurrency(parseFloat(val || 0)),
      align: 'right'
    },
    {
      title: 'Công nợ',
      dataIndex: 'current_debt',
      key: 'debt',
      width: 130,
      render: (val) => (
        <span style={{ color: val > 0 ? 'red' : 'inherit' }}>
          {formatCurrency(parseFloat(val || 0))}
        </span>
      ),
      align: 'right'
    },
    {
      title: 'Thao tác',
      key: 'action',
      align: 'center',
      width: 250,
      render: (_, record) => (
        <Space>
          <Button 
            type="link" 
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
            size="small"
          >
            Sửa
          </Button>
          <Button 
            type="link" 
            icon={<HistoryOutlined />}
            onClick={() => handleViewHistory(record)}
            size="small"
          >
            Lịch sử
          </Button>
          <Button 
            type="link" 
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record.id)}
            size="small"
          >
            Xóa
          </Button>
        </Space>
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Quản lý khách hàng</h2>
          <Space>
            <Button icon={<DownloadOutlined />} onClick={handleExportCustomers}>
              Xuất Excel
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
              Thêm khách hàng
            </Button>
          </Space>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
          <Input
            placeholder="Tìm kiếm khách hàng..."
            prefix={<SearchOutlined />}
            style={{ flex: 1, maxWidth: 400 }}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onPressEnter={loadCustomers}
            size="large"
            allowClear
          />
          <Select
            value={customerTypeFilter}
            onChange={setCustomerTypeFilter}
            size="large"
            style={{ width: 180 }}
          >
            <Select.Option value="all">Tất cả loại KH</Select.Option>
            <Select.Option value="vip">
              <Tag color="gold" icon={<CrownOutlined />}>VIP</Tag>
            </Select.Option>
            <Select.Option value="regular">
              <Tag color="blue">Thường</Tag>
            </Select.Option>
            <Select.Option value="new">
              <Tag color="green">Mới</Tag>
            </Select.Option>
          </Select>
        </div>

        <Row gutter={16} style={{ marginBottom: 0 }}>
          <Col span={6}>
            <Card size="small">
              <Statistic 
                title="Tổng khách hàng" 
                value={filteredCustomers.length} 
                suffix="khách"
                valueStyle={{ fontSize: 18, color: '#1890ff' }}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic 
                title="Khách VIP" 
                value={customers.filter(c => getCustomerType(c) === 'VIP').length}
                prefix={<CrownOutlined style={{ color: '#faad14' }} />}
                valueStyle={{ fontSize: 18, color: '#faad14' }}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic 
                title="Tổng công nợ" 
                value={customers.reduce((sum, c) => sum + parseFloat(c.current_debt || 0), 0)}
                formatter={(value) => formatCurrency(value)}
                valueStyle={{ fontSize: 18, color: '#ff4d4f' }}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic 
                title="Khách mới tháng này"
                value={customers.filter(c => dayjs(c.created_at).isAfter(dayjs().startOf('month'))).length}
                valueStyle={{ fontSize: 18, color: '#52c41a' }}
              />
            </Card>
          </Col>
        </Row>
      </div>

      <div style={{ flex: 1, overflow: 'auto' }}>
        <Table
          columns={columns}
          dataSource={filteredCustomers}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 20 }}
          sticky={{ offsetHeader: 0 }}
        />
      </div>

      <Modal
        title={editingCustomer ? 'Cập nhật khách hàng' : 'Thêm khách hàng'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
        styles={{ body: { maxHeight: '70vh', overflowY: 'auto' } }}
        width={600}
        centered
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item name="code" label="Mã KH" rules={[{ required: true }]}>
            <Input />
          </Form.Item>

          <Form.Item name="name" label="Tên khách hàng" rules={[{ required: true }]}>
            <Input />
          </Form.Item>

          <Form.Item name="phone" label="Số điện thoại">
            <Input />
          </Form.Item>

          <Form.Item name="email" label="Email">
            <Input type="email" />
          </Form.Item>

          <Form.Item name="address" label="Địa chỉ">
            <Input.TextArea rows={2} />
          </Form.Item>

          <Form.Item name="companyName" label="Tên công ty">
            <Input />
          </Form.Item>

          <Form.Item name="taxCode" label="Mã số thuế">
            <Input />
          </Form.Item>

          <Form.Item name="notes" label="Ghi chú">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Customer History Modal */}
      <Modal
        title={`📋 Lịch sử giao dịch - ${selectedCustomer?.name || ''}`}
        open={historyVisible}
        onCancel={() => setHistoryVisible(false)}
        footer={[
          <Button key="close" onClick={() => setHistoryVisible(false)}>
            Đóng
          </Button>
        ]}
        width={1000}
        centered
      >
        {selectedCustomer && (
          <div>
            {/* Customer Info Summary */}
            <Row gutter={16} style={{ marginBottom: 24 }}>
              <Col span={6}>
                <Card size="small">
                  <Statistic 
                    title="Tổng đơn hàng" 
                    value={customerHistory.length}
                    suffix="đơn"
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card size="small">
                  <Statistic 
                    title="Tổng chi tiêu" 
                    value={customerHistory.reduce((sum, order) => sum + parseFloat(order.total_amount || 0), 0)}
                    formatter={(value) => formatCurrency(value)}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card size="small">
                  <Statistic 
                    title="Công nợ hiện tại" 
                    value={selectedCustomer.current_debt || 0}
                    formatter={(value) => formatCurrency(value)}
                    valueStyle={{ color: selectedCustomer.current_debt > 0 ? '#cf1322' : '#3f8600' }}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card size="small">
                  <Statistic 
                    title="Đơn hàng trung bình" 
                    value={customerHistory.length > 0 ? customerHistory.reduce((sum, o) => sum + parseFloat(o.total_amount || 0), 0) / customerHistory.length : 0}
                    formatter={(value) => formatCurrency(value)}
                  />
                </Card>
              </Col>
            </Row>

            {/* Order History Table */}
            <h4>Danh sách đơn hàng:</h4>
            <Table
              dataSource={customerHistory}
              rowKey="id"
              loading={historyLoading}
              pagination={{ pageSize: 10 }}
              size="small"
              columns={[
                {
                  title: 'Mã đơn',
                  dataIndex: 'invoice_number',
                  key: 'invoice_number',
                  width: 120,
                },
                {
                  title: 'Ngày mua',
                  dataIndex: 'created_at',
                  key: 'date',
                  width: 150,
                  render: (val) => dayjs(val).format('DD/MM/YYYY HH:mm'),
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
                  title: 'Đã thanh toán',
                  dataIndex: 'paid_amount',
                  key: 'paid',
                  width: 130,
                  align: 'right',
                  render: (val) => formatCurrency(val || 0),
                },
                {
                  title: 'Còn nợ',
                  key: 'debt',
                  width: 130,
                  align: 'right',
                  render: (_, record) => {
                    const debt = parseFloat(record.total_amount || 0) - parseFloat(record.paid_amount || 0);
                    return (
                      <span style={{ color: debt > 0 ? 'red' : 'inherit' }}>
                        {formatCurrency(debt)}
                      </span>
                    );
                  },
                },
                {
                  title: 'Trạng thái',
                  dataIndex: 'status',
                  key: 'status',
                  width: 100,
                  render: (status) => {
                    const statusConfig = {
                      completed: { color: 'green', label: 'Đã hoàn thành' },
                      cancelled: { color: 'red', label: 'Đã hủy' },
                      suspended: { color: 'orange', label: 'Tạm giữ' },
                    };
                    const config = statusConfig[status] || { color: 'default', label: status };
                    return <Tag color={config.color}>{config.label}</Tag>;
                  },
                },
                {
                  title: 'Ghi chú',
                  dataIndex: 'notes',
                  key: 'notes',
                  ellipsis: true,
                },
              ]}
            />
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Customers;
