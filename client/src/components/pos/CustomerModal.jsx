import React from 'react';
import { Modal, Form, Input } from 'antd';
import { LABELS } from '../../pages/POS/pos.constants';

const CustomerModal = ({
  visible,
  form,
  loading,
  onOk,
  onCancel,
}) => {
  const handleOk = () => {
    form.submit();
  };

  return (
    <Modal
      title={LABELS.ADD_CUSTOMER_TITLE}
      open={visible}
      onOk={handleOk}
      onCancel={onCancel}
      confirmLoading={loading}
      width={500}
    >
      <Form form={form} layout="vertical" onFinish={onOk}>
        <Form.Item
          name="name"
          label={LABELS.CUSTOMER_NAME}
          rules={[{ required: true, message: 'Vui lòng nhập tên khách hàng' }]}
        >
          <Input placeholder={LABELS.CUSTOMER_NAME_PLACEHOLDER} />
        </Form.Item>

        <Form.Item
          name="phone"
          label={LABELS.CUSTOMER_PHONE}
          rules={[
            { required: false, message: 'Vui lòng nhập số điện thoại' },
            { pattern: /^[0-9]{10,11}$/, message: 'Số điện thoại không hợp lệ' }
          ]}
        >
          <Input placeholder={LABELS.CUSTOMER_PHONE_PLACEHOLDER} />
        </Form.Item>

        <Form.Item name="email" label={LABELS.CUSTOMER_EMAIL}>
          <Input type="email" placeholder={LABELS.CUSTOMER_EMAIL_PLACEHOLDER} />
        </Form.Item>

        <Form.Item name="address" label={LABELS.CUSTOMER_ADDRESS}>
          <Input.TextArea rows={2} placeholder={LABELS.CUSTOMER_ADDRESS_PLACEHOLDER} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default CustomerModal;

