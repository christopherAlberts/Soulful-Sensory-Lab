import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import TodoForm from '../components/TodoForm';
import { useSettings } from '../context/SettingsContext';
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
    } else if (activeTab === 'todos') {
      axios.get(`${API_URL}/users`).then((res) => setUsers(res.data)).catch(() => {}).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [activeTab]);

  return (
    <div className={`admin-dashboard ${activeTab === 'todos' ? 'admin-dashboard-todos' : ''}`}>
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <Link to="/admin/docs" className="admin-docs-link">
          View Documentation
        </Link>
      </div>

      <nav className="admin-tabs">
        {['categories', 'users', 'todos', 'settings'].map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? 'active' : ''}
            onClick={() => setActiveTab(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </nav>

      <div className={`admin-content ${activeTab === 'todos' ? 'admin-content-todos' : ''}`}>
        {activeTab === 'categories' && (
          <CategoriesTab categories={categories} setCategories={setCategories} loading={loading} />
        )}
        {activeTab === 'users' && (
          <UsersTab users={users} setUsers={setUsers} loading={loading} />
        )}
        {activeTab === 'todos' && (
          <TodosTab />
        )}
        {activeTab === 'settings' && (
          <SettingsTab />
        )}
      </div>
    </div>
  );
}

function SettingsTab() {
  const { get, updateSetting } = useSettings();
  const showWeekends = get('calendar_show_weekends');
  const showTimeInAppointmentForm = get('appointment_show_time');
  const showDateInAppointmentForm = get('appointment_show_date');

  const handleShowWeekendsChange = (e) => {
    updateSetting('calendar_show_weekends', e.target.checked).catch(() => {});
  };

  const handleShowTimeInAppointmentFormChange = (e) => {
    updateSetting('appointment_show_time', e.target.checked).catch(() => {});
  };

  const handleShowDateInAppointmentFormChange = (e) => {
    updateSetting('appointment_show_date', e.target.checked).catch(() => {});
  };

  return (
    <div className="admin-settings">
      <h2>Calendar Settings</h2>
      <div className="admin-settings-row">
        <label className="admin-settings-toggle">
          <input
            type="checkbox"
            checked={showWeekends}
            onChange={handleShowWeekendsChange}
          />
          <span>Show weekends on calendar</span>
        </label>
        <p className="admin-settings-hint">When off, week and month views show Monday–Friday only.</p>
      </div>
      <h3 className="admin-settings-subheading">New Appointment Form</h3>
      <div className="admin-settings-row">
        <label className="admin-settings-toggle">
          <input
            type="checkbox"
            checked={showDateInAppointmentForm}
            onChange={handleShowDateInAppointmentFormChange}
          />
          <span>Show date in new appointment form</span>
        </label>
        <p className="admin-settings-hint">When off, the date is hidden (auto-set to today).</p>
      </div>
      <div className="admin-settings-row">
        <label className="admin-settings-toggle">
          <input
            type="checkbox"
            checked={showTimeInAppointmentForm}
            onChange={handleShowTimeInAppointmentFormChange}
          />
          <span>Show time in new appointment form</span>
        </label>
        <p className="admin-settings-hint">When off, the time is hidden (auto-set to now).</p>
      </div>
    </div>
  );
}

function CategoriesTab({ categories, setCategories, loading }) {
  const [editingCategory, setEditingCategory] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', color: '#3B82F6', capacity_limit: '', default_duration_minutes: '', description: '' });
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#3B82F6');
  const [newCapacity, setNewCapacity] = useState('');
  const [newDuration, setNewDuration] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    if (editingCategory) {
      setEditForm({
        name: editingCategory.name || '',
        color: editingCategory.color || '#3B82F6',
        capacity_limit: editingCategory.capacity_limit ?? '',
        default_duration_minutes: editingCategory.default_duration_minutes ?? '',
        description: editingCategory.description || '',
      });
    }
  }, [editingCategory?.id]);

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

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!editingCategory) return;
    try {
      const res = await axios.patch(`${API_URL}/categories/${editingCategory.id}`, {
        name: editForm.name,
        color: editForm.color,
        capacity_limit: editForm.capacity_limit ? parseInt(editForm.capacity_limit) : null,
        default_duration_minutes: editForm.default_duration_minutes ? parseInt(editForm.default_duration_minutes) : null,
        description: editForm.description || null,
      });
      setCategories((c) => c.map((x) => (x.id === res.data.id ? { ...x, ...res.data } : x)));
      setEditingCategory(null);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update category');
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!confirm(`Delete category "${cat.name}"? This will fail if any appointments use it.`)) return;
    try {
      await axios.delete(`${API_URL}/categories/${cat.id}`);
      setCategories((c) => c.filter((x) => x.id !== cat.id));
      if (editingCategory?.id === cat.id) setEditingCategory(null);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete category');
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
            <button type="button" className="category-edit-btn" onClick={() => setEditingCategory(cat)}>Edit</button>
          </div>
        ))}
      </div>

      {editingCategory && (
        <div className="category-edit-overlay" onClick={() => setEditingCategory(null)}>
          <div className="category-edit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="category-edit-modal-header">
              <h3>Edit Category</h3>
              <button type="button" className="category-edit-close" onClick={() => setEditingCategory(null)}>×</button>
            </div>
            <form onSubmit={handleSaveCategory} className="category-edit-form">
              <div className="category-edit-row">
                <label>Name</label>
                <input
                  value={editForm.name}
                  onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Category name"
                  required
                />
              </div>
              <div className="category-edit-row">
                <label>Color</label>
                <input
                  type="color"
                  value={editForm.color}
                  onChange={(e) => setEditForm((f) => ({ ...f, color: e.target.value }))}
                  className="category-color-picker"
                  title="Color"
                />
              </div>
              <div className="category-edit-row">
                <label>Capacity limit</label>
                <input
                  type="number"
                  value={editForm.capacity_limit}
                  onChange={(e) => setEditForm((f) => ({ ...f, capacity_limit: e.target.value }))}
                  placeholder="Optional"
                  min={0}
                />
              </div>
              <div className="category-edit-row">
                <label>Default duration (min)</label>
                <input
                  type="number"
                  value={editForm.default_duration_minutes}
                  onChange={(e) => setEditForm((f) => ({ ...f, default_duration_minutes: e.target.value }))}
                  placeholder="Optional"
                  min={1}
                />
              </div>
              <div className="category-edit-row">
                <label>Description</label>
                <input
                  value={editForm.description}
                  onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Optional"
                />
              </div>
              <div className="category-edit-actions">
                <button type="button" className="category-delete-btn" onClick={() => handleDeleteCategory(editingCategory)}>
                  Delete
                </button>
                <button type="button" onClick={() => setEditingCategory(null)}>Cancel</button>
                <button type="submit">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function UsersTab({ users, setUsers, loading }) {
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({ email: '', telephone: '', admin: false, active: true });

  useEffect(() => {
    if (editingUser) {
      setForm({
        email: editingUser.email || '',
        telephone: editingUser.telephone || '',
        admin: !!editingUser.admin,
        active: editingUser.active !== false,
      });
    }
  }, [editingUser?.id]);

  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const res = await axios.patch(`${API_URL}/users/${editingUser.id}`, form);
      setUsers((prev) => prev.map((u) => (u.id === res.data.id ? { ...u, ...res.data } : u)));
      setEditingUser(null);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update user');
    }
  };

  const handleDeleteUser = async () => {
    if (!editingUser || !confirm(`Delete user "${editingUser.username}"? This cannot be undone.`)) return;
    try {
      await axios.delete(`${API_URL}/users/${editingUser.id}`);
      setUsers((prev) => prev.filter((u) => u.id !== editingUser.id));
      setEditingUser(null);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete user');
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div className="admin-users">
      <h2>User Management</h2>
      <div className="users-list">
        {users.map((u) => (
          <div key={u.id} className="user-card">
            <div className="user-card-main">
              <span className="user-card-username">{u.username}</span>
              <span className="user-card-email">{u.email}</span>
              <span className="user-card-telephone">{u.telephone || '—'}</span>
              <span className="user-card-badges">
                {u.admin && <span className="user-badge admin">Admin</span>}
                {u.active !== false ? <span className="user-badge active">Active</span> : <span className="user-badge inactive">Inactive</span>}
              </span>
            </div>
            <button type="button" className="user-edit-btn" onClick={() => setEditingUser(u)}>Edit</button>
          </div>
        ))}
      </div>

      {editingUser && (
        <div className="user-edit-overlay" onClick={() => setEditingUser(null)}>
          <div className="user-edit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="user-edit-modal-header">
              <h3>Edit User</h3>
              <button type="button" className="user-edit-close" onClick={() => setEditingUser(null)}>×</button>
            </div>
            <form onSubmit={handleSaveUser} className="user-edit-form">
              <div className="user-edit-field">
                <label>Username</label>
                <span className="user-edit-value">{editingUser.username}</span>
              </div>
              <div className="user-edit-field">
                <label>Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
              </div>
              <div className="user-edit-field">
                <label>Telephone</label>
                <input type="tel" value={form.telephone} onChange={(e) => setForm((f) => ({ ...f, telephone: e.target.value }))} />
              </div>
              <div className="user-edit-field user-edit-checkboxes">
                <label>
                  <input type="checkbox" checked={form.admin} onChange={(e) => setForm((f) => ({ ...f, admin: e.target.checked }))} />
                  Admin
                </label>
                <label>
                  <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />
                  Active
                </label>
              </div>
              <div className="user-edit-actions">
                <button type="button" className="user-edit-delete" onClick={handleDeleteUser}>
                  Delete
                </button>
                <button type="button" onClick={() => setEditingUser(null)}>Cancel</button>
                <button type="submit">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function TodosTab() {
  const [todos, setTodos] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTodo, setEditingTodo] = useState(null);

  const fetchTodos = () => {
    axios.get(`${API_URL}/todos`)
      .then((res) => setTodos(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTodos();
    axios.get(`${API_URL}/users`).then((res) => setAdminUsers(res.data.filter((u) => u.admin))).catch(() => {});
  }, []);

  const handleSave = async (data) => {
    try {
      if (editingTodo) {
        await axios.patch(`${API_URL}/todos/${editingTodo.id}`, data);
      } else {
        await axios.post(`${API_URL}/todos`, data);
      }
      setShowForm(false);
      setEditingTodo(null);
      fetchTodos();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save');
    }
  };

  const handleStatusChange = async (todo, newStatus) => {
    try {
      await axios.patch(`${API_URL}/todos/${todo.id}/status`, { status: newStatus });
      fetchTodos();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update');
    }
  };

  const handleDelete = async (todo) => {
    if (!confirm(`Delete #${todo.todo_number}?`)) return;
    try {
      await axios.delete(`${API_URL}/todos/${todo.id}`);
      setShowForm(false);
      setEditingTodo(null);
      fetchTodos();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete');
    }
  };

  const columns = ['assigned', 'pending', 'rejected', 'completed', 'resolved'];
  const topColumns = ['assigned', 'pending', 'rejected', 'completed'];
  const resolvedColumn = 'resolved';

  if (loading) return <p>Loading...</p>;

  return (
    <div className="admin-todos">
      <div className="admin-section-header">
        <h2>Todo</h2>
        <button onClick={() => { setEditingTodo(null); setShowForm(true); }}>+ New Task</button>
      </div>

      <div className="kanban-board">
        <div className="kanban-row-top">
          {topColumns.map((status) => {
            const colTodos = todos.filter((t) => t.status === status);
            return (
              <div key={status} className="kanban-column" data-status={status}>
                <div className="kanban-column-header">
                  <span className="kanban-column-title">{status.charAt(0).toUpperCase() + status.slice(1)}</span>
                  <span className="kanban-column-count">{colTodos.length}</span>
                </div>
                <div className="kanban-column-cards">
                  {colTodos.length === 0 && (
                    <div className="kanban-empty">No items</div>
                  )}
                  {colTodos.map((todo) => (
                    <TodoCard
                      key={todo.id}
                      todo={todo}
                      onEdit={() => { setEditingTodo(todo); setShowForm(true); }}
                      onStatusChange={(s) => handleStatusChange(todo, s)}
                      onDelete={() => handleDelete(todo)}
                      columns={columns}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="kanban-row-bottom">
          {(() => {
            const colTodos = todos.filter((t) => t.status === resolvedColumn);
            return (
              <div key={resolvedColumn} className="kanban-column kanban-column-resolved" data-status={resolvedColumn}>
                <div className="kanban-column-header">
                  <span className="kanban-column-title">Resolved</span>
                  <span className="kanban-column-count">{colTodos.length}</span>
                </div>
                <div className="kanban-column-cards">
                  {colTodos.length === 0 && (
                    <div className="kanban-empty">No items</div>
                  )}
                  {colTodos.map((todo) => (
                    <TodoCard
                      key={todo.id}
                      todo={todo}
                      onEdit={() => { setEditingTodo(todo); setShowForm(true); }}
                      onStatusChange={(s) => handleStatusChange(todo, s)}
                      onDelete={() => handleDelete(todo)}
                      columns={columns}
                    />
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {showForm && (
        <TodoForm
          todo={editingTodo}
          adminUsers={adminUsers}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditingTodo(null); }}
          onDelete={editingTodo ? () => handleDelete(editingTodo) : undefined}
        />
      )}
    </div>
  );
}

function TodoCard({ todo, onEdit, onStatusChange, onDelete, columns }) {
  let tags = [];
  try {
    tags = Array.isArray(todo.tags) ? todo.tags : (todo.tags ? JSON.parse(todo.tags) : []);
  } catch { tags = []; }

  return (
    <div className="todo-card" onClick={onEdit}>
      <div className="todo-card-header">
        <span className="todo-card-number">#{todo.todo_number}</span>
        <span className={`todo-card-priority todo-priority-${todo.priority || 'medium'}`}>
          {todo.priority || 'medium'}
        </span>
      </div>
      <div className="todo-card-name">{todo.name}</div>
      {todo.description && (
        <div className="todo-card-desc">{todo.description.slice(0, 80)}{todo.description.length > 80 ? '…' : ''}</div>
      )}
      {todo.assigned_to_username && (
        <div className="todo-card-assignee">→ {todo.assigned_to_username}</div>
      )}
      {tags.length > 0 && (
        <div className="todo-card-tags">
          {tags.slice(0, 3).map((t, i) => (
            <span key={i} className="todo-tag">{t}</span>
          ))}
          {tags.length > 3 && <span className="todo-tag-more">+{tags.length - 3}</span>}
        </div>
      )}
      <div className="todo-card-actions">
        <select
          value={todo.status}
          onChange={(e) => { e.stopPropagation(); onStatusChange(e.target.value); }}
          onClick={(e) => e.stopPropagation()}
        >
          {columns.map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
