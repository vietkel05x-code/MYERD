import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Space, Modal, Form, message, Tag, Statistic, Row, Col, Card, Rate, Badge } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, HistoryOutlined, DownloadOutlined } from '@ant-design/icons';
import { stockInService } from '../services';
import { formatCurrency } from '../utils/format';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';

const Suppliers = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [form] = Form.useForm();
  
  // History states
  const [historyVisible, setHistoryVisible] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [supplierHistory, setSupplierHistory] = useState([]);

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    setLoading(true);
    try {
      const data = await stockInService.getSuppliers();
      setSuppliers(Array.isArray(data) ? data : []);
    } catch (error) {
      message.error('Lỗi tải danh sách nhà cung cấp');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingSupplier(null);
    form.resetFields();
    form.setFieldsValue({ code: `SUP${Date.now().toString().slice(-6)}` });
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingSupplier(record);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleDelete = (id) => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: 'Bạn có chắc muốn xóa nhà cung cấp này?',
      onOk: async () => {
        try {
          await stockInService.deleteSupplier(id);
          message.success('Đã xóa nhà cung cấp');
          loadSuppliers();
        } catch (error) {
          message.error(error.message || 'Lỗi xóa nhà cung cấp');
        }
      }
    });
  };

  const handleSubmit = async (values) => {
    try {
      if (editingSupplier) {
        await stockInService.updateSupplier(editingSupplier.id, values);
        message.success('Đã cập nhật nhà cung cấp');
      } else {
        await stockInService.createSupplier(values);
        message.success('Đã thêm nhà cung cấp');
      }
      setModalVisible(false);
      loadSuppliers();
    } catch (error) {
      message.error(error.message || 'Lỗi lưu nhà cung cấp');
    }
  };

  const handleViewHistory = async (supplier) => {
    setSelectedSupplier(supplier);
    setHistoryVisible(true);
    try {
      const stockIns = await stockInService.getStockIns({ supplierId: supplier.id });
      setSupplierHistory(stockIns);
    } catch (error) {
      message.error('Không thể tải lịch sử nhập hàng');
      setSupplierHistory([]);
    }
  };

  const handleExportSuppliers = () => {
    const exportData = filteredSuppliers.map(s => ({
      'Mã NCC': s.code,
      'Tên nhà cung cấp': s.name,
      'Số điện thoại': s.phone || '',
      'Email': s.email || '',
      'Địa chỉ': s.address || '',
      'Đánh giá': s.rating || 0,
      'Ghi chú': s.notes || ''
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Nhà cung cấp');
    XLSX.writeFile(wb, `NhaCungCap_${dayjs().format('DDMMYYYY')}.xlsx`);
    message.success('Đã xuất danh sách nhà cung cấp!');
  };

  const filteredSuppliers = suppliers.filter(s => 
    !searchText || 
    s.name?.toLowerCase().includes(searchText.toLowerCase()) ||
    s.code?.toLowerCase().includes(searchText.toLowerCase()) ||
    s.phone?.toLowerCase().includes(searchText.toLowerCase())
  );

  const columns = [
    {
      title: 'Mã NCC',
      dataIndex: 'code',
      key: 'code',
      width: 120,
    },
    {
      title: 'Tên nhà cung cấp',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Đánh giá',
      dataIndex: 'rating',
      key: 'rating',
      width: 120,
      render: (val) => <Rate disabled value={val || 0} style={{ fontSize: 14 }} />
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phone',
      key: 'phone',
      width: 130,
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      width: 180,
    },
    {
      title: 'Địa chỉ',
      dataIndex: 'address',
      key: 'address',
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 200,
      render: (_, record) => (
        <Space size="small">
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
          <h2 style={{ margin: 0 }}>Quản lý nhà cung cấp</h2>
          <Space>
            <Button icon={<DownloadOutlined />} onClick={handleExportSuppliers}>
              Xuất Excel
            </Button>
            <Button 
              type="primary" 
              icon={<PlusOutlined />}
              onClick={handleAdd}
            >
              Thêm nhà cung cấp
            </Button>
          </Space>
        </div>

        <div style={{ marginBottom: 12 }}>
          <Input
            placeholder="Tìm kiếm nhà cung cấp..."
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
            style={{ maxWidth: 400 }}
            size="large"
            allowClear
          />
        </div>

        <Row gutter={16}>
          <Col span={8}>
            <Card size="small">
              <Statistic 
                title="Tổng nhà cung cấp" 
                value={filteredSuppliers.length}
                suffix="NCC"
                valueStyle={{ fontSize: 18, color: '#1890ff' }}
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small">
              <Statistic 
                title="NCC đánh giá cao"
                value={filteredSuppliers.filter(s => (s.rating || 0) >= 4).length}
                valueStyle={{ fontSize: 18, color: '#52c41a' }}
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small">
              <Statistic 
                title="NCC có ghi chú"
                value={filteredSuppliers.filter(s => s.notes).length}
                valueStyle={{ fontSize: 18, color: '#faad14' }}
              />
            </Card>
          </Col>
        </Row>
      </div>

      <div style={{ flex: 1, overflow: 'auto' }}>
        <Table
          columns={columns}
          dataSource={filteredSuppliers}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 20 }}
          sticky={{ offsetHeader: 0 }}
        />
      </div>

      <Modal
        title={editingSupplier ? 'Cập nhật nhà cung cấp' : 'Thêm nhà cung cấp'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
        styles={{ body: { maxHeight: '70vh', overflowY: 'auto' } }}
        width={600}
        centered
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item name="code" label="Mã NCC" rules={[{ required: true, message: 'Vui lòng nhập mã nhà cung cấp' }]}>
            <Input disabled={!!editingSupplier} />
          </Form.Item>

          <Form.Item name="name" label="Tên nhà cung cấp" rules={[{ required: true, message: 'Vui lòng nhập tên' }]}>
            <Input />
          </Form.Item>

          <Form.Item name="phone" label="Số điện thoại" rules={[{ required: true, message: 'Vui lòng nhập số điện thoại' }]}>
            <Input />
          </Form.Item>

          <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Email không hợp lệ' }]}>
            <Input />
          </Form.Item>

          <Form.Item name="address" label="Địa chỉ">
            <Input.TextArea rows={3} />
          </Form.Item>

          <Form.Item name="contactPerson" label="Người liên hệ">
            <Input />
          </Form.Item>

          <Form.Item name="taxCode" label="Mã số thuế">
            <Input />
          </Form.Item>

          <Form.Item name="rating" label="Đánh giá chất lượng">
            <Rate />
          </Form.Item>

          <Form.Item name="notes" label="Ghi chú">
            <Input.TextArea rows={3} placeholder="Ghi chú về nhà cung cấp..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* History Modal */}
      <Modal
        title={`Lịch sử nhập hàng - ${selectedSupplier?.name}`}
        open={historyVisible}
        onCancel={() => setHistoryVisible(false)}
        footer={[
          <Button key="close" onClick={() => setHistoryVisible(false)}>
            Đóng
          </Button>
        ]}
        width={900}
      >
        <Table
          dataSource={supplierHistory}
          rowKey="id"
          size="small"
          pagination={{ pageSize: 10 }}
          columns={[
            {
              title: 'Mã phiếu',
              dataIndex: 'code',
              key: 'code',
              width: 120
            },
            {
              title: 'Ngày nhập',
              dataIndex: 'stock_in_date',
              key: 'date',
              width: 130,
              render: (val) => dayjs(val).format('DD/MM/YYYY')
            },
            {
              title: 'Tổng tiền',
              dataIndex: 'total_amount',
              key: 'total',
              width: 130,
              render: (val) => formatCurrency(val),
              align: 'right'
            },
            {
              title: 'Đã thanh toán',
              dataIndex: 'paid_amount',
              key: 'paid',
              width: 130,
              render: (val) => formatCurrency(val),
              align: 'right'
            },
            {
              title: 'Trạng thái',
              dataIndex: 'status',
              key: 'status',
              width: 110,
              render: (val) => {
                const statusMap = {
                  draft: { color: 'default', text: 'Nháp' },
                  confirmed: { color: 'processing', text: 'Đã xác nhận' },
                  received: { color: 'success', text: 'Đã nhận' },
                  cancelled: { color: 'error', text: 'Đã hủy' }
                };
                const s = statusMap[val] || statusMap.draft;
                return <Tag color={s.color}>{s.text}</Tag>;
              }
            },
            {
              title: 'Ghi chú',
              dataIndex: 'notes',
              key: 'notes',
              ellipsis: true
            }
          ]}
          summary={(data) => {
            const total = data.reduce((sum, item) => sum + parseFloat(item.total_amount || 0), 0);
            const paid = data.reduce((sum, item) => sum + parseFloat(item.paid_amount || 0), 0);
            return (
              <Table.Summary fixed>
                <Table.Summary.Row style={{ fontWeight: 'bold', background: '#fafafa' }}>
                  <Table.Summary.Cell index={0} colSpan={2}>Tổng cộng</Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="right">{formatCurrency(total)}</Table.Summary.Cell>
                  <Table.Summary.Cell index={2} align="right">{formatCurrency(paid)}</Table.Summary.Cell>
                  <Table.Summary.Cell index={3} colSpan={2}>
                    Còn nợ: <span style={{ color: '#ff4d4f' }}>{formatCurrency(total - paid)}</span>
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              </Table.Summary>
            );
          }}
        />
      </Modal>
    </div>
  );
};

export default Suppliers;
