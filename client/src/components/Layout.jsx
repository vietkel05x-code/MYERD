import React from 'react';
import { Layout as AntLayout, Menu, Button } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const { Header, Sider, Content } = AntLayout;

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const menuItems = [
    {
      key: '/pos',
      label: 'Bán hàng (POS)',
    },
    {
      key: '/sales',
      label: 'Đơn hàng',
    },
    {
      key: '/products',
      label: 'Sản phẩm',
    },
    {
      key: '/categories',
      label: 'Danh mục',
    },
    {
      key: '/inventory',
      label: 'Tồn kho',
    },
    {
      key: '/purchase-orders',
      label: 'Nhập hàng',
    },
    {
      key: '/suppliers',
      label: 'Nhà cung cấp',
    },
    {
      key: '/customers',
      label: 'Khách hàng',
    },
    {
      key: '/',
      label: 'Dashboard',
    },
    {
      key: '/reports',
      label: 'Báo cáo',
    },
    // {
    //   key: '/settings',
    //   label: 'Cài đặt',
    // },
  ];

  const handleMenuClick = (e) => {
    navigate(e.key);
  };

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Header style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        background: 'rgb(49, 120, 220)',
        padding: '0 24px'
      }}>
        <div style={{ flex: 1, display: 'flex', justifyContent: 'left' }}>
          <Menu
            mode="horizontal"
            selectedKeys={[location.pathname]}
            items={menuItems}
            onClick={handleMenuClick}
            style={{ background: 'transparent', border: 'none' }}
            theme="dark"
          />
        </div>
        <div className="logo" style={{ color: 'white', fontSize: 18, fontWeight: 700, letterSpacing: 0.2 }}>
          Cửa Hàng Điện Nước Yên Tĩnh
        </div>
      </Header>

      <Content style={{ padding: 24, minHeight: 280, background: '#f7f9fd' }}>
        {children}
      </Content>
    </AntLayout>
  );
};

export default Layout;
