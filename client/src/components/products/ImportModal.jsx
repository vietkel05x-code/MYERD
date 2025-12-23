import React from 'react';
import { Modal, Space, Alert, Upload, Button } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { LABELS } from '../../pages/Products/products.constants';

const ImportModal = ({
  visible,
  onClose,
  onImport,
  onDownloadTemplate,
}) => {
  return (
    <Modal
      title={LABELS.IMPORT_TITLE}
      open={visible}
      onCancel={onClose}
      footer={[
        <Button key="template" onClick={onDownloadTemplate}>
          {LABELS.DOWNLOAD_TEMPLATE}
        </Button>,
        <Button key="close" onClick={onClose}>
          Đóng
        </Button>
      ]}
    >
      <Space direction="vertical" style={{ width: '100%' }}>
        <Alert
          message={LABELS.IMPORT_INSTRUCTIONS}
          description={
            <ul style={{ marginBottom: 0, paddingLeft: 20 }}>
              <li>Tải file mẫu để xem cấu trúc dữ liệu</li>
              <li>Các cột có dấu (*) là bắt buộc</li>
              <li>Danh mục phải tồn tại trong hệ thống</li>
              <li>Mã SKU không được trùng lặp</li>
            </ul>
          }
          type="info"
          showIcon
        />
        <Upload
          beforeUpload={onImport}
          accept=".xlsx,.xls"
          showUploadList={false}
        >
          <Button icon={<UploadOutlined />} block size="large" type="primary">
            {LABELS.SELECT_EXCEL_FILE}
          </Button>
        </Upload>
      </Space>
    </Modal>
  );
};

export default ImportModal;

