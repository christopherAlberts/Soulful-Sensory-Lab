import { useState, useEffect } from 'react';
import axios from 'axios';
import './AppointmentForm.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';
const STATUS_OPTIONS = ['scheduled', 'confirmed', 'completed', 'cancelled', 'no-show'];

export default function AppointmentForm({ categories, patients, initialSlot, appointment, onSave, onClose }) {
  const isEdit = !!appointment;
  const [form, setForm] = useState({
    patient_id: '',
    category_id: '',
    title: '',
    start_time: '',
    end_time: '',
    notes: '',
    location: '',
    status: 'scheduled',
  });
  const [patientSearch, setPatientSearch] = useState('');
  const [patientResults, setPatientResults] = useState([]);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const toDatetimeLocal = (d) => {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  useEffect(() => {
    if (appointment) {
      const start = new Date(appointment.start_time);
      const end = new Date(appointment.end_time);
      setForm({
        patient_id: appointment.patient_id || '',
        category_id: appointment.category_id,
        title: appointment.title || '',
        start_time: toDatetimeLocal(start),
        end_time: toDatetimeLocal(end),
        notes: appointment.notes || '',
        location: appointment.location || '',
        status: appointment.status || 'scheduled',
      });
      if (appointment.patient_first_name || appointment.patient_last_name) {
        setPatientSearch(`${appointment.patient_first_name || ''} ${appointment.patient_last_name || ''}`.trim());
      }
    }
  }, [appointment?.id]);

  useEffect(() => {
    const defaultCat = categories.find((c) => c.name?.toUpperCase() === 'WALK IN') || categories[0];
    if (initialSlot && !appointment) {
      const { date, hour } = initialSlot;
      const start = new Date(date);
      start.setHours(hour, 0, 0, 0);
      const end = new Date(start);
      const duration = defaultCat?.default_duration_minutes || 15;
      end.setMinutes(end.getMinutes() + duration);
      setForm((f) => ({
        ...f,
        start_time: toDatetimeLocal(start),
        end_time: toDatetimeLocal(end),
        category_id: defaultCat?.id || '',
      }));
    } else if (categories.length > 0 && !appointment) {
      setForm((f) => (f.category_id ? f : { ...f, category_id: defaultCat?.id || categories[0]?.id }));
    }
  }, [initialSlot, categories, appointment]);

  useEffect(() => {
    if (patientSearch.length < 2) {
      setPatientResults([]);
      return;
    }
    const q = patientSearch.toLowerCase();
    const filtered = patients.filter(
      (p) =>
        (p.first_name && p.first_name.toLowerCase().includes(q)) ||
        (p.last_name && p.last_name.toLowerCase().includes(q)) ||
        (p.email && p.email.toLowerCase().includes(q)) ||
        (p.phone && p.phone.includes(patientSearch))
    );
    setPatientResults(filtered.slice(0, 8));
  }, [patientSearch, patients]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (name === 'category_id') {
      const cat = categories.find((c) => c.id === parseInt(value));
      if (cat?.default_duration_minutes && form.start_time) {
        const start = new Date(form.start_time);
        const end = new Date(start);
        end.setMinutes(end.getMinutes() + cat.default_duration_minutes);
        setForm((f) => ({ ...f, end_time: toDatetimeLocal(end) }));
      }
    }
    if (name === 'start_time') {
      const cat = categories.find((c) => c.id === parseInt(form.category_id));
      const duration = cat?.default_duration_minutes || 15;
      const start = new Date(value);
      const end = new Date(start);
      end.setMinutes(end.getMinutes() + duration);
      setForm((f) => ({ ...f, end_time: toDatetimeLocal(end) }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        patient_id: form.patient_id ? parseInt(form.patient_id) : null,
        category_id: parseInt(form.category_id),
        title: form.title || null,
        start_time: new Date(form.start_time).toISOString(),
        end_time: new Date(form.end_time).toISOString(),
        notes: form.notes || null,
        location: form.location || null,
        status: form.status,
      };
      if (isEdit) {
        await axios.patch(`${API_URL}/appointments/${appointment.id}`, payload);
      } else {
        await axios.post(`${API_URL}/appointments`, payload);
      }
      onSave?.();
      onClose?.();
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || (isEdit ? 'Failed to update appointment' : 'Failed to create appointment'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!isEdit || !confirm('Delete this appointment?')) return;
    setError('');
    setDeleting(true);
    try {
      await axios.delete(`${API_URL}/appointments/${appointment.id}`);
      onSave?.();
      onClose?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete appointment');
    } finally {
      setDeleting(false);
    }
  };

  const selectPatient = (p) => {
    setForm((f) => ({ ...f, patient_id: p.id }));
    setPatientSearch(`${p.first_name} ${p.last_name}`);
    setPatientResults([]);
  };

  return (
    <div className="appointment-form-overlay" onClick={onClose}>
      <div className="appointment-form-modal" onClick={(e) => e.stopPropagation()}>
        <div className="appointment-form-header">
          <h3>{isEdit ? 'Edit Appointment' : 'New Appointment'}</h3>
          <button type="button" className="close-btn" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          {error && <div className="appointment-form-error">{error}</div>}
          <div className="form-row">
            <label>Category *</label>
            <select name="category_id" value={form.category_id} onChange={handleChange} required>
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.default_duration_minutes ? `(${c.default_duration_minutes} min)` : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label>Patient</label>
            <div className="patient-search-wrap">
              <input
                type="text"
                placeholder="Search by name, email, or phone"
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
              />
              {patientResults.length > 0 && (
                <ul className="patient-results">
                  {patientResults.map((p) => (
                    <li key={p.id} onClick={() => selectPatient(p)}>
                      {p.first_name} {p.last_name} {p.email && `(${p.email})`}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="form-row">
            <label>Title</label>
            <input name="title" value={form.title} onChange={handleChange} placeholder="Optional title" />
          </div>
          <div className="form-row form-row-2">
            <div>
              <label>Start time *</label>
              <input type="datetime-local" name="start_time" value={form.start_time} onChange={handleChange} required />
            </div>
            <div>
              <label>End time *</label>
              <input type="datetime-local" name="end_time" value={form.end_time} onChange={handleChange} required />
            </div>
          </div>
          <div className="form-row">
            <label>Location</label>
            <input name="location" value={form.location} onChange={handleChange} placeholder="Room or location" />
          </div>
          <div className="form-row">
            <label>Status</label>
            <select name="status" value={form.status} onChange={handleChange}>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label>Notes</label>
            <textarea name="notes" value={form.notes} onChange={handleChange} rows={3} placeholder="Additional notes" />
          </div>
          <div className="form-actions">
            {isEdit && (
              <button type="button" className="form-delete-btn" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            )}
            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit" disabled={saving}>{saving ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Appointment')}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
