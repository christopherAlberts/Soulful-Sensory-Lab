import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './SuperAdminControl.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';

export default function SuperAdminControl() {
  const [calendars, setCalendars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
  });
  const [showAddUserForm, setShowAddUserForm] = useState(false);
  const [addUserCalendar, setAddUserCalendar] = useState(null);
  const [addUserForm, setAddUserForm] = useState({
    password: '',
    passwordConfirm: '',
    email: '',
    telephone: '',
    title: '',
    first_name: '',
    last_name: '',
    role: 'admin',
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [expandedCalendars, setExpandedCalendars] = useState(new Set());
  const [editingUser, setEditingUser] = useState(null);
  const [editUserForm, setEditUserForm] = useState({
    email: '',
    title: '',
    first_name: '',
    last_name: '',
    telephone: '',
    role: 'admin',
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const toggleCalendarUsers = (calId) => {
    setExpandedCalendars((prev) => {
      const next = new Set(prev);
      if (next.has(calId)) next.delete(calId);
      else next.add(calId);
      return next;
    });
  };

  const getToken = () => localStorage.getItem('irys_superadmin_token');

  const refreshCalendars = () => {
    return axios.get(`${API_URL}/superadmin/calendars`)
      .then((res) => setCalendars(res.data))
      .catch((err) => {
        if (err.response?.status === 401) navigate('/superadmin');
      });
  };

  useEffect(() => {
    const token = getToken();
    if (!token) {
      navigate('/superadmin');
      return;
    }
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    refreshCalendars().finally(() => setLoading(false));
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('irys_superadmin_token');
    delete axios.defaults.headers.common['Authorization'];
    navigate('/superadmin');
  };

  const handleCreateCalendar = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError('Calendar name is required');
      return;
    }
    try {
      const { data } = await axios.post(`${API_URL}/superadmin/calendars`, {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
      });
      setCalendars((c) => [...c, { ...data, users: [] }].sort((a, b) => a.name.localeCompare(b.name)));
      setShowCreateForm(false);
      setForm({ name: '', description: '' });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create calendar');
    }
  };

  const openAddUserForm = (calendar) => {
    setAddUserCalendar(calendar);
    setAddUserForm({ password: '', passwordConfirm: '', email: '', telephone: '', title: '', first_name: '', last_name: '', role: 'admin' });
    setShowAddUserForm(true);
    setError('');
  };

  const openEditUserForm = (calendar, user) => {
    setEditingUser({ calendar, user });
    setEditUserForm({
      email: user.email,
      title: user.title || '',
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      telephone: user.telephone || '',
      role: user.role,
    });
    setError('');
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setError('');
    try {
      await axios.patch(
        `${API_URL}/superadmin/calendars/${editingUser.calendar.id}/users/${editingUser.user.id}`,
        {
          email: editUserForm.email.trim(),
          title: editUserForm.title.trim() || undefined,
          first_name: editUserForm.first_name.trim() || undefined,
          last_name: editUserForm.last_name.trim() || undefined,
          telephone: editUserForm.telephone.trim() || undefined,
          role: editUserForm.role,
        }
      );
      setEditingUser(null);
      refreshCalendars();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update user');
    }
  };

  const handleRemoveUser = async (calendar, user) => {
    if (!confirm(`Remove ${user.first_name || user.email} from ${calendar.name}?`)) return;
    setError('');
    try {
      await axios.delete(`${API_URL}/superadmin/calendars/${calendar.id}/users/${user.id}`);
      setEditingUser(null);
      refreshCalendars();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to remove user');
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setError('');
    if (!addUserForm.email.trim()) {
      setError('Email is required');
      return;
    }
    if (addUserForm.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (addUserForm.password !== addUserForm.passwordConfirm) {
      setError('Passwords do not match');
      return;
    }
    try {
      await axios.post(`${API_URL}/superadmin/calendars/${addUserCalendar.id}/users`, {
        password: addUserForm.password,
        email: addUserForm.email.trim(),
        telephone: addUserForm.telephone.trim() || undefined,
        title: addUserForm.title.trim() || undefined,
        first_name: addUserForm.first_name.trim() || undefined,
        last_name: addUserForm.last_name.trim() || undefined,
        role: addUserForm.role,
      });
      setShowAddUserForm(false);
      setAddUserCalendar(null);
      refreshCalendars();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add user');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('New passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }
    try {
      await axios.post(`${API_URL}/superadmin/change-password`, {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setShowPasswordForm(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to change password');
    }
  };

  if (loading) return <div className="superadmin-loading">Loading...</div>;

  return (
    <div className="superadmin-control">
      <header className="superadmin-header">
        <h1>Super Admin Control</h1>
        <div className="superadmin-header-actions">
          <button onClick={() => setShowPasswordForm(true)}>Change Password</button>
          <Link to="/login">Back to Login</Link>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <section className="superadmin-section">
        <div className="superadmin-section-header">
          <h2>Calendars (Companies)</h2>
          <button onClick={() => { setShowCreateForm(true); setError(''); }}>+ Create Calendar</button>
        </div>

        {error && <div className="superadmin-error">{error}</div>}

        {showCreateForm && (
          <div className="superadmin-form-card">
            <h3>Create New Calendar</h3>
            <form onSubmit={handleCreateCalendar}>
              <div className="superadmin-form-row">
                <label>Calendar name *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Acme Medical"
                  required
                />
              </div>
              <div className="superadmin-form-row">
                <label>Description</label>
                <input
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Optional"
                />
              </div>
              <div className="superadmin-form-actions">
                <button type="button" onClick={() => { setShowCreateForm(false); setError(''); }}>Cancel</button>
                <button type="submit">Create Calendar</button>
              </div>
            </form>
          </div>
        )}

        {showAddUserForm && addUserCalendar && (
          <div className="superadmin-overlay" onClick={() => { setShowAddUserForm(false); setAddUserCalendar(null); setError(''); }}>
            <div className="superadmin-modal superadmin-modal-add-user" onClick={(e) => e.stopPropagation()}>
              <h3>Add User to {addUserCalendar.name}</h3>
              <form onSubmit={handleAddUser} className="superadmin-modal-form">
                <div className="superadmin-modal-scroll">
                  <div className="superadmin-form-row">
                    <label>Email *</label>
                    <input
                      type="email"
                      value={addUserForm.email}
                      onChange={(e) => setAddUserForm((f) => ({ ...f, email: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="superadmin-form-row">
                    <label>Title</label>
                    <select value={addUserForm.title} onChange={(e) => setAddUserForm((f) => ({ ...f, title: e.target.value }))}>
                      <option value="">—</option>
                      <option value="Mr">Mr</option>
                      <option value="Mrs">Mrs</option>
                      <option value="Ms">Ms</option>
                      <option value="Dr">Dr</option>
                      <option value="Prof">Prof</option>
                    </select>
                  </div>
                  <div className="superadmin-form-row">
                    <label>First name</label>
                    <input value={addUserForm.first_name} onChange={(e) => setAddUserForm((f) => ({ ...f, first_name: e.target.value }))} placeholder="First name" />
                  </div>
                  <div className="superadmin-form-row">
                    <label>Surname</label>
                    <input value={addUserForm.last_name} onChange={(e) => setAddUserForm((f) => ({ ...f, last_name: e.target.value }))} placeholder="Surname" />
                  </div>
                  <div className="superadmin-form-row">
                    <label>Password *</label>
                    <input
                      type="password"
                      value={addUserForm.password}
                      onChange={(e) => setAddUserForm((f) => ({ ...f, password: e.target.value }))}
                      placeholder="Min 6 characters (for new users only)"
                      required
                      minLength={6}
                    />
                  </div>
                  <div className="superadmin-form-row">
                    <label>Confirm password *</label>
                    <input
                      type="password"
                      value={addUserForm.passwordConfirm}
                      onChange={(e) => setAddUserForm((f) => ({ ...f, passwordConfirm: e.target.value }))}
                      placeholder="Re-enter password"
                      required
                      minLength={6}
                    />
                  </div>
                  <div className="superadmin-form-row">
                    <label>Telephone</label>
                    <input
                      type="tel"
                      value={addUserForm.telephone}
                      onChange={(e) => setAddUserForm((f) => ({ ...f, telephone: e.target.value }))}
                      placeholder="Optional"
                    />
                  </div>
                  <div className="superadmin-form-row">
                    <label>Role</label>
                    <select
                      value={addUserForm.role}
                      onChange={(e) => setAddUserForm((f) => ({ ...f, role: e.target.value }))}
                    >
                      <option value="viewer">Viewer (read-only)</option>
                      <option value="editor">Editor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
                <div className="superadmin-form-actions">
                  <button type="button" onClick={() => { setShowAddUserForm(false); setAddUserCalendar(null); setError(''); }}>Cancel</button>
                  <button type="submit">Add User</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {editingUser && (
          <div className="superadmin-overlay" onClick={() => { setEditingUser(null); setError(''); }}>
            <div className="superadmin-modal superadmin-modal-add-user" onClick={(e) => e.stopPropagation()}>
              <h3>Edit User in {editingUser.calendar.name}</h3>
              {error && <div className="superadmin-error superadmin-modal-error">{error}</div>}
              <form onSubmit={handleEditUser} className="superadmin-modal-form">
                <div className="superadmin-modal-scroll">
                  <div className="superadmin-form-row">
                    <label>Email *</label>
                    <input
                      type="email"
                      value={editUserForm.email}
                      onChange={(e) => setEditUserForm((f) => ({ ...f, email: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="superadmin-form-row">
                    <label>Title</label>
                    <select value={editUserForm.title} onChange={(e) => setEditUserForm((f) => ({ ...f, title: e.target.value }))}>
                      <option value="">—</option>
                      <option value="Mr">Mr</option>
                      <option value="Mrs">Mrs</option>
                      <option value="Ms">Ms</option>
                      <option value="Dr">Dr</option>
                      <option value="Prof">Prof</option>
                    </select>
                  </div>
                  <div className="superadmin-form-row">
                    <label>First name</label>
                    <input value={editUserForm.first_name} onChange={(e) => setEditUserForm((f) => ({ ...f, first_name: e.target.value }))} placeholder="First name" />
                  </div>
                  <div className="superadmin-form-row">
                    <label>Surname</label>
                    <input value={editUserForm.last_name} onChange={(e) => setEditUserForm((f) => ({ ...f, last_name: e.target.value }))} placeholder="Surname" />
                  </div>
                  <div className="superadmin-form-row">
                    <label>Telephone</label>
                    <input
                      type="tel"
                      value={editUserForm.telephone}
                      onChange={(e) => setEditUserForm((f) => ({ ...f, telephone: e.target.value }))}
                      placeholder="Optional"
                    />
                  </div>
                  <div className="superadmin-form-row">
                    <label>Role</label>
                    <select
                      value={editUserForm.role}
                      onChange={(e) => setEditUserForm((f) => ({ ...f, role: e.target.value }))}
                    >
                      <option value="viewer">Viewer (read-only)</option>
                      <option value="editor">Editor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
                <div className="superadmin-form-actions">
                  <button type="button" onClick={() => { setEditingUser(null); setError(''); }}>Cancel</button>
                  <button type="submit">Save</button>
                  <button
                    type="button"
                    className="superadmin-edit-remove-btn"
                    onClick={() => handleRemoveUser(editingUser.calendar, editingUser.user)}
                  >
                    Remove from calendar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showPasswordForm && (
          <div className="superadmin-overlay" onClick={() => { setShowPasswordForm(false); setError(''); }}>
            <div className="superadmin-modal" onClick={(e) => e.stopPropagation()}>
              <h3>Change Super Admin Password</h3>
              <form onSubmit={handleChangePassword}>
                <div className="superadmin-form-row">
                  <label>Current password</label>
                  <input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm((f) => ({ ...f, currentPassword: e.target.value }))}
                    required
                  />
                </div>
                <div className="superadmin-form-row">
                  <label>New password</label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm((f) => ({ ...f, newPassword: e.target.value }))}
                    required
                    minLength={6}
                  />
                </div>
                <div className="superadmin-form-row">
                  <label>Confirm new password</label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                    required
                    minLength={6}
                  />
                </div>
                <div className="superadmin-form-actions">
                  <button type="button" onClick={() => { setShowPasswordForm(false); setError(''); }}>Cancel</button>
                  <button type="submit">Change Password</button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="superadmin-calendars-list">
          {calendars.length === 0 ? (
            <p className="superadmin-empty">No calendars yet. Create one to get started.</p>
          ) : (
            calendars.map((cal) => (
              <div key={cal.id} className="superadmin-calendar-card">
                <div className="superadmin-calendar-info">
                  <strong>{cal.name}</strong>
                  {cal.description && <span className="superadmin-calendar-desc">{cal.description}</span>}
                  {cal.users && cal.users.length > 0 && (
                    <div className="superadmin-calendar-users">
                      <button
                        type="button"
                        className="superadmin-users-toggle"
                        onClick={() => toggleCalendarUsers(cal.id)}
                        aria-expanded={expandedCalendars.has(cal.id)}
                      >
                        <span className="superadmin-users-toggle-text">
                          {cal.users.length} user{cal.users.length !== 1 ? 's' : ''}
                        </span>
                        <span className="superadmin-users-chevron">{expandedCalendars.has(cal.id) ? '▾' : '▸'}</span>
                      </button>
                      {expandedCalendars.has(cal.id) && (
                        <ul className="superadmin-users-list">
                          {cal.users.map((u) => (
                            <li key={u.id} className="superadmin-user-item">
                              <span className="superadmin-user-name">
                                {[u.title, u.first_name, u.last_name].filter(Boolean).join(' ') || u.email}
                              </span>
                              <span className={`superadmin-user-role superadmin-user-role-${u.role}`}>
                                {u.role}
                              </span>
                              <div className="superadmin-user-actions">
                                <button type="button" className="superadmin-user-edit" onClick={() => openEditUserForm(cal, u)} title="Edit">Edit</button>
                                <button type="button" className="superadmin-user-remove" onClick={() => handleRemoveUser(cal, u)} title="Remove from calendar">Remove</button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                  {(!cal.users || cal.users.length === 0) && (
                    <span className="superadmin-calendar-no-users">No users yet</span>
                  )}
                </div>
                <button type="button" className="superadmin-add-user-btn" onClick={() => openAddUserForm(cal)}>
                  + Add user
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
