import React, { useState, useEffect } from 'react';
import { Card, Tabs, DatePicker, Button, Table, Space, Statistic, Row, Col, Progress, Tag, Empty } from 'antd';
import { BarChartOutlined, DollarOutlined, ShoppingOutlined, RiseOutlined, FallOutlined, TrophyOutlined, CalendarOutlined } from '@ant-design/icons';
import { reportService } from '../services';
import dayjs from 'dayjs';
import { formatCurrency } from '../utils/format';

const { RangePicker } = DatePicker;

const Reports = () => {
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState([dayjs().subtract(30, 'days'), dayjs()]);
  const [revenueData, setRevenueData] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [profitData, setProfitData] = useState([]);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadRevenueReport = async () => {
    setLoading(true);
    try {
      const params = {
        startDate: dateRange[0]?.format('YYYY-MM-DD'),
        endDate: dateRange[1]?.format('YYYY-MM-DD'),
        groupBy: 'day'
      };
      const data = await reportService.getRevenue(params);
      setRevenueData(data);
    } catch (error) {
      console.error('Error loading revenue report:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTopProducts = async () => {
    setLoading(true);
    try {
      const params = {
        startDate: dateRange[0]?.format('YYYY-MM-DD'),
        endDate: dateRange[1]?.format('YYYY-MM-DD'),
        limit: 20
      };
      const data = await reportService.getTopProducts(params);
      setTopProducts(data);
    } catch (error) {
      console.error('Error loading top products:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const data = await reportService.getDashboard();
      setDashboard(data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadProfitReport = async () => {
    setLoading(true);
    try {
      const params = {
        startDate: dateRange[0]?.format('YYYY-MM-DD'),
        endDate: dateRange[1]?.format('YYYY-MM-DD')
      };
      const data = await reportService.getProfit(params);
      setProfitData(data);
    } catch (error) {
      console.error('Error loading profit report:', error);
    } finally {
      setLoading(false);
    }
  };

  const revenueColumns = [
    {
      title: 'Ngày',
      dataIndex: 'period',
      key: 'period',
      width: 120,
    },
    {
      title: 'Số đơn',
      dataIndex: 'total_orders',
      key: 'orders',
      width: 100,
      align: 'center',
    },
    {
      title: 'Doanh thu',
      dataIndex: 'total_revenue',
      key: 'revenue',
      width: 150,
      align: 'right',
      render: (val) => formatCurrency(parseFloat(val)),
    },
    {
      title: 'Đã thu',
      dataIndex: 'total_paid',
      key: 'paid',
      width: 150,
      align: 'right',
      render: (val) => formatCurrency(parseFloat(val)),
    },
    {
      title: 'Đơn đã thanh toán',
      dataIndex: 'paid_orders',
      key: 'paid_orders',
      width: 120,
      align: 'center',
    },
  ];

  const productColumns = [
    {
      title: 'STT',
      key: 'index',
      width: 60,
      align: 'center',
      render: (_, __, index) => index + 1,
    },
    {
      title: 'Mã SKU',
      dataIndex: 'sku',
      key: 'sku',
      width: 120,
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Số lượng bán',
      dataIndex: 'total_sold',
      key: 'sold',
      width: 120,
      align: 'center',
      render: (val, record) => `${val} ${record.unit}`,
    },
    {
      title: 'Doanh thu',
      dataIndex: 'total_revenue',
      key: 'revenue',
      width: 150,
      align: 'right',
      render: (val) => formatCurrency(parseFloat(val)),
    },
    {
      title: 'Số đơn',
      dataIndex: 'order_count',
      key: 'count',
      width: 100,
      align: 'center',
    },
  ];

  const totalRevenue = revenueData.reduce((sum, item) => sum + parseFloat(item.total_revenue || 0), 0);
  const totalPaid = revenueData.reduce((sum, item) => sum + parseFloat(item.total_paid || 0), 0);
  const totalOrders = revenueData.reduce((sum, item) => sum + parseInt(item.total_orders || 0), 0);

  const tabItems = [
    {
      key: 'dashboard',
      label: (
        <span>
          <BarChartOutlined /> Tổng quan
        </span>
      ),
      children: (
        <div>
          {dashboard ? (
            <>
              <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={6}>
                  <Card>
                    <Statistic
                      title="Doanh thu hôm nay"
                      value={dashboard.today_revenue || 0}
                      formatter={(value) => formatCurrency(value)}
                      prefix={<RiseOutlined style={{ color: '#52c41a' }} />}
                      valueStyle={{ color: '#52c41a' }}
                    />
                  </Card>
                </Col>
                <Col span={6}>
                  <Card>
                    <Statistic
                      title="Đơn hàng hôm nay"
                      value={dashboard.today_orders || 0}
                      suffix="đơn"
                      prefix={<ShoppingOutlined style={{ color: '#1890ff' }} />}
                      valueStyle={{ color: '#1890ff' }}
                    />
                  </Card>
                </Col>
                <Col span={6}>
                  <Card>
                    <Statistic
                      title="Doanh thu tháng"
                      value={dashboard.month_revenue || 0}
                      formatter={(value) => formatCurrency(value)}
                      valueStyle={{ color: '#722ed1' }}
                    />
                  </Card>
                </Col>
                <Col span={6}>
                  <Card>
                    <Statistic
                      title="Tồn kho thấp"
                      value={dashboard.low_stock_count || 0}
                      suffix="SP"
                      valueStyle={{ color: '#ff4d4f' }}
                    />
                  </Card>
                </Col>
              </Row>

              <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={12}>
                  <Card title={<><TrophyOutlined /> Top 5 sản phẩm bán chạy</>} size="small">
                    {dashboard.top_products?.length > 0 ? (
                      <Space direction="vertical" style={{ width: '100%' }}>
                        {dashboard.top_products.slice(0, 5).map((p, i) => (
                          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ flex: 1 }}>
                              <Tag color={i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : 'default'}>
                                #{i + 1}
                              </Tag>
                              <span>{p.name}</span>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div><strong>{p.total_sold || 0}</strong> đã bán</div>
                              <div style={{ fontSize: 12, color: '#999' }}>{formatCurrency(p.total_revenue || 0)}</div>
                            </div>
                          </div>
                        ))}
                      </Space>
                    ) : (
                      <Empty description="Chưa có dữ liệu" />
                    )}
                  </Card>
                </Col>
                <Col span={12}>
                  <Card title="Xu hướng 7 ngày" size="small">
                    {dashboard.weekly_trend?.length > 0 ? (
                      <Space direction="vertical" style={{ width: '100%' }}>
                        {dashboard.weekly_trend.map((day, i) => (
                          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ width: 100 }}>{dayjs(day.date).format('DD/MM/YYYY')}</span>
                            <Progress 
                              percent={Math.min(100, (day.revenue / 10000000) * 100)} 
                              showInfo={false}
                              style={{ flex: 1, marginLeft: 12, marginRight: 12 }}
                            />
                            <span style={{ width: 120, textAlign: 'right', fontWeight: 500 }}>
                              {formatCurrency(day.revenue)}
                            </span>
                          </div>
                        ))}
                      </Space>
                    ) : (
                      <Empty description="Chưa có dữ liệu" />
                    )}
                  </Card>
                </Col>
              </Row>
            </>
          ) : (
            <Empty description="Đang tải dữ liệu..." />
          )}
        </div>
      ),
    },
    {
      key: 'revenue',
      label: (
        <span>
          <DollarOutlined /> Doanh thu
        </span>
      ),
      children: (
        <div>
          <div style={{ marginBottom: 16, display: 'flex', gap: 16, alignItems: 'center' }}>
            <RangePicker
              value={dateRange}
              onChange={setDateRange}
              format="DD/MM/YYYY"
            />
            <Button type="primary" onClick={loadRevenueReport} loading={loading}>
              Xem báo cáo
            </Button>
          </div>

          {revenueData.length > 0 && (
            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="Tổng doanh thu"
                    value={totalRevenue}
                    precision={0}
                    suffix="đ"
                    valueStyle={{ color: '#3f8600' }}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="Đã thu"
                    value={totalPaid}
                    precision={0}
                    suffix="đ"
                    valueStyle={{ color: '#1890ff' }}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="Tổng đơn hàng"
                    value={totalOrders}
                    valueStyle={{ color: '#cf1322' }}
                  />
                </Card>
              </Col>
            </Row>
          )}

          <Table
            columns={revenueColumns}
            dataSource={revenueData}
            rowKey="period"
            loading={loading}
            pagination={{ pageSize: 20 }}
          />
        </div>
      ),
    },
    {
      key: 'products',
      label: (
        <span>
          <ShoppingOutlined /> Sản phẩm bán chạy
        </span>
      ),
      children: (
        <div>
          <div style={{ marginBottom: 16, display: 'flex', gap: 16, alignItems: 'center' }}>
            <RangePicker
              value={dateRange}
              onChange={setDateRange}
              format="DD/MM/YYYY"
            />
            <Button type="primary" onClick={loadTopProducts} loading={loading}>
              Xem báo cáo
            </Button>
          </div>

          <Table
            columns={productColumns}
            dataSource={topProducts}
            rowKey="id"
            loading={loading}
            pagination={{ pageSize: 20 }}
          />
        </div>
      ),
    },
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
        borderBottom: '1px solid #f0f0f0'
      }}>
        <h2 style={{ marginTop: 0, marginBottom: 12 }}>📊 Báo cáo</h2>
      </div>
      <div style={{ flex: 1, overflow: 'auto' }}>
        <Card>
          <Tabs items={tabItems} />
        </Card>
      </div>
    </div>
  );
};

export default Reports;
