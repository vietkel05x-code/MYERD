import React from 'react';
import { Modal, Form, Select, InputNumber, Alert } from 'antd';
import { LABELS, PRICE_TYPES, ADJUST_TYPES } from '../../pages/Products/products.constants';

const BulkPriceModal = ({
  visible,
  form,
  productsCount,
  categoryFilter,
  onClose,
  onSubmit,
}) => {
  const handleOk = () => {
    form.submit();
  };

  return (
    <Modal
      title={LABELS.BULK_PRICE_TITLE}
      open={visible}
      onCancel={onClose}
      onOk={handleOk}
    >
      <Form form={form} layout="vertical" onFinish={onSubmit}>
        <Alert
          message={`Sẽ áp dụng cho ${productsCount} sản phẩm${categoryFilter !== 'all' ? ' trong danh mục đã chọn' : ''}`}
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
        />
        
        <Form.Item
          name="priceType"
          label={LABELS.PRICE_TYPE}
          rules={[{ required: true }]}
          initialValue={PRICE_TYPES.SELL}
        >
          <Select size="large">
            <Select.Option value={PRICE_TYPES.COST}>Giá vốn</Select.Option>
            <Select.Option value={PRICE_TYPES.SELL}>Giá bán</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="adjustType"
          label={LABELS.ADJUST_TYPE}
          rules={[{ required: true }]}
          initialValue={ADJUST_TYPES.PERCENT}
        >
          <Select size="large">
            <Select.Option value={ADJUST_TYPES.PERCENT}>{LABELS.BY_PERCENT}</Select.Option>
            <Select.Option value={ADJUST_TYPES.AMOUNT}>{LABELS.BY_AMOUNT}</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="adjustValue"
          label={LABELS.ADJUST_VALUE}
          rules={[{ required: true, message: 'Nhập giá trị!' }]}
          help={LABELS.ADJUST_HELP}
        >
          <InputNumber
            size="large"
            style={{ width: '100%' }}
            placeholder="VD: 10 (tăng 10%), -5000 (giảm 5.000đ)"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default BulkPriceModal;

