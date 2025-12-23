import React from 'react';
import { Modal, Space, Form, Input, InputNumber, Row, Col, Switch, Button, Table, Tag, Badge } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { formatCurrency, formatMoney, parseMoney } from '../../utils/format';
import { LABELS } from '../../pages/Products/products.constants';

const VariantsModal = ({
  visible,
  product,
  variants,
  variantForm,
  editingVariant,
  onClose,
  onSaveVariant,
  onEditVariant,
  onDeleteVariant,
  onCancelEdit,
}) => {
  const variantColumns = [
    {
      title: 'Tên biến thể',
      dataIndex: 'variant_name',
      key: 'variant_name',
      width: 150,
      render: (text) => <strong>{text}</strong>
    },
    {
      title: 'SKU',
      dataIndex: 'sku',
      key: 'sku',
      width: 120,
    },
    {
      title: 'Barcode',
      dataIndex: 'barcode',
      key: 'barcode',
      width: 120,
      render: (text) => text || '-'
    },
    {
      title: 'Giá vốn',
      dataIndex: 'price_cost',
      key: 'price_cost',
      width: 100,
      align: 'right',
      render: (val) => formatCurrency(val)
    },
    {
      title: 'Giá bán',
      dataIndex: 'price_sell',
      key: 'price_sell',
      width: 100,
      align: 'right',
      render: (val) => formatCurrency(val)
    },
    {
      title: 'Tồn kho',
      dataIndex: 'stock_quantity',
      key: 'stock_quantity',
      width: 80,
      align: 'center',
      render: (val) => <Tag color={val > 0 ? 'green' : 'red'}>{val || 0}</Tag>
    },
    {
      title: 'Trạng thái',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 100,
      align: 'center',
      render: (val) => val ? <Tag color="success">Hoạt động</Tag> : <Tag>Ngừng</Tag>
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => onEditVariant(record)}
          >
            Sửa
          </Button>
          <Button
            type="link"
            danger
            size="small"
            icon={<DeleteOutlined />}
            onClick={() => onDeleteVariant(record.id)}
          >
            Xóa
          </Button>
        </Space>
      )
    }
  ];

  return (
    <Modal
      title={
        <Space>
          <span>Quản lý biến thể - {product?.name}</span>
          <Badge count={variants.length} style={{ backgroundColor: '#52c41a' }} />
        </Space>
      }
      open={visible}
      onCancel={onClose}
      width={1000}
      footer={null}
      styles={{ body: { maxHeight: '70vh', overflowY: 'auto' } }}
    >
      <Space direction="vertical" style={{ width: '100%' }} size="large">
        <div style={{ background: '#f5f5f5', padding: 16, borderRadius: 8 }}>
          <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 15 }}>
            {editingVariant ? LABELS.EDIT_VARIANT : LABELS.ADD_VARIANT}
          </div>
          <Form 
            form={variantForm} 
            layout="vertical" 
            onFinish={onSaveVariant}
          >
            <Row gutter={16}>
              <Col span={6}>
                <Form.Item 
                  name="variantName" 
                  label={LABELS.VARIANT_NAME} 
                  rules={[{ required: true, message: 'Vui lòng nhập tên' }]}
                >
                  <Input placeholder="VD: Size 21" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item 
                  name="sku" 
                  label={LABELS.VARIANT_SKU} 
                  rules={[{ required: true, message: 'Vui lòng nhập SKU' }]}
                >
                  <Input placeholder="VD: ONG-CUT-21" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="barcode" label={LABELS.VARIANT_BARCODE}>
                  <Input placeholder="Mã vạch" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="stockQuantity" label={LABELS.VARIANT_STOCK}>
                  <InputNumber style={{ width: '100%' }} min={0} placeholder="0" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={6}>
                <Form.Item 
                  name="priceCost" 
                  label={LABELS.PRICE_COST} 
                  rules={[{ required: true, message: 'Nhập giá vốn' }]}
                >
                  <InputNumber 
                    style={{ width: '100%' }} 
                    min={0}
                    formatter={value => formatMoney(value)}
                    parser={value => parseMoney(value)}
                    placeholder="0" 
                  />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item 
                  name="priceSell" 
                  label={LABELS.PRICE_SELL} 
                  rules={[{ required: true, message: 'Nhập giá bán' }]}
                >
                  <InputNumber 
                    style={{ width: '100%' }} 
                    min={0}
                    formatter={value => formatMoney(value)}
                    parser={value => parseMoney(value)}
                    placeholder="0" 
                  />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="stockMin" label={LABELS.VARIANT_STOCK_MIN}>
                  <InputNumber style={{ width: '100%' }} min={0} placeholder="0" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="isActive" label={LABELS.VARIANT_STATUS} valuePropName="checked">
                  <Switch checkedChildren={LABELS.ACTIVE} unCheckedChildren={LABELS.INACTIVE} />
                </Form.Item>
              </Col>
            </Row>

            <Space>
              <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
                {editingVariant ? LABELS.UPDATE_VARIANT : LABELS.ADD_VARIANT}
              </Button>
              {editingVariant && (
                <Button onClick={onCancelEdit}>
                  {LABELS.CANCEL}
                </Button>
              )}
            </Space>
          </Form>
        </div>

        <div>
          <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 15 }}>
            {LABELS.VARIANT_LIST} ({variants.length})
          </div>
          <Table
            dataSource={variants}
            rowKey="id"
            pagination={false}
            size="small"
            columns={variantColumns}
          />
        </div>
      </Space>
    </Modal>
  );
};

export default VariantsModal;

