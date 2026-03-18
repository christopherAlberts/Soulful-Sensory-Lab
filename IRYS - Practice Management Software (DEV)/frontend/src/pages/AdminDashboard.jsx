import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import TodoForm from '../components/TodoForm';
import ProfileImage from '../components/ProfileImage';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import './AdminDashboard.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';

export default function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('categories');
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'import') setActiveTab('import');
  }, [searchParams]);

  useEffect(() => {
    const importStatus = searchParams.get('import');
    if (importStatus === 'success') {
      setActiveTab('import');
      setSearchParams({}, { replace: true });
    } else if (importStatus === 'error') {
      const msg = searchParams.get('message') || 'Something went wrong';
      setActiveTab('import');
      setSearchParams({}, { replace: true });
      setTimeout(() => alert(msg.replace(/\+/g, ' ')), 100);
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (activeTab === 'categories') {
      axios.get(`${API_URL}/categories`).then((res) => setCategories(res.data)).catch(console.error).finally(() => setLoading(false));
    } else if (activeTab === 'users') {
      axios.get(`${API_URL}/users`).then((res) => setUsers(res.data)).catch(console.error).finally(() => setLoading(false));
    } else if (activeTab === 'todos') {
      axios.get(`${API_URL}/users`).then((res) => setUsers(res.data)).catch(() => {}).finally(() => setLoading(false));
    } else if (activeTab === 'import') {
      Promise.all([
        axios.get(`${API_URL}/categories`).then((r) => r.data).catch(() => []),
      ]).then(([cats]) => {
        setCategories(cats);
      }).finally(() => setLoading(false));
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
        {['categories', 'users', 'todos', 'import', 'settings'].map((tab) => (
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
        {activeTab === 'import' && (
          <ImportTab categories={categories} />
        )}
        {activeTab === 'settings' && (
          <SettingsTab />
        )}
      </div>
    </div>
  );
}

function ImportTab({ categories }) {
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [importing, setImporting] = useState(null);
  const [previewConn, setPreviewConn] = useState(null);
  const [previewEvents, setPreviewEvents] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [importForm, setImportForm] = useState({ dateFrom: '', dateTo: '', categoryId: '' });
  const [result, setResult] = useState(null);
  const [icsFile, setIcsFile] = useState(null);
  const [icsPreview, setIcsPreview] = useState([]);
  const [icsPreviewLoading, setIcsPreviewLoading] = useState(false);
  const [icsImporting, setIcsImporting] = useState(false);
  const [icsCategoryId, setIcsCategoryId] = useState('');

  const fetchConnections = () => {
    setLoading(true);
    axios.get(`${API_URL}/google-import/connections`)
      .then((res) => setConnections(res.data))
      .catch((err) => {
        if (err.response?.status === 503) setConnections([]);
        else alert(err.response?.data?.error || 'Failed to load connections');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchConnections();
  }, []);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const { data } = await axios.get(`${API_URL}/google-import/auth-url`);
      window.location.href = data.url;
    } catch (err) {
      setConnecting(false);
      alert(err.response?.data?.error || 'Failed to get authorization URL');
    }
  };

  const handleDisconnect = async (conn) => {
    if (!confirm(`Disconnect "${conn.google_calendar_name}"? You can reconnect anytime.`)) return;
    try {
      await axios.delete(`${API_URL}/google-import/connections/${conn.id}`);
      setConnections((c) => c.filter((x) => x.id !== conn.id));
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to disconnect');
    }
  };

  const handleRemoveImported = async (conn) => {
    const count = conn.imported_count || 0;
    if (!confirm(`Remove all ${count} imported appointment(s) from "${conn.google_calendar_name}"? This cannot be undone.`)) return;
    try {
      const { data } = await axios.delete(`${API_URL}/google-import/connections/${conn.id}/imported`);
      setConnections((c) => c.map((x) => (x.id === conn.id ? { ...x, imported_count: 0 } : x)));
      setResult({ type: 'removed', count: data.deleted });
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to remove imported appointments');
    }
  };

  const handlePreview = async (conn) => {
    if (!importForm.dateFrom || !importForm.dateTo) {
      alert('Please select a date range first');
      return;
    }
    setPreviewConn(conn);
    setPreviewLoading(true);
    setPreviewEvents([]);
    try {
      const { data } = await axios.get(`${API_URL}/google-import/preview`, {
        params: {
          connectionId: conn.id,
          dateFrom: importForm.dateFrom,
          dateTo: importForm.dateTo,
        },
      });
      setPreviewEvents(data.events || []);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to preview');
      setPreviewConn(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleImport = async (conn) => {
    if (!importForm.dateFrom || !importForm.dateTo || !importForm.categoryId) {
      alert('Please select date range and category');
      return;
    }
    setImporting(conn.id);
    setResult(null);
    try {
      const { data } = await axios.post(`${API_URL}/google-import/import`, {
        connectionId: conn.id,
        dateFrom: importForm.dateFrom,
        dateTo: importForm.dateTo,
        categoryId: parseInt(importForm.categoryId, 10),
      });
      setResult({ type: 'imported', ...data });
      setConnections((c) => c.map((x) => (x.id === conn.id ? { ...x, imported_count: (x.imported_count || 0) + data.imported } : x)));
      setPreviewConn(null);
      setPreviewEvents([]);
    } catch (err) {
      alert(err.response?.data?.error || 'Import failed');
    } finally {
      setImporting(null);
    }
  };

  const handleIcsPreview = async () => {
    if (!icsFile) {
      alert('Please select an .ics file first');
      return;
    }
    setIcsPreviewLoading(true);
    setIcsPreview([]);
    try {
      const fd = new FormData();
      fd.append('icsFile', icsFile);
      const { data } = await axios.post(`${API_URL}/google-import/ics-preview`, fd);
      setIcsPreview(data.events || []);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to preview file');
    } finally {
      setIcsPreviewLoading(false);
    }
  };

  const handleIcsImport = async () => {
    if (!icsFile || !icsCategoryId) {
      alert('Please select a file and category');
      return;
    }
    setIcsImporting(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append('icsFile', icsFile);
      fd.append('categoryId', icsCategoryId);
      const { data } = await axios.post(`${API_URL}/google-import/ics-file`, fd);
      setResult({ type: 'imported', ...data });
      setIcsPreview([]);
      setIcsFile(null);
    } catch (err) {
      alert(err.response?.data?.error || 'Import failed');
    } finally {
      setIcsImporting(false);
    }
  };

  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  const minDate = oneYearAgo.toISOString().slice(0, 10);
  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  const maxDate = nextYear.toISOString().slice(0, 10);

  if (loading) return <p>Loading...</p>;

  return (
    <div className="admin-import">
      <div className="admin-section-header">
        <h2>Google Calendar Import</h2>
        <button
          type="button"
          className="admin-import-connect-btn"
          onClick={handleConnect}
          disabled={connecting}
        >
          {connecting ? 'Connecting…' : '+ Connect Google Calendar'}
        </button>
      </div>

      <p className="admin-import-intro">
        Connect your Google Calendar to import events as appointments, or upload an exported .ics file. You can add connections, import dates, remove imported data, and re-add anytime.
      </p>

      <div className="admin-import-file-section">
        <h3>Import from exported file</h3>
        <p className="admin-import-file-hint">
          Export your Google Calendar (Settings → Export calendar) and upload the .ics file here. Max file size is configurable in Settings → Import.
        </p>
        <div className="admin-import-file-row">
          <label className="admin-import-file-input-wrap">
            <input
              type="file"
              accept=".ics,text/calendar,application/ics"
              onChange={(e) => {
                setIcsFile(e.target.files?.[0] || null);
                setIcsPreview([]);
              }}
            />
            <span className="admin-import-file-label">
              {icsFile ? icsFile.name : 'Choose .ics file'}
            </span>
          </label>
          <select
            value={icsCategoryId}
            onChange={(e) => setIcsCategoryId(e.target.value)}
            className="admin-import-file-category"
          >
            <option value="">Select category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          <button
            type="button"
            className="admin-import-btn admin-import-btn-preview"
            onClick={handleIcsPreview}
            disabled={!icsFile || icsPreviewLoading}
          >
            {icsPreviewLoading ? 'Loading…' : 'Preview'}
          </button>
          <button
            type="button"
            className="admin-import-btn admin-import-btn-import"
            onClick={handleIcsImport}
            disabled={!icsFile || !icsCategoryId || icsImporting}
          >
            {icsImporting ? 'Importing…' : 'Import file'}
          </button>
        </div>
        {icsPreview.length > 0 && (
          <div className="admin-import-preview admin-import-file-preview">
            <h4>Preview ({icsPreview.length} events)</h4>
            <ul className="admin-import-preview-list">
              {icsPreview.slice(0, 20).map((ev, i) => (
                <li key={ev.uid || i}>
                  <span className="preview-title">{ev.summary}</span>
                  <span className="preview-date">
                    {new Date(ev.start).toLocaleString()} – {new Date(ev.end).toLocaleString()}
                  </span>
                </li>
              ))}
              {icsPreview.length > 20 && (
                <li className="preview-more">… and {icsPreview.length - 20} more</li>
              )}
            </ul>
          </div>
        )}
      </div>

      {result && (
        <div className={`admin-import-result admin-import-result-${result.type}`}>
          {result.type === 'imported' && (
            <>✓ {result.message}</>
          )}
          {result.type === 'removed' && (
            <>✓ Removed {result.count} imported appointment(s).</>
          )}
        </div>
      )}

      <div className="admin-import-form-section">
        <h3>Import settings</h3>
        <div className="admin-import-form-row">
          <label>
            <span>From date</span>
            <input
              type="date"
              value={importForm.dateFrom}
              onChange={(e) => setImportForm((f) => ({ ...f, dateFrom: e.target.value }))}
              min={minDate}
              max={maxDate}
            />
          </label>
          <label>
            <span>To date</span>
            <input
              type="date"
              value={importForm.dateTo}
              onChange={(e) => setImportForm((f) => ({ ...f, dateTo: e.target.value }))}
              min={importForm.dateFrom || minDate}
              max={maxDate}
            />
          </label>
          <label>
            <span>Category for imported events</span>
            <select
              value={importForm.categoryId}
              onChange={(e) => setImportForm((f) => ({ ...f, categoryId: e.target.value }))}
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="admin-import-connections">
        <h3>Connected calendars</h3>
        {connections.length === 0 ? (
          <div className="admin-import-empty">
            <p>No Google calendars connected yet.</p>
            <p>Click <strong>Connect Google Calendar</strong> to authorize and add your first calendar.</p>
          </div>
        ) : (
          connections.map((conn) => (
            <div key={conn.id} className="admin-import-connection-card">
              <div className="admin-import-connection-header">
                <span className="admin-import-connection-name">{conn.google_calendar_name || conn.google_calendar_id}</span>
                <span className="admin-import-connection-meta">
                  {conn.imported_count > 0 && (
                    <span className="admin-import-badge">{conn.imported_count} imported</span>
                  )}
                </span>
              </div>
              <div className="admin-import-connection-actions">
                <button
                  type="button"
                  className="admin-import-btn admin-import-btn-preview"
                  onClick={() => handlePreview(conn)}
                  disabled={!importForm.dateFrom || !importForm.dateTo}
                >
                  Preview
                </button>
                <button
                  type="button"
                  className="admin-import-btn admin-import-btn-import"
                  onClick={() => handleImport(conn)}
                  disabled={!importForm.dateFrom || !importForm.dateTo || !importForm.categoryId || importing === conn.id}
                >
                  {importing === conn.id ? 'Importing…' : 'Import'}
                </button>
                {conn.imported_count > 0 && (
                  <button
                    type="button"
                    className="admin-import-btn admin-import-btn-remove"
                    onClick={() => handleRemoveImported(conn)}
                  >
                    Remove imported
                  </button>
                )}
                <button
                  type="button"
                  className="admin-import-btn admin-import-btn-disconnect"
                  onClick={() => handleDisconnect(conn)}
                >
                  Disconnect
                </button>
              </div>
              {previewConn?.id === conn.id && (
                <div className="admin-import-preview">
                  <h4>Preview ({previewEvents.length} events)</h4>
                  {previewLoading ? (
                    <p>Loading…</p>
                  ) : previewEvents.length === 0 ? (
                    <p>No events in this date range.</p>
                  ) : (
                    <ul className="admin-import-preview-list">
                      {previewEvents.slice(0, 20).map((ev) => (
                        <li key={ev.id} className={ev.alreadyImported ? 'already-imported' : ''}>
                          <span className="preview-title">{ev.summary}</span>
                          <span className="preview-date">
                            {new Date(ev.start).toLocaleString()} – {new Date(ev.end).toLocaleString()}
                            {ev.alreadyImported && ' (already imported)'}
                          </span>
                        </li>
                      ))}
                      {previewEvents.length > 20 && (
                        <li className="preview-more">… and {previewEvents.length - 20} more</li>
                      )}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function SettingsTab() {
  const { get, updateSetting } = useSettings();
  const [expandedSections, setExpandedSections] = useState({ calendar: true, appointmentForm: false, import: false });
  const showWeekends = get('calendar_show_weekends');
  const showTimeInAppointmentForm = get('appointment_show_time');
  const showDateInAppointmentForm = get('appointment_show_date');
  const startHour = get('calendar_start_hour') ?? 7;
  const timeInterval = get('calendar_time_interval') ?? 60;
  const icsMaxFileSizeMb = get('ics_max_file_size_mb') ?? 5;

  const toggleSection = (key) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleShowWeekendsChange = (e) => {
    updateSetting('calendar_show_weekends', e.target.checked).catch(() => {});
  };

  const handleShowTimeInAppointmentFormChange = (e) => {
    updateSetting('appointment_show_time', e.target.checked).catch(() => {});
  };

  const handleShowDateInAppointmentFormChange = (e) => {
    updateSetting('appointment_show_date', e.target.checked).catch(() => {});
  };

  const handleStartHourChange = (e) => {
    updateSetting('calendar_start_hour', parseInt(e.target.value, 10)).catch(() => {});
  };

  const handleTimeIntervalChange = (e) => {
    updateSetting('calendar_time_interval', parseInt(e.target.value, 10)).catch(() => {});
  };

  const handleIcsMaxFileSizeChange = (e) => {
    const val = parseInt(e.target.value, 10);
    if (!Number.isNaN(val) && val >= 1 && val <= 100) {
      updateSetting('ics_max_file_size_mb', val).catch(() => {});
    }
  };

  return (
    <div className="admin-settings">
      <h2>Settings</h2>

      <div className="admin-settings-section">
        <button
          type="button"
          className="admin-settings-section-header"
          onClick={() => toggleSection('calendar')}
          aria-expanded={expandedSections.calendar}
        >
          <span>Calendar</span>
          <span className="admin-settings-section-chevron">{expandedSections.calendar ? '▾' : '▸'}</span>
        </button>
        {expandedSections.calendar && (
          <div className="admin-settings-section-content">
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
            <div className="admin-settings-row">
              <label className="admin-settings-label">Start time</label>
              <select
                className="admin-settings-select"
                value={startHour}
                onChange={handleStartHourChange}
              >
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={i}>
                    {i === 0 ? '12:00 AM' : i < 12 ? `${i}:00 AM` : i === 12 ? '12:00 PM' : `${i - 12}:00 PM`}
                  </option>
                ))}
              </select>
              <p className="admin-settings-hint">First hour shown on the day/week calendar view.</p>
            </div>
            <div className="admin-settings-row">
              <label className="admin-settings-label">Time interval</label>
              <select
                className="admin-settings-select"
                value={timeInterval}
                onChange={handleTimeIntervalChange}
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
              <p className="admin-settings-hint">Size of each time slot on the calendar.</p>
            </div>
          </div>
        )}
      </div>

      <div className="admin-settings-section">
        <button
          type="button"
          className="admin-settings-section-header"
          onClick={() => toggleSection('appointmentForm')}
          aria-expanded={expandedSections.appointmentForm}
        >
          <span>New Appointment Form</span>
          <span className="admin-settings-section-chevron">{expandedSections.appointmentForm ? '▾' : '▸'}</span>
        </button>
        {expandedSections.appointmentForm && (
          <div className="admin-settings-section-content">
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
        )}
      </div>

      <div className="admin-settings-section">
        <button
          type="button"
          className="admin-settings-section-header"
          onClick={() => toggleSection('import')}
          aria-expanded={expandedSections.import}
        >
          <span>Import</span>
          <span className="admin-settings-section-chevron">{expandedSections.import ? '▾' : '▸'}</span>
        </button>
        {expandedSections.import && (
          <div className="admin-settings-section-content">
            <div className="admin-settings-row">
              <label className="admin-settings-label">ICS file max size (MB)</label>
              <input
                type="number"
                className="admin-settings-select"
                value={icsMaxFileSizeMb}
                onChange={handleIcsMaxFileSizeChange}
                min={1}
                max={100}
                style={{ maxWidth: '80px' }}
              />
              <p className="admin-settings-hint">Maximum size for .ics file uploads (1–100 MB). Larger exports need a higher limit.</p>
            </div>
          </div>
        )}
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
  const { user: currentUser, refreshUser } = useAuth();
  const [editingUser, setEditingUser] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [form, setForm] = useState({ email: '', telephone: '', title: '', first_name: '', last_name: '', role: 'viewer', active: true });
  const [createForm, setCreateForm] = useState({ password: '', email: '', telephone: '', title: '', first_name: '', last_name: '', role: 'viewer' });

  useEffect(() => {
    if (editingUser) {
      setForm({
        email: editingUser.email || '',
        telephone: editingUser.telephone || '',
        title: editingUser.title || '',
        first_name: editingUser.first_name || '',
        last_name: editingUser.last_name || '',
        role: editingUser.role || 'viewer',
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
      if (editingUser.id === currentUser?.id) refreshUser();
      setEditingUser(null);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update user');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!createForm.email.trim()) {
      alert('Email is required');
      return;
    }
    if (createForm.password.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }
    try {
      const res = await axios.post(`${API_URL}/users`, {
        ...createForm,
        title: createForm.title || undefined,
        first_name: createForm.first_name || undefined,
        last_name: createForm.last_name || undefined,
      });
      setUsers((prev) => [...prev, res.data].sort((a, b) => (a.email || '').localeCompare(b.email || '')));
      setShowCreateForm(false);
      setCreateForm({ password: '', email: '', telephone: '', title: '', first_name: '', last_name: '', role: 'viewer' });
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create user');
    }
  };

  const handleDeleteUser = async () => {
    if (!editingUser || !confirm(`Remove "${editingUser.first_name || editingUser.email}" from this calendar?`)) return;
    try {
      await axios.delete(`${API_URL}/users/${editingUser.id}`);
      setUsers((prev) => prev.filter((u) => u.id !== editingUser.id));
      setEditingUser(null);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to remove user');
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div className="admin-users">
      <div className="admin-section-header">
        <h2>User Management</h2>
        <button onClick={() => setShowCreateForm(true)}>+ Create User</button>
      </div>

      {showCreateForm && (
        <form onSubmit={handleCreateUser} className="admin-form admin-form-users">
          <input type="email" placeholder="Email" value={createForm.email} onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))} required />
          <input type="password" placeholder="Password (min 6, for new users only)" value={createForm.password} onChange={(e) => setCreateForm((f) => ({ ...f, password: e.target.value }))} required minLength={6} />
          <select placeholder="Title" value={createForm.title} onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))}>
            <option value="">Title</option>
            <option value="Mr">Mr</option>
            <option value="Mrs">Mrs</option>
            <option value="Ms">Ms</option>
            <option value="Dr">Dr</option>
            <option value="Prof">Prof</option>
          </select>
          <input placeholder="First name" value={createForm.first_name} onChange={(e) => setCreateForm((f) => ({ ...f, first_name: e.target.value }))} />
          <input placeholder="Surname" value={createForm.last_name} onChange={(e) => setCreateForm((f) => ({ ...f, last_name: e.target.value }))} />
          <input type="tel" placeholder="Telephone" value={createForm.telephone} onChange={(e) => setCreateForm((f) => ({ ...f, telephone: e.target.value }))} />
          <select value={createForm.role} onChange={(e) => setCreateForm((f) => ({ ...f, role: e.target.value }))}>
            <option value="viewer">Viewer (read-only)</option>
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </select>
          <div className="admin-form-actions">
            <button type="button" onClick={() => setShowCreateForm(false)}>Cancel</button>
            <button type="submit">Create</button>
          </div>
        </form>
      )}

      <div className="users-list">
        {users.map((u) => (
          <div key={u.id} className="user-card">
            <div className="user-card-main">
              <ProfileImage user={u} size="md" />
              <div className="user-card-info">
              <span className="user-card-username">
                {[u.title, u.first_name, u.last_name].filter(Boolean).join(' ') || u.email}
              </span>
              <span className="user-card-email">{u.email}</span>
              <span className="user-card-telephone">{u.telephone || '—'}</span>
              <span className="user-card-badges">
                <span className={`user-badge role-${u.role || 'viewer'}`}>{u.role || 'viewer'}</span>
                {u.active !== false ? <span className="user-badge active">Active</span> : <span className="user-badge inactive">Inactive</span>}
              </span>
              </div>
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
              <div className="user-edit-profile-section">
                <ProfileImage user={editingUser} size="lg" />
                <div className="user-edit-upload-wrap">
                  <label className="user-edit-upload-label">Profile photo</label>
                  <label className="user-edit-upload-btn">
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp"
                      onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const fd = new FormData();
                      fd.append('profile_image', file);
                      try {
                        const { data } = await axios.post(`${API_URL}/users/${editingUser.id}/profile-image`, fd);
                        setUsers((prev) => prev.map((u) => (u.id === editingUser.id ? { ...u, profile_image: data.profile_image } : u)));
                        setEditingUser((u) => ({ ...u, profile_image: data.profile_image }));
                        if (editingUser.id === currentUser?.id) refreshUser();
                      } catch (err) {
                        alert(err.response?.data?.error || 'Upload failed');
                      }
                      e.target.value = '';
                    }}
                  />
                    <span>Choose image (JPG, PNG, max 2MB)</span>
                  </label>
                </div>
              </div>
              <div className="user-edit-fields-grid">
              <div className="user-edit-field">
                <label>Title</label>
                <select value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}>
                  <option value="">—</option>
                  <option value="Mr">Mr</option>
                  <option value="Mrs">Mrs</option>
                  <option value="Ms">Ms</option>
                  <option value="Dr">Dr</option>
                  <option value="Prof">Prof</option>
                </select>
              </div>
              <div className="user-edit-field">
                <label>First name</label>
                <input value={form.first_name} onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))} placeholder="First name" />
              </div>
              <div className="user-edit-field">
                <label>Surname</label>
                <input value={form.last_name} onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))} placeholder="Surname" />
              </div>
              <div className="user-edit-field">
                <label>Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
              </div>
              <div className="user-edit-field">
                <label>Telephone</label>
                <input type="tel" value={form.telephone} onChange={(e) => setForm((f) => ({ ...f, telephone: e.target.value }))} />
              </div>
              <div className="user-edit-field">
                <label>Role</label>
                <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                  <option value="viewer">Viewer (read-only)</option>
                  <option value="editor">Editor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="user-edit-field user-edit-checkboxes">
                <label>
                  <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />
                  Active
                </label>
              </div>
              </div>
              <div className="user-edit-actions">
                <button type="button" className="user-edit-delete" onClick={handleDeleteUser}>
                  Remove from calendar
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
  const { user: currentUser } = useAuth();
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
          currentUserId={currentUser?.id}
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
