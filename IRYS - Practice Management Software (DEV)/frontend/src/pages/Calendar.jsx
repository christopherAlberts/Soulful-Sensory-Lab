import { useState, useEffect, Fragment } from 'react';
import axios from 'axios';
import AppointmentForm from '../components/AppointmentForm';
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
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [formSlot, setFormSlot] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState(() => {
    try {
      const saved = localStorage.getItem('iris_calendar_categories');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    try {
      const saved = localStorage.getItem('iris_sidebar_open');
      return saved !== null ? JSON.parse(saved) : true;
    } catch { return true; }
  });
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [isNarrow, setIsNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 768);
  const [showTimeslots, setShowTimeslots] = useState(() => {
    try {
      const saved = localStorage.getItem('iris_calendar_timeslots');
      return saved !== null ? JSON.parse(saved) : true;
    } catch { return true; }
  });

  const toggleTimeslots = () => {
    setShowTimeslots((prev) => {
      const next = !prev;
      localStorage.setItem('iris_calendar_timeslots', JSON.stringify(next));
      return next;
    });
  };

  useEffect(() => {
    const check = () => setIsNarrow(window.innerWidth <= 768);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const fetchData = () => {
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
  };

  useEffect(() => {
    fetchData();
  }, [view, currentDate]);

  useEffect(() => {
    if (showAppointmentForm) {
      axios.get(`${API_URL}/patients`).then((res) => setPatients(res.data)).catch(console.error);
    }
  }, [showAppointmentForm]);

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

  const hours = Array.from({ length: 18 }, (_, i) => i + 6);
  const days = view === 'week' ? Array.from({ length: 7 }, (_, i) => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - d.getDay() + 1 + i);
    return d;
  }) : view === 'day' ? [new Date(currentDate)] : [];

  const visibleCategoryIds = selectedCategoryIds && selectedCategoryIds.length > 0
    ? selectedCategoryIds
    : categories.map((c) => c.id);

  const filteredAppointments = appointments.filter((a) =>
    visibleCategoryIds.includes(a.category_id)
  );

  const toggleCategory = (id) => {
    setSelectedCategoryIds((prev) => {
      const allIds = categories.map((c) => c.id);
      const ids = prev && prev.length > 0 ? [...prev] : allIds;
      const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
      localStorage.setItem('iris_calendar_categories', JSON.stringify(next));
      return next;
    });
  };

  const selectAllCategories = () => {
    const all = categories.map((c) => c.id);
    setSelectedCategoryIds(all);
    localStorage.setItem('iris_calendar_categories', JSON.stringify(all));
  };

  const toggleSidebar = () => {
    setSidebarOpen((prev) => {
      const next = !prev;
      localStorage.setItem('iris_sidebar_open', JSON.stringify(next));
      return next;
    });
  };

  const handleToolbarCategoriesClick = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches) {
      setMobileCategoriesOpen((p) => !p);
    } else {
      toggleSidebar();
    }
  };

  const toggleMobileCategories = () => setMobileCategoriesOpen((p) => !p);

  const CategoryFilterContent = () => (
    <>
      <h3 className="sidebar-title">Categories</h3>
      <button className="sidebar-select-all" onClick={selectAllCategories}>Select all</button>
      <div className="sidebar-categories">
        {categories.map((cat) => (
          <label key={cat.id} className="sidebar-category">
            <input
              type="checkbox"
              checked={visibleCategoryIds.includes(cat.id)}
              onChange={() => toggleCategory(cat.id)}
            />
            <span className="sidebar-category-color" style={{ backgroundColor: cat.color || '#3B82F6' }} />
            <span className="sidebar-category-name">{cat.name}</span>
          </label>
        ))}
      </div>
    </>
  );

  const getAppointmentsForSlot = (day, hour) => {
    const dayStart = new Date(day);
    dayStart.setHours(hour, 0, 0, 0);
    const dayEnd = new Date(day);
    dayEnd.setHours(hour + 1, 0, 0, 0);
    return filteredAppointments.filter((a) => {
      const start = new Date(a.start_time);
      return start >= dayStart && start < dayEnd;
    });
  };

  if (loading) return <div className="calendar-loading">Loading calendar...</div>;

  const dayApptsFiltered = (date) =>
    filteredAppointments.filter((a) => formatDate(new Date(a.start_time)) === formatDate(date));

  const monthApptsFiltered = (m) =>
    filteredAppointments.filter((a) => {
      const ad = new Date(a.start_time);
      return ad.getMonth() === m && ad.getFullYear() === currentDate.getFullYear();
    });

  return (
    <div className="calendar">
      <div className="calendar-toolbar">
        <div className="calendar-toolbar-left">
          {!sidebarOpen && !mobileCategoriesOpen && (view === 'day' || view === 'week' || view === 'month' || view === 'year') && (
            <button className="calendar-sidebar-toggle-inline" onClick={handleToolbarCategoriesClick} title="Show categories">
              Categories
            </button>
          )}
        </div>
        <div className="calendar-toolbar-center">
          <div className="calendar-nav">
            <button onClick={() => nav(-1)}>←</button>
            <button onClick={() => setCurrentDate(new Date())}>Today</button>
            <button onClick={() => nav(1)}>→</button>
          </div>
          <h2 className="calendar-title">{title()}</h2>
        </div>
        <div className="calendar-toolbar-right">
          <button className="calendar-add-btn" onClick={() => { setFormSlot(null); setSelectedAppointment(null); setShowAppointmentForm(true); }}>
            + New Appointment
          </button>
          <div className="calendar-views">
            {VIEWS.map((v) => (
              <button key={v} className={view === v ? 'active' : ''} onClick={() => setView(v)}>
                {v.charAt(0).toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {(view === 'day' || view === 'week') && (
        <div className="calendar-wrapper">
          <div className="calendar-sidebar-wrap">
            <div className={`calendar-sidebar calendar-sidebar-desktop ${sidebarOpen ? 'open' : 'closed'}`}>
              {sidebarOpen && (
                <>
                  <button className="sidebar-close" onClick={toggleSidebar} title="Close categories" aria-label="Close categories">×</button>
                  <CategoryFilterContent />
                </>
              )}
            </div>
            <div className={`calendar-sidebar-mobile ${mobileCategoriesOpen ? 'open' : ''}`}>
              <button className="sidebar-mobile-toggle" onClick={toggleMobileCategories}>
                Categories {mobileCategoriesOpen ? '▲' : '▼'}
              </button>
              {mobileCategoriesOpen && (
                <div className="sidebar-mobile-content">
                  <CategoryFilterContent />
                </div>
              )}
            </div>
          </div>
          <div
            className={`calendar-grid calendar-grid-${view} ${showTimeslots ? 'calendar-grid-timeslots' : 'calendar-grid-list'}`}
            style={{ gridTemplateColumns: `50px repeat(${days.length}, minmax(0, 1fr))` }}
          >
            <div className="time-header">
              <button
                type="button"
                className="calendar-timeslot-toggle"
                onClick={toggleTimeslots}
                title={showTimeslots ? 'Switch to list view (no time slots)' : 'Switch to time slots view'}
                aria-label={showTimeslots ? 'Switch to list view' : 'Switch to time slots view'}
              >
                {showTimeslots ? '☰' : '🕐'}
              </button>
            </div>
            {days.map((day) => (
              <div
                key={day.toISOString()}
                className="day-header day-header-clickable"
                onClick={() => { setCurrentDate(new Date(day)); setView('day'); }}
                title="Click to view this day"
              >
                <span className="day-header-weekday">{day.toLocaleDateString('en-GB', { weekday: isNarrow ? 'short' : 'long' })}</span>
                <span className="day-header-date">{day.getDate()}</span>
              </div>
            ))}
            {showTimeslots ? (
              hours.map((h) => (
                <Fragment key={h}>
                  <div className="time-slot">
                    {String(h).padStart(2, '0')}:00
                  </div>
                  {days.map((day) => {
                    const slotAppts = getAppointmentsForSlot(day, h);
                    return (
                      <div
                        key={`${day.toISOString()}-${h}`}
                        className="day-slot"
                        onClick={() => {
                          if (slotAppts.length === 0) {
                            setSelectedAppointment(null);
                            setFormSlot({ date: new Date(day), hour: h });
                            setShowAppointmentForm(true);
                          }
                        }}
                      >
                        {slotAppts.map((a) => (
                          <div
                            key={a.id}
                            className="appointment-block"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedAppointment(a);
                              setShowAppointmentForm(true);
                            }}
                            style={{ backgroundColor: a.category_color || '#3B82F6' }}
                            title={`${a.category_name || 'Appointment'}${a.patient_first_name || a.patient_last_name ? ` — ${a.patient_first_name || ''} ${a.patient_last_name || ''}` : ''}${a.title ? ` — ${a.title}` : ''} (click to edit)`}
                          >
                            <span className="appt-time">
                              {new Date(a.start_time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <span className="appt-title">{a.title || a.category_name || 'Appointment'}</span>
                            {(a.patient_first_name || a.patient_last_name) && (
                              <span className="appt-patient">{[a.patient_first_name, a.patient_last_name].filter(Boolean).join(' ')}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </Fragment>
              ))
            ) : (
              <>
                <div className="day-list-spacer" />
                {days.map((day) => {
                  const dayAppts = dayApptsFiltered(day).sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
                  return (
                    <div
                      key={day.toISOString()}
                      className="day-list-column"
                      onClick={() => {
                        setSelectedAppointment(null);
                        setFormSlot({ date: new Date(day), hour: 9 });
                        setShowAppointmentForm(true);
                      }}
                    >
                      {dayAppts.map((a) => (
                        <div
                          key={a.id}
                          className="appointment-block"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAppointment(a);
                            setShowAppointmentForm(true);
                          }}
                          style={{ backgroundColor: a.category_color || '#3B82F6' }}
                          title={`${a.category_name || 'Appointment'}${a.patient_first_name || a.patient_last_name ? ` — ${a.patient_first_name || ''} ${a.patient_last_name || ''}` : ''}${a.title ? ` — ${a.title}` : ''} (click to edit)`}
                        >
                          <span className="appt-time">
                            {new Date(a.start_time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <span className="appt-title">{a.title || a.category_name || 'Appointment'}</span>
                          {(a.patient_first_name || a.patient_last_name) && (
                            <span className="appt-patient">{[a.patient_first_name, a.patient_last_name].filter(Boolean).join(' ')}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      )}

      {view === 'month' && (
        <div className="calendar-wrapper">
          <div className="calendar-sidebar-wrap">
            <div className={`calendar-sidebar calendar-sidebar-desktop ${sidebarOpen ? 'open' : 'closed'}`}>
              {sidebarOpen && (
                <>
                  <button className="sidebar-close" onClick={toggleSidebar} title="Close categories" aria-label="Close categories">×</button>
                  <CategoryFilterContent />
                </>
              )}
            </div>
            <div className={`calendar-sidebar-mobile ${mobileCategoriesOpen ? 'open' : ''}`}>
              <button className="sidebar-mobile-toggle" onClick={toggleMobileCategories}>
                Categories {mobileCategoriesOpen ? '▲' : '▼'}
              </button>
              {mobileCategoriesOpen && (
                <div className="sidebar-mobile-content">
                  <CategoryFilterContent />
                </div>
              )}
            </div>
          </div>
          <div className="calendar-month">
            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => (
              <div key={d} className="month-day-name">{d.slice(0, 3)}</div>
            ))}
            {(() => {
              const year = currentDate.getFullYear();
              const month = currentDate.getMonth();
              const first = new Date(year, month, 1);
              const last = new Date(year, month + 1, 0);
              const startPad = (first.getDay() + 6) % 7;
              const daysInMonth = last.getDate();
              const cells = [];
              for (let i = 0; i < startPad; i++) {
                const padDate = new Date(year, month, -startPad + i + 1);
                cells.push(
                  <div key={`pad-${i}`} className="month-cell empty month-cell-clickable" onClick={() => { setCurrentDate(padDate); setView('day'); }} title="Click to view this day">
                    {padDate.getDate()}
                  </div>
                );
              }
              for (let d = 1; d <= daysInMonth; d++) {
                const date = new Date(year, month, d);
                const dayAppts = dayApptsFiltered(date);
                cells.push(
                  <div
                    key={d}
                    className="month-cell month-cell-clickable"
                    onClick={() => { setCurrentDate(new Date(date)); setView('day'); }}
                    title="Click to view this day"
                  >
                    <span className="month-day-num">{d}</span>
                    {dayAppts.length > 0 && (
                      <div className="month-appts">
                        {dayAppts.slice(0, 3).map((a) => (
                          <div
                            key={a.id}
                            className="month-appt"
                            style={{ backgroundColor: a.category_color || '#3B82F6' }}
                            title={`${a.category_name || 'Appointment'} — ${[a.patient_first_name, a.patient_last_name].filter(Boolean).join(' ') || 'No patient'} (click to edit)`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedAppointment(a);
                              setShowAppointmentForm(true);
                            }}
                          >
                            {a.category_name || 'Appt'}
                            {[a.patient_first_name, a.patient_last_name].filter(Boolean).length > 0 && (
                              <span className="month-appt-patient"> — {[a.patient_first_name, a.patient_last_name].filter(Boolean).join(' ')}</span>
                            )}
                          </div>
                        ))}
                        {dayAppts.length > 3 && <span className="month-more">+{dayAppts.length - 3}</span>}
                      </div>
                    )}
                  </div>
                );
              }
              const totalCells = Math.ceil((startPad + daysInMonth) / 7) * 7;
              const endPad = totalCells - startPad - daysInMonth;
              for (let i = 0; i < endPad; i++) {
                const padDate = new Date(year, month, daysInMonth + i + 1);
                cells.push(
                  <div key={`end-${i}`} className="month-cell empty month-cell-clickable" onClick={() => { setCurrentDate(padDate); setView('day'); }} title="Click to view this day">
                    {padDate.getDate()}
                  </div>
                );
              }
              return cells;
            })()}
        </div>
        </div>
      )}

      {view === 'year' && (
        <div className="calendar-wrapper">
          <div className="calendar-sidebar-wrap">
            <div className={`calendar-sidebar calendar-sidebar-desktop ${sidebarOpen ? 'open' : 'closed'}`}>
              {sidebarOpen && (
                <>
                  <button className="sidebar-close" onClick={toggleSidebar} title="Close categories" aria-label="Close categories">×</button>
                  <CategoryFilterContent />
                </>
              )}
            </div>
            <div className={`calendar-sidebar-mobile ${mobileCategoriesOpen ? 'open' : ''}`}>
              <button className="sidebar-mobile-toggle" onClick={toggleMobileCategories}>
                Categories {mobileCategoriesOpen ? '▲' : '▼'}
              </button>
              {mobileCategoriesOpen && (
                <div className="sidebar-mobile-content">
                  <CategoryFilterContent />
                </div>
              )}
            </div>
          </div>
          <div className="calendar-year">
          {Array.from({ length: 12 }, (_, m) => {
            const d = new Date(currentDate.getFullYear(), m, 1);
            const monthAppts = monthApptsFiltered(m);
            return (
              <div
                key={m}
                className="year-month"
                onClick={() => {
                  setCurrentDate(new Date(currentDate.getFullYear(), m, 1));
                  setView('month');
                }}
              >
                <h3>{d.toLocaleDateString('en-GB', { month: 'long' })}</h3>
                <p className="year-count">{monthAppts.length} appointments</p>
                <span className="year-month-hint">Click to view month</span>
              </div>
            );
          })}
        </div>
        </div>
      )}

      {showAppointmentForm && (
        <AppointmentForm
          categories={categories}
          patients={patients}
          initialSlot={selectedAppointment ? null : formSlot}
          appointment={selectedAppointment}
          onSave={fetchData}
          onClose={() => { setShowAppointmentForm(false); setFormSlot(null); setSelectedAppointment(null); }}
        />
      )}
    </div>
  );
}
