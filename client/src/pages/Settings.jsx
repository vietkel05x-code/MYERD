import React, { useState, useEffect } from 'react';
import { Card, Form, Input, InputNumber, Select, Button, message, Tabs, Divider, Space, Row, Col } from 'antd';
import { SaveOutlined } from '@ant-design/icons';

const Settings = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = () => {
    // Load from localStorage or API
    const saved = localStorage.getItem('storeSettings');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Force reset form to ensure it takes the values
      form.resetFields();
      setTimeout(() => {
        form.setFieldsValue(parsed);
      }, 0);
    } else {
      const defaults = {
        storeName: 'Cửa hàng Điện Nước',
        storePhone: '0123456789',
        storeEmail: 'shop@example.com',
        storeAddress: '123 Đường ABC, TP.HCM',
        storeWebsite: '',
        taxCode: '',
        currency: 'VND',
        defaultVat: 10,
        discountPercent: 0,
        minOrderValue: 0,
      };
      form.resetFields();
      setTimeout(() => {
        form.setFieldsValue(defaults);
      }, 0);
    }
  };

  const handleSave = async (values) => {
    setLoading(true);
    try {
      localStorage.setItem('storeSettings', JSON.stringify(values));
      message.success('Đã lưu cài đặt cửa hàng');
      // Reload to ensure display is updated
      loadSettings();
    } catch (error) {
      message.error('Lỗi lưu cài đặt');
    } finally {
      setLoading(false);
    }
  };

  const items = [
    {
      key: '1',
      label: '🏪 Thông tin cửa hàng',
      children: (
        <div>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="storeName" label="Tên cửa hàng" rules={[{ required: true }]}>
                <Input placeholder="Cửa hàng Điện Nước ABC" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="taxCode" label="Mã số thuế">
                <Input placeholder="12345678901" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="storePhone" label="Điện thoại" rules={[{ required: true }]}>
                <Input placeholder="0123456789" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="storeEmail" label="Email">
                <Input type="email" placeholder="shop@example.com" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="storeAddress" label="Địa chỉ" rules={[{ required: true }]}>
                <Input.TextArea rows={2} placeholder="123 Đường ABC, TP.HCM" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="storeWebsite" label="Website">
                <Input placeholder="https://example.com" />
              </Form.Item>
            </Col>
          </Row>
        </div>
      )
    },
    {
      key: '2',
      label: '⚙️ Cấu hình kinh doanh',
      children: (
        <div>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="currency" label="Đơn vị tiền tệ">
                <Select>
                  <Select.Option value="VND">VND - Đồng Việt Nam</Select.Option>
                  <Select.Option value="USD">USD - Đô la Mỹ</Select.Option>
                  <Select.Option value="EUR">EUR - Euro</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="defaultVat" label="VAT mặc định (%)">
                <InputNumber 
                  min={0} 
                  max={100} 
                  style={{ width: '100%' }} 
                  placeholder="Nhập VAT %"
                  defaultValue={undefined}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="discountPercent" label="Giảm giá tối đa (%)">
                <InputNumber min={0} max={100} style={{ width: '100%' }} placeholder="Nhập % giảm giá" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="minOrderValue" label="Giá trị đơn tối thiểu (VND)">
                <InputNumber min={0} step={100000} style={{ width: '100%' }} placeholder="Nhập giá trị tối thiểu" formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} parser={value => value.replace(/\s/g, '')} />
              </Form.Item>
            </Col>
          </Row>
        </div>
      )
    },
    {
      key: '3',
      label: '💳 Phương thức thanh toán',
      children: (
        <div>
          <Card title="Phương thức thanh toán được hỗ trợ" style={{ marginBottom: 16 }}>
            <Form.Item label="Chọn phương thức">
              <Space direction="vertical">
                <div>
                  <input type="checkbox" defaultChecked /> Tiền mặt
                </div>
                <div>
                  <input type="checkbox" defaultChecked /> Thẻ ngân hàng
                </div>
                <div>
                  <input type="checkbox" defaultChecked /> Chuyển khoản
                </div>
                <div>
                  <input type="checkbox" /> Ví điện tử (PayPal, Momo)
                </div>
              </Space>
            </Form.Item>
          </Card>

          <Card title="Tài khoản ngân hàng">
            <Form.Item label="Tên ngân hàng">
              <Input placeholder="VietcomBank, Agribank, ..." />
            </Form.Item>
            <Form.Item label="Số tài khoản">
              <Input placeholder="1234567890" />
            </Form.Item>
            <Form.Item label="Tên chủ tài khoản">
              <Input placeholder="Họ tên chủ sở hữu" />
            </Form.Item>
          </Card>
        </div>
      )
    },
    {
      key: '4',
      label: '📦 Kho hàng',
      children: (
        <Card title="Quản lý kho hàng">
          <p>Kho mặc định: <strong>Kho chính</strong></p>
          <p style={{ marginTop: 16 }}>Các kho khác sẽ được thêm từ trang Quản lý kho hàng.</p>
          <Button type="primary" style={{ marginTop: 16 }}>
            Thêm kho mới
          </Button>
        </Card>
      )
    },
    {
      key: '5',
      label: '🔔 Thông báo',
      children: (
        <Card>
          <Space direction="vertical">
            <div>
              <input type="checkbox" defaultChecked /> Thông báo khi tồn kho thấp
            </div>
            <div>
              <input type="checkbox" defaultChecked /> Thông báo khi có đơn hàng mới
            </div>
            <div>
              <input type="checkbox" defaultChecked /> Thông báo khách hàng có công nợ
            </div>
            <div>
              <input type="checkbox" defaultChecked /> Thông báo qua email
            </div>
          </Space>
        </Card>
      )
    }
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>⚙️ Cài đặt hệ thống</h2>
      <Form form={form} layout="vertical" onFinish={handleSave}>
        <Tabs items={items} />
        <Divider />
        <Space>
          <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={loading}>
            Lưu thay đổi
          </Button>
        </Space>
      </Form>
    </div>
  );
};

export default Settings;
