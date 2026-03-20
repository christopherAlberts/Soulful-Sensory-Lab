import { useState, useEffect } from 'react';
import axios from 'axios';
import './Patients.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    id_number: '',
    phone: '',
    email: '',
    address: '',
    insurance_provider: '',
    insurance_policy: '',
    notes: '',
  });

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
      await axios.post(`${API_URL}/patients`, form);
      setForm({ first_name: '', last_name: '', date_of_birth: '', id_number: '', phone: '', email: '', address: '', insurance_provider: '', insurance_policy: '', notes: '' });
      setShowForm(false);
      const res = await axios.get(`${API_URL}/patients`);
      setPatients(res.data);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || 'Failed to create patient');
    }
  };

  return (
    <div className="patients-page">
      <div className="patients-header">
        <h1>Patients</h1>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ New Patient'}
        </button>
      </div>

      {showForm && (
        <form className="patient-form" onSubmit={handleSubmit}>
          <h3>Onboard New Patient</h3>
          <div className="form-grid">
            <input name="first_name" placeholder="First name" value={form.first_name} onChange={handleChange} required />
            <input name="last_name" placeholder="Last name" value={form.last_name} onChange={handleChange} required />
            <input name="date_of_birth" type="date" placeholder="Date of birth" value={form.date_of_birth} onChange={handleChange} />
            <input name="id_number" placeholder="ID number" value={form.id_number} onChange={handleChange} />
            <input name="phone" placeholder="Phone" value={form.phone} onChange={handleChange} />
            <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} />
            <input name="address" placeholder="Address" value={form.address} onChange={handleChange} className="span-2" />
            <input name="insurance_provider" placeholder="Insurance provider" value={form.insurance_provider} onChange={handleChange} />
            <input name="insurance_policy" placeholder="Insurance policy" value={form.insurance_policy} onChange={handleChange} />
            <textarea name="notes" placeholder="Notes" value={form.notes} onChange={handleChange} className="span-2" rows={3} />
          </div>
          <button type="submit">Create Patient</button>
        </form>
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
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p.id}>
                  <td>{p.first_name} {p.last_name}</td>
                  <td>{p.date_of_birth || '—'}</td>
                  <td>{p.phone || '—'}</td>
                  <td>{p.email || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {patients.length === 0 && <p className="no-data">No patients found</p>}
        </div>
      )}
    </div>
  );
}
