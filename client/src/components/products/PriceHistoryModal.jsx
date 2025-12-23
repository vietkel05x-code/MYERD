import React from 'react';
import { Modal, Table, Tag, Button } from 'antd';
import { formatCurrency } from '../../utils/format';
import dayjs from 'dayjs';

const PriceHistoryModal = ({
  visible,
  productName,
  priceHistory,
  onClose,
}) => {
  const columns = [
    {
      title: 'Thời gian',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 150,
      render: (val) => dayjs(val).format('DD/MM/YYYY HH:mm'),
    },
    {
      title: 'Loại giá',
      dataIndex: 'price_type',
      key: 'price_type',
      width: 100,
      render: (type) => (
        <Tag color={type === 'cost' ? 'blue' : 'green'}>
          {type === 'cost' ? 'Giá vốn' : 'Giá bán'}
        </Tag>
      ),
    },
    {
      title: 'Giá cũ',
      dataIndex: 'old_price',
      key: 'old_price',
      width: 120,
      align: 'right',
      render: (val) => val ? formatCurrency(val) : '-',
    },
    {
      title: 'Giá mới',
      dataIndex: 'new_price',
      key: 'new_price',
      width: 120,
      align: 'right',
      render: (val) => formatCurrency(val),
    },
    {
      title: 'Thay đổi',
      key: 'change',
      width: 120,
      align: 'right',
      render: (_, record) => {
        if (!record.old_price) return '-';
        const change = record.new_price - record.old_price;
        const percent = ((change / record.old_price) * 100).toFixed(1);
        const color = change > 0 ? 'red' : change < 0 ? 'green' : 'gray';
        return (
          <span style={{ color }}>
            {change > 0 ? '+' : ''}{formatCurrency(change)}
            <br />
            ({change > 0 ? '+' : ''}{percent}%)
          </span>
        );
      },
    },
    {
      title: 'Lý do',
      dataIndex: 'change_reason',
      key: 'change_reason',
      width: 120,
    },
    {
      title: 'Tham chiếu',
      dataIndex: 'reference_number',
      key: 'reference_number',
      width: 100,
      render: (val) => val || '-',
    },
    {
      title: 'Người thay đổi',
      dataIndex: 'changed_by_name',
      key: 'changed_by_name',
      width: 120,
    },
  ];

  return (
    <Modal
      title={`Lịch sử giá - ${productName}`}
      open={visible}
      onCancel={onClose}
      width={900}
      centered
      footer={[
        <Button key="close" onClick={onClose}>
          Đóng
        </Button>
      ]}
    >
      <Table
        dataSource={priceHistory}
        rowKey="id"
        pagination={false}
        size="small"
        columns={columns}
      />
    </Modal>
  );
};

export default PriceHistoryModal;

