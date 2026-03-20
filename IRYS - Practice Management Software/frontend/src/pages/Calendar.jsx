import { useState, useEffect } from 'react';
import axios from 'axios';
import './Calendar.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const VIEWS = ['day', 'week', 'month', 'year'];

function formatDate(d) {
  return d.toISOString().slice(0, 10);
}

function getWeekStart(d) {
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

export default function Calendar() {
  const [view, setView] = useState('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [appointments, setAppointments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let start, end;
    const d = new Date(currentDate);
    if (view === 'day') {
      start = new Date(d);
      start.setHours(0, 0, 0, 0);
      end = new Date(d);
      end.setHours(23, 59, 59, 999);
    } else if (view === 'week') {
      const weekStart = new Date(d);
      weekStart.setDate(d.getDate() - d.getDay() + 1);
      weekStart.setHours(0, 0, 0, 0);
      start = weekStart;
      end = new Date(weekStart);
      end.setDate(end.getDate() + 6);
      end.setHours(23, 59, 59, 999);
    } else if (view === 'month') {
      start = new Date(d.getFullYear(), d.getMonth(), 1);
      end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
    } else {
      start = new Date(d.getFullYear(), 0, 1);
      end = new Date(d.getFullYear(), 11, 31, 23, 59, 59, 999);
    }
    Promise.all([
      axios.get(`${API_URL}/appointments`, { params: { start: start.toISOString(), end: end.toISOString() } }),
      axios.get(`${API_URL}/categories`),
    ]).then(([apptRes, catRes]) => {
      setAppointments(apptRes.data);
      setCategories(catRes.data);
    }).catch(console.error).finally(() => setLoading(false));
  }, [view, currentDate]);

  const nav = (delta) => {
    const d = new Date(currentDate);
    if (view === 'day') d.setDate(d.getDate() + delta);
    else if (view === 'week') d.setDate(d.getDate() + delta * 7);
    else if (view === 'month') d.setMonth(d.getMonth() + delta);
    else d.setFullYear(d.getFullYear() + delta);
    setCurrentDate(d);
  };

  const title = () => {
    if (view === 'day') return currentDate.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (view === 'week') {
      const weekStart = new Date(currentDate);
      weekStart.setDate(currentDate.getDate() - currentDate.getDay() + 1);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      return `${weekStart.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${weekEnd.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
    }
    if (view === 'month') return currentDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    return currentDate.getFullYear().toString();
  };

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const days = view === 'week' ? Array.from({ length: 7 }, (_, i) => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - d.getDay() + 1 + i);
    return d;
  }) : view === 'day' ? [new Date(currentDate)] : [];

  const getAppointmentsForSlot = (day, hour) => {
    const dayStart = new Date(day);
    dayStart.setHours(hour, 0, 0, 0);
    const dayEnd = new Date(day);
    dayEnd.setHours(hour + 1, 0, 0, 0);
    return appointments.filter((a) => {
      const start = new Date(a.start_time);
      return start >= dayStart && start < dayEnd;
    });
  };

  if (loading) return <div className="calendar-loading">Loading calendar...</div>;

  return (
    <div className="calendar">
      <div className="calendar-toolbar">
        <div className="calendar-nav">
          <button onClick={() => nav(-1)}>←</button>
          <button onClick={() => setCurrentDate(new Date())}>Today</button>
          <button onClick={() => nav(1)}>→</button>
        </div>
        <h2 className="calendar-title">{title()}</h2>
        <div className="calendar-views">
          {VIEWS.map((v) => (
            <button key={v} className={view === v ? 'active' : ''} onClick={() => setView(v)}>
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {(view === 'day' || view === 'week') && (
        <div className="calendar-grid">
          <div className="calendar-time-col">
            <div className="time-header" />
            {hours.map((h) => (
              <div key={h} className="time-slot">
                {h}:00
              </div>
            ))}
          </div>
          {days.map((day) => (
            <div key={day.toISOString()} className="calendar-day-col">
              <div className="day-header">
                {day.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })}
              </div>
              {hours.map((h) => {
                const slotAppts = getAppointmentsForSlot(day, h);
                return (
                  <div key={h} className="day-slot">
                    {slotAppts.map((a) => (
                      <div
                        key={a.id}
                        className="appointment-block"
                        style={{ backgroundColor: a.category_color || '#3B82F6' }}
                        title={`${a.category_name || 'Appointment'} - ${a.patient_first_name || ''} ${a.patient_last_name || ''}`}
                      >
                        <span className="appt-time">
                          {new Date(a.start_time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className="appt-title">{a.title || a.category_name || 'Appointment'}</span>
                        {(a.patient_first_name || a.patient_last_name) && (
                          <span className="appt-patient">{a.patient_first_name} {a.patient_last_name}</span>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {view === 'month' && (
        <div className="calendar-month">
          <div className="month-header">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="month-day-name">{d}</div>
            ))}
          </div>
          <div className="month-grid">
            {(() => {
              const year = currentDate.getFullYear();
              const month = currentDate.getMonth();
              const first = new Date(year, month, 1);
              const last = new Date(year, month + 1, 0);
              const startPad = (first.getDay() + 6) % 7;
              const daysInMonth = last.getDate();
              const cells = [];
              for (let i = 0; i < startPad; i++) cells.push(<div key={`pad-${i}`} className="month-cell empty" />);
              for (let d = 1; d <= daysInMonth; d++) {
                const date = new Date(year, month, d);
                const dayAppts = appointments.filter((a) => formatDate(new Date(a.start_time)) === formatDate(date));
                cells.push(
                  <div key={d} className="month-cell">
                    <span className="month-day-num">{d}</span>
                    {dayAppts.length > 0 && (
                      <div className="month-appts">
                        {dayAppts.slice(0, 3).map((a) => (
                          <div key={a.id} className="month-appt" style={{ backgroundColor: a.category_color || '#3B82F6' }}>
                            {a.category_name || 'Appt'}
                          </div>
                        ))}
                        {dayAppts.length > 3 && <span className="month-more">+{dayAppts.length - 3}</span>}
                      </div>
                    )}
                  </div>
                );
              }
              return cells;
            })()}
          </div>
        </div>
      )}

      {view === 'year' && (
        <div className="calendar-year">
          {Array.from({ length: 12 }, (_, m) => {
            const d = new Date(currentDate.getFullYear(), m, 1);
            const monthAppts = appointments.filter((a) => {
              const ad = new Date(a.start_time);
              return ad.getMonth() === m && ad.getFullYear() === currentDate.getFullYear();
            });
            return (
              <div key={m} className="year-month">
                <h3>{d.toLocaleDateString('en-GB', { month: 'long' })}</h3>
                <p className="year-count">{monthAppts.length} appointments</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
