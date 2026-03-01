import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import './AdminDashboard.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('categories');
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeTab === 'categories') {
      axios.get(`${API_URL}/categories`).then((res) => setCategories(res.data)).catch(console.error).finally(() => setLoading(false));
    } else if (activeTab === 'users') {
      axios.get(`${API_URL}/users`).then((res) => setUsers(res.data)).catch(console.error).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [activeTab]);

  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <Link to="/admin/docs" className="admin-docs-link">
          View Documentation
        </Link>
      </div>

      <nav className="admin-tabs">
        {['categories', 'users', 'settings'].map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? 'active' : ''}
            onClick={() => setActiveTab(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </nav>

      <div className="admin-content">
        {activeTab === 'categories' && (
          <CategoriesTab categories={categories} setCategories={setCategories} loading={loading} />
        )}
        {activeTab === 'users' && (
          <UsersTab users={users} setUsers={setUsers} loading={loading} />
        )}
        {activeTab === 'settings' && (
          <div className="admin-settings">
            <p>Clinic settings, business hours, and system preferences will be configured here.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function CategoriesTab({ categories, setCategories, loading }) {
  const [editing, setEditing] = useState(null);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#3B82F6');
  const [newCapacity, setNewCapacity] = useState('');
  const [newDuration, setNewDuration] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/categories`, {
        name: newName,
        color: newColor,
        capacity_limit: newCapacity ? parseInt(newCapacity) : null,
        default_duration_minutes: newDuration ? parseInt(newDuration) : null,
        description: newDescription || null,
      });
      setCategories((c) => [...c, res.data]);
      setNewName('');
      setNewColor('#3B82F6');
      setNewCapacity('');
      setNewDuration('');
      setNewDescription('');
      setShowAdd(false);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to add category');
    }
  };

  const handleUpdateColor = async (id, color) => {
    try {
      const res = await axios.patch(`${API_URL}/categories/${id}`, { color });
      setCategories((c) => c.map((x) => (x.id === id ? { ...x, color } : x)));
    } catch (err) {
      alert('Failed to update color');
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div className="admin-categories">
      <div className="admin-section-header">
        <h2>Appointment Categories</h2>
        <button onClick={() => setShowAdd(!showAdd)}>{showAdd ? 'Cancel' : '+ Add Category'}</button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="admin-form admin-form-categories">
          <input placeholder="Category name" value={newName} onChange={(e) => setNewName(e.target.value)} required />
          <input type="color" value={newColor} onChange={(e) => setNewColor(e.target.value)} title="Color" />
          <input type="number" placeholder="Capacity limit (optional)" value={newCapacity} onChange={(e) => setNewCapacity(e.target.value)} min={0} />
          <input type="number" placeholder="Default duration (min)" value={newDuration} onChange={(e) => setNewDuration(e.target.value)} min={1} />
          <input placeholder="Description (optional)" value={newDescription} onChange={(e) => setNewDescription(e.target.value)} />
          <button type="submit">Add</button>
        </form>
      )}

      <div className="categories-list">
        {categories.map((cat) => (
          <div key={cat.id} className="category-item">
            <input
              type="color"
              value={cat.color}
              onChange={(e) => handleUpdateColor(cat.id, e.target.value)}
              className="category-color-picker"
              title="Change color"
            />
            <span className="category-name">{cat.name}</span>
            {cat.capacity_limit && <span className="category-capacity">Max {cat.capacity_limit}</span>}
            {cat.default_duration_minutes && <span className="category-duration">{cat.default_duration_minutes} min</span>}
            {cat.description && <span className="category-desc" title={cat.description}>{cat.description}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

function UsersTab({ users, setUsers, loading }) {
  if (loading) return <p>Loading...</p>;

  return (
    <div className="admin-users">
      <h2>User Management</h2>
      <div className="users-table-wrap">
        <table className="users-table">
          <thead>
            <tr>
              <th>Username</th>
              <th>Email</th>
              <th>Telephone</th>
              <th>Admin</th>
              <th>Active</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.username}</td>
                <td>{u.email}</td>
                <td>{u.telephone || '—'}</td>
                <td>{u.admin ? 'Yes' : 'No'}</td>
                <td>{u.active !== false ? 'Yes' : 'No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
