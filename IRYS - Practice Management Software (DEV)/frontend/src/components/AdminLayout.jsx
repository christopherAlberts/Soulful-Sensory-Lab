import { Outlet, Link } from 'react-router-dom';
import './AdminLayout.css';

export default function AdminLayout() {
  return (
    <div className="admin-layout">
      <div className="admin-layout-nav">
        <Link to="/admin">Dashboard</Link>
        <Link to="/admin/docs">Documentation</Link>
      </div>
      <Outlet />
    </div>
  );
}
