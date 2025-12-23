import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Table, Spin, Tag, Button } from 'antd';
import { getImageUrl } from '../utils/api-config';
import { reportService, productService } from '../services';
import { formatCurrency } from '../utils/format';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsData, lowStockData] = await Promise.all([
        reportService.getDashboard(),
        productService.getLowStock()
      ]);
      setStats(statsData);
      setLowStockProducts(lowStockData);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { 
      title: 'Ảnh', 
      dataIndex: 'image_url',
      key: 'image',
      width: 60,
      render: (url) => url ? (
        <img src={getImageUrl(url)} alt="product" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 4 }} />
      ) : (
        <div style={{ width: 50, height: 50, backgroundColor: '#f0f0f0', borderRadius: 4 }} />
      )
    },
    { title: 'Mã SKU', dataIndex: 'sku', key: 'sku', width: 100 },
    { title: 'Tên sản phẩm', dataIndex: 'name', key: 'name', flex: 1 },
    { 
      title: 'Tồn kho', 
      dataIndex: 'stock_quantity', 
      key: 'stock',
      width: 100,
      render: (val, record) => (
        <span style={{ color: val <= record.stock_min ? '#c23b22' : '#0b1523', fontWeight: 'bold' }}>
          {val} {record.unit}
        </span>
      )
    },
    { 
      title: 'Tối thiểu', 
      dataIndex: 'stock_min', 
      key: 'min',
      width: 80
    },
    {
      title: 'Tình trạng',
      key: 'status',
      width: 100,
      render: (_, record) => {
        const percent = record.stock_quantity > 0 ? (record.stock_quantity / Math.max(record.stock_min, 1)) * 100 : 0;
        return (
          <Tag color={percent > 50 ? 'geekblue' : percent > 20 ? 'gold' : 'red'}>
            {percent > 50 ? 'Bình thường' : percent > 20 ? 'Thấp' : 'Rất thấp'}
          </Tag>
        );
      }
    }
  ];

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 50 }}><Spin size="large" /></div>;
  }

  return (
    <div>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 26, fontWeight: 700, color: '#0b1523' }}>Dashboard</h2>
          <p style={{ color: '#6b7785', marginTop: 4 }}>Tổng quan kinh doanh</p>
        </div>
        <Button type="primary" onClick={loadData} loading={loading}>
          Làm mới
        </Button>
      </div>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        {[{
          title: 'Doanh thu hôm nay',
          value: stats?.todaySales?.total_revenue || 0,
          formatter: (value) => formatCurrency(value),
          isCurrency: true,
          note: `${stats?.todaySales?.total_orders || 0} đơn hàng`
        }, {
          title: 'Đã thu',
          value: stats?.todaySales?.total_paid || 0,
          formatter: (value) => formatCurrency(value),
          isCurrency: true,
          note: 'Thanh toán hôm nay'
        }, {
          title: 'Còn phải thu',
          value: (stats?.todaySales?.total_revenue || 0) - (stats?.todaySales?.total_paid || 0),
          formatter: (value) => formatCurrency(value),
          isCurrency: true,
          note: 'Công nợ trong ngày'
        }, {
          title: 'Khách hàng',
          value: stats?.customers?.total_customers || 0,
          isCurrency: false,
          note: 'Tổng số khách'
        }].map((item) => (
          <Col xs={24} sm={12} lg={6} key={item.title}>
            <Card 
              hoverable
              style={{ 
                borderRadius: 12,
                border: '1px solid #e6eef0',
                background: '#ffffff'
              }}
            >
              <div style={{ color: '#6b7785', marginBottom: 4, fontSize: 13 }}>{item.title}</div>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#0b1523' }}>
                {item.isCurrency 
                  ? (item.formatter ? item.formatter(item.value) : formatCurrency(item.value)) + 'đ'
                  : item.value.toLocaleString('vi-VN')
                }
              </div>
              <div style={{ marginTop: 6, fontSize: 13, color: 'rgb(49, 120, 220)' }}>{item.note}</div>
            </Card>
          </Col>
        ))}
      </Row>

      <Card 
        title={<span style={{ fontWeight: 600, color: '#0b1523' }}>Sản phẩm sắp hết hàng</span>}
        style={{ marginTop: 24, borderRadius: 12 }}
        extra={
          <span style={{ fontSize: 12, color: '#6b7785' }}>
            {lowStockProducts.length} sản phẩm
          </span>
        }
      >
        {lowStockProducts.length > 0 ? (
          <Table
            columns={columns}
            dataSource={lowStockProducts}
            rowKey="id"
            pagination={{ pageSize: 8, hideOnSinglePage: true }}
            size="small"
          />
        ) : (
          <div style={{ textAlign: 'center', padding: 40, color: '#6b7785' }}>
            <p>Hiện chưa có sản phẩm nào sắp hết hàng.</p>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Dashboard;
