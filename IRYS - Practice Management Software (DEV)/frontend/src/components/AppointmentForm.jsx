import { useState, useEffect } from 'react';
import axios from 'axios';
import { useSettings } from '../context/SettingsContext';
import DobPicker from './DobPicker';
import './AppointmentForm.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';
const STATUS_OPTIONS = ['scheduled', 'confirmed', 'completed', 'cancelled', 'no-show'];

const PATIENT_INITIAL = {
  first_name: '',
  last_name: '',
  date_of_birth: '',
  id_number: '',
  hospital_number: '',
  eye_clinic_number: '',
  phone: '',
  phone_2: '',
  email: '',
  address: '',
  insurance_provider: '',
  insurance_policy: '',
  notes: '',
  emergency_contact: '',
  emergency_contact_phone: '',
  preferred_language: '',
  referral_source: '',
  allergies: '',
  medical_notes: '',
};

function getAgeFromDob(dateOfBirth) {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age;
}

export default function AppointmentForm({ categories, patients, initialSlot, appointment, onSave, onClose }) {
  const isEdit = !!appointment;
  const { get } = useSettings();
  const showTimeInForm = get('appointment_show_time');
  const showDateInForm = get('appointment_show_date');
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
  const [patientForm, setPatientForm] = useState(PATIENT_INITIAL);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const selectedCategory = categories.find((c) => c.id === parseInt(form.category_id, 10));
  const isNewPatientMode = !isEdit && selectedCategory?.name === 'NEW PATIENTS';

  const toDatetimeLocal = (d) => {
    const date = new Date(d);
    if (isNaN(date.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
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
    const defaultCat = categories.find((c) => /walk\s*[-]?\s*in/i.test(c.name || '')) || categories[0];
    if (initialSlot && !appointment) {
      let start;
      if (initialSlot.startTime) {
        start = new Date(initialSlot.startTime);
      } else if (initialSlot.date != null && initialSlot.hour != null) {
        start = new Date(initialSlot.date);
        start.setHours(initialSlot.hour, initialSlot.minute ?? 0, 0, 0);
      } else {
        start = null;
      }
      if (start && !isNaN(start.getTime())) {
        const end = new Date(start);
        const duration = defaultCat?.default_duration_minutes || 15;
        end.setMinutes(end.getMinutes() + duration);
        setForm((f) => ({
          ...f,
          start_time: toDatetimeLocal(start),
          end_time: toDatetimeLocal(end),
          category_id: defaultCat?.id || '',
        }));
      } else if (categories.length > 0) {
        setForm((f) => (f.category_id ? f : { ...f, category_id: defaultCat?.id || categories[0]?.id }));
      }
    } else if (categories.length > 0 && !appointment) {
      setForm((f) => (f.category_id ? f : { ...f, category_id: defaultCat?.id || categories[0]?.id }));
    }
  }, [initialSlot, categories, appointment]);

  useEffect(() => {
    if (isNewPatientMode) {
      axios.get(`${API_URL}/patients/next-eye-clinic-number`)
        .then((res) => setPatientForm((f) => ({ ...f, eye_clinic_number: res.data.next_eye_clinic_number || '' })))
        .catch(() => {});
    } else {
      setPatientForm(PATIENT_INITIAL);
    }
  }, [isNewPatientMode]);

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
      setForm((f) => ({ ...f, patient_id: '' }));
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

  const handleDateOnlyChange = (e) => {
    const newDate = e.target.value;
    if (!newDate || !form.start_time || !form.end_time) return;
    const timePartStart = form.start_time.slice(11, 16);
    const timePartEnd = form.end_time.slice(11, 16);
    setForm((f) => ({
      ...f,
      start_time: `${newDate}T${timePartStart}`,
      end_time: `${newDate}T${timePartEnd}`,
    }));
  };

  const handleTimeOnlyChange = (e, field) => {
    const newTime = e.target.value;
    if (!newTime || !form.start_time || !form.end_time) return;
    const datePart = form.start_time.slice(0, 10);
    if (field === 'start_time') {
      const duration = new Date(form.end_time) - new Date(form.start_time);
      const newStart = new Date(`${datePart}T${newTime}`);
      const newEnd = new Date(newStart.getTime() + duration);
      setForm((f) => ({
        ...f,
        start_time: toDatetimeLocal(newStart),
        end_time: toDatetimeLocal(newEnd),
      }));
    } else {
      setForm((f) => ({
        ...f,
        end_time: `${datePart}T${newTime}`,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const categoryId = form.category_id ? parseInt(form.category_id, 10) : NaN;
    if (!form.category_id || isNaN(categoryId) || !categories.find((c) => c.id === categoryId)) {
      setError('Please select an appointment category.');
      return;
    }
    if (!form.start_time || !form.end_time) {
      setError('Please enter start and end times.');
      return;
    }
    const startDate = new Date(form.start_time);
    const endDate = new Date(form.end_time);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      setError('Please enter valid start and end times.');
      return;
    }
    if (endDate <= startDate) {
      setError('End time must be after start time.');
      return;
    }
    if (isNewPatientMode) {
      if (!patientForm.first_name?.trim() || !patientForm.last_name?.trim()) {
        setError('Patient first name and last name are required.');
        return;
      }
    }
    setSaving(true);
    try {
      let patientId = form.patient_id ? parseInt(form.patient_id, 10) : null;
      if (isNewPatientMode) {
        const { data: newPatient } = await axios.post(`${API_URL}/patients`, patientForm);
        patientId = newPatient.id;
      }
      const payload = {
        ...(patientId && { patient_id: patientId }),
        category_id: categoryId,
        title: form.title || null,
        start_time: startDate.toISOString(),
        end_time: endDate.toISOString(),
        notes: form.notes || null,
        location: form.location || null,
        status: form.status || 'scheduled',
      };
      if (isEdit) {
        await axios.patch(`${API_URL}/appointments/${appointment.id}`, payload);
      } else {
        await axios.post(`${API_URL}/appointments`, payload);
      }
      onSave?.();
      onClose?.();
    } catch (err) {
      const data = err.response?.data;
      const msg = data?.error
        || (Array.isArray(data?.errors) && data.errors[0]?.msg)
        || (isEdit ? 'Failed to update appointment' : 'Failed to create appointment');
      setError(msg);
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

  const handlePatientFormChange = (e) => {
    const { name, value } = e.target;
    setPatientForm((f) => ({ ...f, [name]: value }));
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
          {isNewPatientMode ? (
            <div className="appointment-form-new-patient">
              <h4 className="new-patient-section-title">Onboard New Patient</h4>
              <div className="new-patient-form-grid">
                <input name="first_name" placeholder="First name *" value={patientForm.first_name} onChange={handlePatientFormChange} required />
                <input name="last_name" placeholder="Last name *" value={patientForm.last_name} onChange={handlePatientFormChange} required />
                <div className="form-field-with-label">
                  <label>Date of birth</label>
                  <DobPicker value={patientForm.date_of_birth} onChange={(val) => setPatientForm((f) => ({ ...f, date_of_birth: val }))} />
                </div>
                {patientForm.date_of_birth && (
                  <div className="form-field-readonly">
                    <span className="form-field-label">Age</span>
                    <span>{getAgeFromDob(patientForm.date_of_birth)} years</span>
                  </div>
                )}
                <input name="id_number" placeholder="ID number" value={patientForm.id_number} onChange={handlePatientFormChange} />
                <input name="hospital_number" placeholder="Hospital number" value={patientForm.hospital_number} onChange={handlePatientFormChange} />
                <input name="eye_clinic_number" placeholder="Eye clinic number" value={patientForm.eye_clinic_number} readOnly title="Auto-filled" />
                <input name="phone" placeholder="Phone 1" value={patientForm.phone} onChange={handlePatientFormChange} />
                <input name="phone_2" placeholder="Phone 2" value={patientForm.phone_2} onChange={handlePatientFormChange} />
                <input name="email" type="email" placeholder="Email" value={patientForm.email} onChange={handlePatientFormChange} />
                <input name="address" placeholder="Address" value={patientForm.address} onChange={handlePatientFormChange} className="span-2" />
                <input name="insurance_provider" placeholder="Insurance provider" value={patientForm.insurance_provider} onChange={handlePatientFormChange} />
                <input name="insurance_policy" placeholder="Insurance policy" value={patientForm.insurance_policy} onChange={handlePatientFormChange} />
                <input name="emergency_contact" placeholder="Emergency contact" value={patientForm.emergency_contact} onChange={handlePatientFormChange} />
                <input name="emergency_contact_phone" placeholder="Emergency contact phone" value={patientForm.emergency_contact_phone} onChange={handlePatientFormChange} />
                <input name="preferred_language" placeholder="Preferred language" value={patientForm.preferred_language} onChange={handlePatientFormChange} />
                <input name="referral_source" placeholder="Referral source" value={patientForm.referral_source} onChange={handlePatientFormChange} />
                <input name="allergies" placeholder="Allergies" value={patientForm.allergies} onChange={handlePatientFormChange} className="span-2" />
                <textarea name="notes" placeholder="Notes" value={patientForm.notes} onChange={handlePatientFormChange} className="span-2" rows={2} />
                <textarea name="medical_notes" placeholder="Medical notes" value={patientForm.medical_notes} onChange={handlePatientFormChange} className="span-2" rows={2} />
              </div>
              <h4 className="new-patient-section-title">Appointment time</h4>
              <div className="form-row form-row-2">
                <div>
                  <label>Start time *</label>
                  <input type="datetime-local" name="start_time" value={form.start_time} onChange={handleChange} step="60" required />
                </div>
                <div>
                  <label>End time *</label>
                  <input type="datetime-local" name="end_time" value={form.end_time} onChange={handleChange} step="60" required />
                </div>
              </div>
            </div>
          ) : (
            <>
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
              {!isEdit ? (
                (showDateInForm || showTimeInForm) && (
                  <>
                    {showDateInForm && !showTimeInForm && (
                      <div className="form-row">
                        <label>Date *</label>
                        <input
                          type="date"
                          value={form.start_time ? form.start_time.slice(0, 10) : ''}
                          onChange={handleDateOnlyChange}
                          required
                        />
                      </div>
                    )}
                    {showDateInForm && showTimeInForm && (
                      <div className="form-row form-row-2">
                        <div>
                          <label>Start time *</label>
                          <input type="datetime-local" name="start_time" value={form.start_time} onChange={handleChange} step="60" required />
                        </div>
                        <div>
                          <label>End time *</label>
                          <input type="datetime-local" name="end_time" value={form.end_time} onChange={handleChange} step="60" required />
                        </div>
                      </div>
                    )}
                    {!showDateInForm && showTimeInForm && (
                      <div className="form-row form-row-2">
                        <div>
                          <label>Start time *</label>
                          <input type="time" value={form.start_time ? form.start_time.slice(11, 16) : ''} onChange={(e) => handleTimeOnlyChange(e, 'start_time')} required />
                        </div>
                        <div>
                          <label>End time *</label>
                          <input type="time" value={form.end_time ? form.end_time.slice(11, 16) : ''} onChange={(e) => handleTimeOnlyChange(e, 'end_time')} required />
                        </div>
                      </div>
                    )}
                  </>
                )
              ) : (
                <div className="form-row form-row-2">
                  <div>
                    <label>Start time *</label>
                    <input type="datetime-local" name="start_time" value={form.start_time} onChange={handleChange} step="60" required />
                  </div>
                  <div>
                    <label>End time *</label>
                    <input type="datetime-local" name="end_time" value={form.end_time} onChange={handleChange} step="60" required />
                  </div>
                </div>
              )}
            </>
          )}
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
