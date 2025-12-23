import React, { useState, useEffect } from 'react';
import { Modal, Table, Button, Space, Tag, message, Popconfirm } from 'antd';
import { ReloadOutlined, DeleteOutlined, CheckOutlined } from '@ant-design/icons';
import { salesService } from '../../services';
import { formatCurrency } from '../../utils/format';
import dayjs from 'dayjs';

const DraftOrdersModal = ({ visible, onClose, onLoadDraft, onDeleteDraft }) => {
  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadDrafts = async () => {
    setLoading(true);
    try {
      const data = await salesService.getDraftOrders();
      setDrafts(data);
    } catch (error) {
      console.error('Error loading drafts:', error);
      message.error('Lỗi tải danh sách đơn tạm');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible) {
      loadDrafts();
    }
  }, [visible]);

  const handleComplete = async (draft) => {
    try {
      await salesService.completeDraftOrder(draft.id, {
        paymentMethod: draft.payment_method || 'cash',
        paidAmount: draft.total_amount,
      });
      message.success('Đã hoàn thành đơn hàng');
      loadDrafts();
      onClose();
    } catch (error) {
      console.error('Error completing draft:', error);
      message.error(error.response?.data?.message || 'Lỗi hoàn thành đơn hàng');
    }
  };

  const handleDelete = async (draft) => {
    try {
      await salesService.deleteDraftOrder(draft.id);
      message.success('Đã xóa đơn tạm');
      loadDrafts();
      if (onDeleteDraft) {
        onDeleteDraft(draft.id);
      }
    } catch (error) {
      console.error('Error deleting draft:', error);
      message.error('Lỗi xóa đơn tạm');
    }
  };

  const columns = [
    {
      title: 'Mã đơn',
      dataIndex: 'invoice_number',
      key: 'invoice_number',
      width: 120,
    },
    {
      title: 'Khách hàng',
      dataIndex: 'customer_name',
      key: 'customer_name',
      render: (text) => text || 'Khách lẻ',
    },
    {
      title: 'Số lượng',
      key: 'items_count',
      width: 100,
      render: (_, record) => record.items?.length || 0,
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'total_amount',
      key: 'total_amount',
      width: 120,
      align: 'right',
      render: (amount) => formatCurrency(amount),
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 150,
      render: (date) => dayjs(date).format('DD/MM/YYYY HH:mm'),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 200,
      render: (_, record) => (
        <Space>
          {/* <Button
            type="primary"
            size="small"
            icon={<CheckOutlined />}
            onClick={() => handleComplete(record)}
          >
            Hoàn thành
          </Button> */}
          <Button
            size="small"
            style={{ width: '100px' }}
            type="primary"
            onClick={() => {
              if (onLoadDraft) {
                onLoadDraft(record.id);
                onClose();
              }
            }}
          >
            Mở
          </Button>
          <Popconfirm
            title="Xác nhận xóa đơn tạm?"
            onConfirm={() => handleDelete(record)}
            okText="Xóa"
            cancelText="Hủy"
          >
            <Button
              danger
              size="small"
              icon={<DeleteOutlined />}
            >
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Modal
      title="Đơn tạm"
      open={visible}
      onCancel={onClose}
      footer={[
        <Button key="reload" icon={<ReloadOutlined />} onClick={loadDrafts} loading={loading}>
          Làm mới
        </Button>,
        <Button key="close" onClick={onClose}>
          Đóng
        </Button>,
      ]}
      width={900}
    >
      <Table
        columns={columns}
        dataSource={drafts}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 10 }}
        size="small"
      />
    </Modal>
  );
};

export default DraftOrdersModal;

