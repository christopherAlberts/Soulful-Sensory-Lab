import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import DobPicker from '../components/DobPicker';
import './Patients.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const INITIAL_FORM = {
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

function PatientProfile({ patient, onClose, onEdit, canEdit }) {
  if (!patient) return null;
  const age = getAgeFromDob(patient.date_of_birth);
  const fields = [
    { key: 'first_name', label: 'First name' },
    { key: 'last_name', label: 'Last name' },
    { key: 'date_of_birth', label: 'Date of birth' },
    ...(age != null ? [{ key: '_age', label: 'Age', value: `${age} years` }] : []),
    { key: 'id_number', label: 'ID number' },
    { key: 'hospital_number', label: 'Hospital number' },
    { key: 'eye_clinic_number', label: 'Eye clinic number' },
    { key: 'phone', label: 'Phone' },
    { key: 'phone_2', label: 'Phone 2' },
    { key: 'email', label: 'Email' },
    { key: 'address', label: 'Address' },
    { key: 'insurance_provider', label: 'Insurance provider' },
    { key: 'insurance_policy', label: 'Insurance policy' },
    { key: 'emergency_contact', label: 'Emergency contact' },
    { key: 'emergency_contact_phone', label: 'Emergency contact phone' },
    { key: 'preferred_language', label: 'Preferred language' },
    { key: 'referral_source', label: 'Referral source' },
    { key: 'allergies', label: 'Allergies' },
    { key: 'notes', label: 'Notes' },
    { key: 'medical_notes', label: 'Medical notes' },
  ];
  return (
    <div className="patient-profile-overlay" onClick={onClose}>
      <div className="patient-profile" onClick={(e) => e.stopPropagation()}>
        <div className="patient-profile-header">
          <h2>{patient.first_name} {patient.last_name}</h2>
          <div className="patient-profile-actions">
            {canEdit && <button className="btn-primary" onClick={() => onEdit(patient)}>Edit</button>}
            <button className="btn-secondary" onClick={onClose}>Close</button>
          </div>
        </div>
        <div className="patient-profile-body">
          {fields.map(({ key, label, value }) => {
            const val = key === '_age' ? value : patient[key];
            if (val == null || val === '') return null;
            return (
              <div key={key} className="patient-profile-field">
                <span className="patient-profile-label">{label}</span>
                <span className="patient-profile-value">
                  {key === 'address' || key === 'notes' || key === 'allergies' || key === 'medical_notes'
                    ? (typeof val === 'string' ? val : String(val)).split('\n').map((line, i) => <span key={i}>{line}<br /></span>)
                    : val}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function Patients() {
  const { user } = useAuth();
  const canEdit = user?.canEdit !== false;
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingPatient(null);
  };

  useEffect(() => {
    if (showForm && !editingPatient) {
      axios.get(`${API_URL}/patients/next-eye-clinic-number`)
        .then((res) => setForm((f) => ({ ...f, eye_clinic_number: res.data.next_eye_clinic_number || '' })))
        .catch(() => {});
    }
  }, [showForm, editingPatient]);

  useEffect(() => {
    axios.get(`${API_URL}/patients`, { params: search ? { search } : {} })
      .then((res) => setPatients(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [search]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingPatient) {
        await axios.patch(`${API_URL}/patients/${editingPatient.id}`, form);
        setShowForm(false);
        resetForm();
      } else {
        await axios.post(`${API_URL}/patients`, form);
        setShowForm(false);
        resetForm();
      }
      const res = await axios.get(`${API_URL}/patients`);
      setPatients(res.data);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || (editingPatient ? 'Failed to update patient' : 'Failed to create patient'));
    }
  };

  const handleDeletePatient = async () => {
    if (!editingPatient || !confirm(`Delete patient ${editingPatient.first_name} ${editingPatient.last_name}? This cannot be undone.`)) return;
    try {
      await axios.delete(`${API_URL}/patients/${editingPatient.id}`);
      setShowForm(false);
      resetForm();
      const res = await axios.get(`${API_URL}/patients`);
      setPatients(res.data);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete patient');
    }
  };

  const openEdit = (patient) => {
    setSelectedPatient(null);
    setEditingPatient(patient);
    setForm({
      first_name: patient.first_name || '',
      last_name: patient.last_name || '',
      date_of_birth: patient.date_of_birth ? patient.date_of_birth.slice(0, 10) : '',
      id_number: patient.id_number || '',
      hospital_number: patient.hospital_number || '',
      eye_clinic_number: patient.eye_clinic_number || '',
      phone: patient.phone || '',
      phone_2: patient.phone_2 || '',
      email: patient.email || '',
      address: patient.address || '',
      insurance_provider: patient.insurance_provider || '',
      insurance_policy: patient.insurance_policy || '',
      notes: patient.notes || '',
      emergency_contact: patient.emergency_contact || '',
      emergency_contact_phone: patient.emergency_contact_phone || '',
      preferred_language: patient.preferred_language || '',
      referral_source: patient.referral_source || '',
      allergies: patient.allergies || '',
      medical_notes: patient.medical_notes || '',
    });
    setShowForm(true);
  };

  return (
    <div className="patients-page">
      <div className="patients-header">
        <h1>Patients</h1>
        {canEdit && (
          <button className="btn-primary" onClick={() => { resetForm(); setShowForm(!showForm); }}>
            {showForm ? 'Cancel' : '+ New Patient'}
          </button>
        )}
      </div>

      {showForm && (
        <div className="patient-form-overlay" onClick={() => { setShowForm(false); resetForm(); }}>
          <div className="patient-form-modal" onClick={(e) => e.stopPropagation()}>
            <div className="patient-form-header">
              <h3>{editingPatient ? 'Edit Patient' : 'Onboard New Patient'}</h3>
              <button type="button" className="patient-form-close" onClick={() => { setShowForm(false); resetForm(); }}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <input name="first_name" placeholder="First name" value={form.first_name} onChange={handleChange} required />
                <input name="last_name" placeholder="Last name" value={form.last_name} onChange={handleChange} required />
                <div className="form-field-with-label dob-picker">
                  <label>Date of birth</label>
                  <DobPicker
                    value={form.date_of_birth}
                    onChange={(val) => setForm((f) => ({ ...f, date_of_birth: val }))}
                  />
                </div>
                {form.date_of_birth && (
                  <div className="form-field-readonly">
                    <span className="form-field-label">Age</span>
                    <span>{getAgeFromDob(form.date_of_birth)} years</span>
                  </div>
                )}
                <input name="id_number" placeholder="ID number" value={form.id_number} onChange={handleChange} />
                <input name="hospital_number" placeholder="Hospital number" value={form.hospital_number} onChange={handleChange} />
                <input name="eye_clinic_number" placeholder="Eye clinic number" value={form.eye_clinic_number} onChange={handleChange} readOnly title="Next available number (auto-filled)" />
                <input name="phone" placeholder="Phone 1" value={form.phone} onChange={handleChange} />
                <input name="phone_2" placeholder="Phone 2" value={form.phone_2} onChange={handleChange} />
                <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} />
                <input name="address" placeholder="Address" value={form.address} onChange={handleChange} className="span-2" />
                <input name="insurance_provider" placeholder="Insurance provider" value={form.insurance_provider} onChange={handleChange} />
                <input name="insurance_policy" placeholder="Insurance policy" value={form.insurance_policy} onChange={handleChange} />
                <input name="emergency_contact" placeholder="Emergency contact name" value={form.emergency_contact} onChange={handleChange} />
                <input name="emergency_contact_phone" placeholder="Emergency contact phone" value={form.emergency_contact_phone} onChange={handleChange} />
                <input name="preferred_language" placeholder="Preferred language" value={form.preferred_language} onChange={handleChange} />
                <input name="referral_source" placeholder="Referral source" value={form.referral_source} onChange={handleChange} />
                <input name="allergies" placeholder="Allergies" value={form.allergies} onChange={handleChange} className="span-2" />
                <textarea name="notes" placeholder="Notes" value={form.notes} onChange={handleChange} className="span-2" rows={2} />
                <textarea name="medical_notes" placeholder="Medical notes" value={form.medical_notes} onChange={handleChange} className="span-2" rows={3} />
              </div>
              <div className="patient-form-actions">
                {editingPatient && (
                  <button type="button" className="patient-form-delete" onClick={handleDeletePatient}>
                    Delete
                  </button>
                )}
                <button type="button" onClick={() => { setShowForm(false); resetForm(); }}>Cancel</button>
                <button type="submit">{editingPatient ? 'Update Patient' : 'Create Patient'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="patients-search">
        <input
          type="search"
          placeholder="Search patients..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="patients-table-wrap">
          <table className="patients-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>DOB</th>
                <th>Phone</th>
                <th>Email</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p.id} onClick={() => setSelectedPatient(p)} className="patient-row-clickable">
                  <td>{p.first_name} {p.last_name}</td>
                  <td>{p.date_of_birth ? p.date_of_birth.slice(0, 10) : '—'}</td>
                  <td>{p.phone || '—'}</td>
                  <td>{p.email || '—'}</td>
                  <td>
                    {canEdit && (
                      <button
                        type="button"
                        className="btn-edit"
                        onClick={(e) => { e.stopPropagation(); openEdit(p); }}
                        title="Edit patient"
                      >
                        Edit
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {patients.length === 0 && <p className="no-data">No patients found</p>}
        </div>
      )}

      {selectedPatient && (
        <PatientProfile
          patient={selectedPatient}
          onClose={() => setSelectedPatient(null)}
          onEdit={(p) => { setSelectedPatient(null); openEdit(p); }}
          canEdit={canEdit}
        />
      )}
    </div>
  );
}
