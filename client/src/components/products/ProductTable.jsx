import React, { useMemo } from 'react';
import { Table, Image, Tag, Space, Badge } from 'antd';
import { formatCurrency } from '../../utils/format';
import { getImageUrl } from '../../utils/api-config';
import ProductActions from './ProductActions';

const ProductTable = ({
  products,
  loading,
  searchText,
  onManageVariants,
  onViewPriceHistory,
  onEdit,
  onDelete,
}) => {
  const columns = useMemo(() => [
    {
      title: 'Ảnh',
      dataIndex: 'image_url',
      key: 'image',
      width: 80,
      render: (url) => url ? (
        <Image src={getImageUrl(url)} width={60} height={60} style={{ objectFit: 'cover' }} />
      ) : (
        <div style={{ width: 60, height: 60, backgroundColor: '#f0f0f0', borderRadius: 4 }} />
      )
    },
    { title: 'Mã SKU', dataIndex: 'sku', key: 'sku', width: 150 },
    {
      title: 'Barcode',
      dataIndex: 'barcode',
      key: 'barcode',
      width: 140,
      render: (barcode) => barcode ? <Tag color="blue">{barcode}</Tag> : '-'
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <Space direction="vertical" size={2}>
          <Space>
            <span style={{ fontWeight: 600 }}>{text}</span>
            {record.has_variants && (
              <Badge count="Biến thể" style={{ backgroundColor: '#52c41a' }} />
            )}
          </Space>
          {record.description && <span style={{ color: '#6b7785', fontSize: 12 }}>{record.description}</span>}
        </Space>
      )
    },
    {
      title: 'Danh mục',
      dataIndex: 'category_name',
      key: 'category',
      width: 140,
      render: (text) => text ? <Tag color="cyan">{text}</Tag> : <span style={{ color: '#999' }}>Chưa phân loại</span>
    },
    {
      title: 'Giá bán',
      dataIndex: 'price_sell',
      key: 'price_sell',
      width: 150,
      align: 'right',
      render: (val) => formatCurrency(val)
    },
    {
      title: 'Tồn kho',
      dataIndex: 'stock_quantity',
      key: 'stock',
      width: 110,
      render: (val, record) => `${val || 0} ${record.unit || ''}`
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 240,
      render: (_, record) => (
        <ProductActions
          record={record}
          onManageVariants={onManageVariants}
          onViewPriceHistory={onViewPriceHistory}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )
    }
  ], [onManageVariants, onViewPriceHistory, onEdit, onDelete]);

  return (
    <Table
      columns={columns}
      dataSource={products}
      rowKey="id"
      loading={loading}
      pagination={{ pageSize: 50, hideOnSinglePage: false }}
      locale={{ emptyText: searchText ? 'Không tìm thấy sản phẩm' : 'Danh sách sản phẩm trống' }}
      sticky={{ offsetHeader: 0 }}
    />
  );
};

export default ProductTable;

