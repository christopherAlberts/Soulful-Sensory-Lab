import { useState, useEffect, Fragment, useRef } from 'react';
import axios from 'axios';
import AppointmentForm from '../components/AppointmentForm';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import './Calendar.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';
const TOUCH_DRAG_DELAY_MS = 400;
const TOUCH_DRAG_MOVE_THRESHOLD = 10;

const VIEWS = ['day', 'week', 'month', 'year'];

function formatDate(d) {
  return d.toISOString().slice(0, 10);
}

function isSameLocalDay(d1, d2) {
  return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
}

function getWeekStart(d) {
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

export default function Calendar() {
  const { user } = useAuth();
  const canEdit = user?.canEdit !== false;
  const { get, updateSetting } = useSettings();
  const [view, setView] = useState('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [appointments, setAppointments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [formSlot, setFormSlot] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const selectedCategoryIds = get('calendar_categories');
  const sidebarOpen = get('sidebar_open');
  const showTimeslots = get('calendar_timeslots');
  const showWeekends = get('calendar_show_weekends');
  const startHour = get('calendar_start_hour') ?? 7;
  const timeInterval = get('calendar_time_interval') ?? 60;
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [isNarrow, setIsNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 920);
  const touchDragRef = useRef({ timer: null, data: null, active: false, startX: 0, startY: 0, target: null });

  const toggleTimeslots = () => {
    const next = !showTimeslots;
    updateSetting('calendar_timeslots', next).catch(() => {});
  };

  useEffect(() => {
    const check = () => setIsNarrow(window.innerWidth <= 920);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const fetchData = () => {
    let start, end;
    const d = new Date(currentDate);
    if (view === 'day') {
      start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
      end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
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

  const totalMinutes = 18 * 60;
  const numSlots = Math.floor(totalMinutes / timeInterval);
  const slots = Array.from({ length: numSlots }, (_, i) => {
    const mins = startHour * 60 + i * timeInterval;
    return { hour: Math.floor(mins / 60) % 24, minute: mins % 60 };
  });
  const slotHeight = Math.round(72 * timeInterval / 60);
  const days = view === 'week' ? (() => {
    const allDays = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(currentDate);
      d.setDate(d.getDate() - d.getDay() + 1 + i);
      return d;
    });
    return showWeekends ? allDays : allDays.filter((d) => {
      const day = d.getDay();
      return day !== 0 && day !== 6;
    });
  })() : view === 'day' ? [new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate())] : [];

  const visibleCategoryIds = selectedCategoryIds && selectedCategoryIds.length > 0
    ? selectedCategoryIds
    : categories.map((c) => c.id);

  const filteredAppointments = appointments.filter((a) =>
    visibleCategoryIds.includes(a.category_id)
  );

  const toggleCategory = (id) => {
    const allIds = categories.map((c) => c.id);
    const ids = selectedCategoryIds && selectedCategoryIds.length > 0 ? [...selectedCategoryIds] : allIds;
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    updateSetting('calendar_categories', next).catch(() => {});
  };

  const selectAllCategories = () => {
    const all = categories.map((c) => c.id);
    updateSetting('calendar_categories', all).catch(() => {});
  };

  const showOnlyPrivate = () => {
    const privateCat = categories.find((c) => /^private$/i.test((c.name || '').trim()));
    if (privateCat) {
      updateSetting('calendar_categories', [privateCat.id]).catch(() => {});
    }
  };

  const toggleSidebar = () => {
    updateSetting('sidebar_open', !sidebarOpen).catch(() => {});
  };

  const handleToolbarCategoriesClick = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 920px)').matches) {
      setMobileCategoriesOpen((p) => !p);
    } else {
      toggleSidebar();
    }
  };

  const toggleMobileCategories = () => setMobileCategoriesOpen((p) => !p);

  const CategoryFilterContent = () => (
    <>
      <h3 className="sidebar-title">Categories</h3>
      <div className="sidebar-category-actions">
        <button className="sidebar-select-all" onClick={selectAllCategories}>Select all</button>
        <button className="sidebar-show-private" onClick={showOnlyPrivate}>Show only private</button>
      </div>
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

  const getAppointmentsForSlot = (day, slot) => {
    const slotStart = new Date(day);
    slotStart.setHours(slot.hour, slot.minute, 0, 0);
    const slotEnd = new Date(slotStart.getTime() + timeInterval * 60 * 1000);
    return filteredAppointments.filter((a) => {
      const start = new Date(a.start_time);
      return start >= slotStart && start < slotEnd;
    });
  };

  const handleAppointmentDragStart = (e, appointment) => {
    e.dataTransfer.setData('application/json', JSON.stringify({
      id: appointment.id,
      start_time: appointment.start_time,
      end_time: appointment.end_time,
    }));
    e.dataTransfer.effectAllowed = 'move';
    e.target.classList.add('appointment-dragging');
  };

  const handleAppointmentDragEnd = (e) => {
    e.target.classList.remove('appointment-dragging');
  };

  const handleSlotDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    e.currentTarget.classList.add('day-slot-drag-over');
  };

  const handleSlotDragLeave = (e) => {
    e.currentTarget.classList.remove('day-slot-drag-over');
  };

  const performSlotDrop = async (apptData, day, slot) => {
    const { id, start_time, end_time } = apptData;
    const durationMs = new Date(end_time) - new Date(start_time);
    const newStart = new Date(day);
    newStart.setHours(slot.hour, slot.minute, 0, 0);
    const newEnd = new Date(newStart.getTime() + durationMs);
    try {
      await axios.patch(`${API_URL}/appointments/${id}`, {
        start_time: newStart.toISOString(),
        end_time: newEnd.toISOString(),
      });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to move appointment');
    }
  };

  const handleSlotDrop = async (e, day, slot) => {
    e.preventDefault();
    e.currentTarget.classList.remove('day-slot-drag-over');
    const data = e.dataTransfer?.getData('application/json');
    if (!data) return;
    performSlotDrop(JSON.parse(data), day, slot);
  };

  const handleListColumnDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    e.currentTarget.classList.add('day-list-column-drag-over');
  };

  const handleListColumnDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      e.currentTarget.classList.remove('day-list-column-drag-over');
    }
  };

  const performMonthCellDrop = async (apptData, targetDate) => {
    const { id, start_time, end_time } = apptData;
    const oldStart = new Date(start_time);
    const durationMs = new Date(end_time) - oldStart;
    const newStart = new Date(targetDate);
    newStart.setHours(oldStart.getHours(), oldStart.getMinutes(), 0, 0);
    const newEnd = new Date(newStart.getTime() + durationMs);
    try {
      await axios.patch(`${API_URL}/appointments/${id}`, {
        start_time: newStart.toISOString(),
        end_time: newEnd.toISOString(),
      });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to move appointment');
    }
  };

  const handleMonthCellDrop = async (e, targetDate) => {
    e.preventDefault();
    e.currentTarget.classList.remove('month-cell-drag-over');
    const data = e.dataTransfer?.getData('application/json');
    if (!data) return;
    performMonthCellDrop(JSON.parse(data), targetDate);
  };

  const performListColumnDrop = async (apptData, day, insertAfterIndex = -1) => {
    const { id, start_time, end_time } = apptData;
    const durationMs = new Date(end_time) - new Date(start_time);
    const dayApptsFull = dayApptsFiltered(day).sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
    const draggedIdx = dayApptsFull.findIndex((a) => a.id === id);
    const dayAppts = dayApptsFull.filter((a) => a.id !== id);
    const adjustedIndex = draggedIdx >= 0 && draggedIdx < insertAfterIndex ? insertAfterIndex - 1 : insertAfterIndex;
    let newStart;
    if (dayAppts.length === 0 || adjustedIndex <= 0) {
      const d = new Date(day);
      d.setHours(startHour, 0, 0, 0);
      newStart = d;
    } else if (adjustedIndex >= dayAppts.length) {
      const lastEnd = new Date(dayAppts[dayAppts.length - 1].end_time);
      newStart = new Date(lastEnd);
    } else {
      const prevEnd = new Date(dayAppts[adjustedIndex - 1].end_time);
      const nextStart = new Date(dayAppts[adjustedIndex].start_time);
      const slotStart = prevEnd.getTime();
      const slotEnd = nextStart.getTime();
      const latestStart = slotEnd - durationMs;
      newStart = new Date(Math.max(slotStart, latestStart));
    }
    const newEnd = new Date(newStart.getTime() + durationMs);
    try {
      await axios.patch(`${API_URL}/appointments/${id}`, {
        start_time: newStart.toISOString(),
        end_time: newEnd.toISOString(),
      });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to move appointment');
    }
  };

  const handleListColumnDrop = async (e, day, insertAfterIndex = -1) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget?.closest('.day-list-column')?.classList.remove('day-list-column-drag-over');
    const data = e.dataTransfer?.getData('application/json');
    if (!data) return;
    performListColumnDrop(JSON.parse(data), day, insertAfterIndex);
  };

  const handleTouchStart = (e, appointment) => {
    if (touchDragRef.current.active) return;
    const touch = e.touches[0];
    touchDragRef.current.startX = touch.clientX;
    touchDragRef.current.startY = touch.clientY;
    touchDragRef.current.clientX = touch.clientX;
    touchDragRef.current.clientY = touch.clientY;
    touchDragRef.current.timer = setTimeout(() => {
      touchDragRef.current.data = { id: appointment.id, start_time: appointment.start_time, end_time: appointment.end_time };
      touchDragRef.current.active = true;
      touchDragRef.current.target = e.target;
      touchDragRef.current.clientX = touch.clientX;
      touchDragRef.current.clientY = touch.clientY;
      e.target.classList.add('appointment-dragging');
    }, TOUCH_DRAG_DELAY_MS);
  };

  const handleTouchMove = (e) => {
    if (touchDragRef.current.active && e.touches[0]) {
      touchDragRef.current.clientX = e.touches[0].clientX;
      touchDragRef.current.clientY = e.touches[0].clientY;
    } else if (touchDragRef.current.timer && e.touches[0]) {
      const dx = Math.abs(e.touches[0].clientX - touchDragRef.current.startX);
      const dy = Math.abs(e.touches[0].clientY - touchDragRef.current.startY);
      if (dx > TOUCH_DRAG_MOVE_THRESHOLD || dy > TOUCH_DRAG_MOVE_THRESHOLD) {
        clearTimeout(touchDragRef.current.timer);
        touchDragRef.current.timer = null;
      }
    }
  };

  const handleTouchEnd = (e) => {
    if (touchDragRef.current.timer) {
      clearTimeout(touchDragRef.current.timer);
      touchDragRef.current.timer = null;
    }
    if (!touchDragRef.current.active) return;
    touchDragRef.current.target?.classList.remove('appointment-dragging');
    const { data, clientX, clientY } = touchDragRef.current;
    touchDragRef.current = { timer: null, data: null, active: false, startX: 0, startY: 0, target: null };
    if (!data) return;
    const el = document.elementFromPoint(clientX, clientY);
    if (!el) return;
    const dropTarget = el.closest('[data-drop-type]');
    if (!dropTarget) return;
    const dropType = dropTarget.getAttribute('data-drop-type');
    if (dropType === 'slot') {
      const dayStr = dropTarget.getAttribute('data-drop-day');
      const hour = parseInt(dropTarget.getAttribute('data-drop-hour'), 10);
      const minute = parseInt(dropTarget.getAttribute('data-drop-minute') || '0', 10);
      if (dayStr && !isNaN(hour)) performSlotDrop(data, new Date(dayStr), { hour, minute });
    } else if (dropType === 'list') {
      const dayStr = dropTarget.getAttribute('data-drop-day');
      const idx = parseInt(dropTarget.getAttribute('data-drop-index'), 10);
      if (dayStr) performListColumnDrop(data, new Date(dayStr), isNaN(idx) ? -1 : idx);
    } else if (dropType === 'month') {
      const dateStr = dropTarget.getAttribute('data-drop-date');
      if (dateStr) performMonthCellDrop(data, new Date(dateStr));
    }
  };

  const handleTouchCancel = (e) => {
    if (touchDragRef.current.timer) {
      clearTimeout(touchDragRef.current.timer);
      touchDragRef.current.timer = null;
    }
    touchDragRef.current.target?.classList?.remove('appointment-dragging');
    touchDragRef.current.active = false;
    touchDragRef.current.data = null;
    touchDragRef.current.target = null;
  };

  if (loading) return <div className="calendar-loading">Loading calendar...</div>;

  const dayApptsFiltered = (date) =>
    filteredAppointments.filter((a) => isSameLocalDay(new Date(a.start_time), date));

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
          {canEdit && (
            <button className="calendar-add-btn" onClick={() => {
              setSelectedAppointment(null);
              setFormSlot({ startTime: new Date() });
              setShowAppointmentForm(true);
            }}>
              + New Appointment
            </button>
          )}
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
          {canEdit && (
            <button
              className="calendar-add-btn calendar-add-btn-mobile"
              onClick={() => {
                setSelectedAppointment(null);
                setFormSlot({ startTime: new Date() });
                setShowAppointmentForm(true);
              }}
            >
              + New Appointment
            </button>
          )}
          <div
            className={`calendar-grid calendar-grid-${view} ${showTimeslots ? 'calendar-grid-timeslots' : 'calendar-grid-list'}`}
            data-days={days.length}
            style={showTimeslots ? { gridTemplateRows: `${isNarrow ? 48 : 52}px repeat(${slots.length}, ${slotHeight}px)` } : undefined}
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
              slots.map((slot, idx) => (
                <Fragment key={idx}>
                  <div className="time-slot">
                    {String(slot.hour).padStart(2, '0')}:{String(slot.minute).padStart(2, '0')}
                  </div>
                  {days.map((day) => {
                    const slotAppts = getAppointmentsForSlot(day, slot);
                    return (
                      <div
                        key={`${day.toISOString()}-${idx}`}
                        className="day-slot"
                        data-drop-type="slot"
                        data-drop-day={day.toISOString()}
                        data-drop-hour={slot.hour}
                        data-drop-minute={slot.minute}
                        onClick={() => {
                          if (canEdit && slotAppts.length === 0) {
                            setSelectedAppointment(null);
                            setFormSlot({ date: new Date(day), hour: slot.hour, minute: slot.minute });
                            setShowAppointmentForm(true);
                          }
                        }}
                        onDragOver={canEdit ? handleSlotDragOver : undefined}
                        onDragLeave={canEdit ? handleSlotDragLeave : undefined}
                        onDrop={canEdit ? (e) => handleSlotDrop(e, day, slot) : undefined}
                      >
                        {slotAppts.map((a) => (
                          <div
                            key={a.id}
                            className="appointment-block"
                            draggable={canEdit}
                            onDragStart={canEdit ? (e) => handleAppointmentDragStart(e, a) : undefined}
                            onDragEnd={canEdit ? handleAppointmentDragEnd : undefined}
                            onTouchStart={canEdit ? (e) => handleTouchStart(e, a) : undefined}
                            onTouchMove={handleTouchMove}
                            onTouchEnd={handleTouchEnd}
                            onTouchCancel={handleTouchCancel}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedAppointment(a);
                              setShowAppointmentForm(canEdit);
                            }}
                            style={{ backgroundColor: a.category_color || '#3B82F6' }}
                            title={`${a.category_name || 'Appointment'}${a.patient_first_name || a.patient_last_name ? ` — ${a.patient_first_name || ''} ${a.patient_last_name || ''}` : ''}${a.title ? ` — ${a.title}` : ''}${canEdit ? ' (drag to move, click to edit)' : ''}`}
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
                      data-drop-type="list"
                      data-drop-day={day.toISOString()}
                      data-drop-index={dayAppts.length}
                      onClick={() => {
                        if (canEdit) {
                          setSelectedAppointment(null);
                          setFormSlot({ date: new Date(day), hour: startHour, minute: 0 });
                          setShowAppointmentForm(true);
                        }
                      }}
                      onDragOver={canEdit ? handleListColumnDragOver : undefined}
                      onDragLeave={canEdit ? handleListColumnDragLeave : undefined}
                      onDrop={canEdit ? (e) => handleListColumnDrop(e, day, dayAppts.length) : undefined}
                    >
                      {dayAppts.map((a, idx) => (
                        <Fragment key={a.id}>
                          <div
                            className="day-list-drop-zone"
                            data-drop-type="list"
                            data-drop-day={day.toISOString()}
                            data-drop-index={idx}
                            onClick={(e) => e.stopPropagation()}
                            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.classList.add('day-list-drop-zone-active'); }}
                            onDragLeave={(e) => { e.currentTarget.classList.remove('day-list-drop-zone-active'); }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              e.currentTarget.classList.remove('day-list-drop-zone-active');
                              handleListColumnDrop(e, day, idx);
                            }}
                          />
                          <div
                            className="appointment-block appointment-block-drop-target"
                            data-drop-type="list"
                            data-drop-day={day.toISOString()}
                            data-drop-index={idx}
                            draggable={canEdit}
                            onDragStart={canEdit ? (e) => handleAppointmentDragStart(e, a) : undefined}
                            onDragEnd={canEdit ? handleAppointmentDragEnd : undefined}
                            onTouchStart={canEdit ? (e) => handleTouchStart(e, a) : undefined}
                            onTouchMove={handleTouchMove}
                            onTouchEnd={handleTouchEnd}
                            onTouchCancel={handleTouchCancel}
                            onDragOver={canEdit ? (e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.classList.add('appointment-block-drag-over'); } : undefined}
                            onDragLeave={canEdit ? (e) => { e.currentTarget.classList.remove('appointment-block-drag-over'); } : undefined}
                            onDrop={canEdit ? (e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              e.currentTarget.classList.remove('appointment-block-drag-over');
                              handleListColumnDrop(e, day, idx);
                            } : undefined}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedAppointment(a);
                              setShowAppointmentForm(canEdit);
                            }}
                            style={{ backgroundColor: a.category_color || '#3B82F6' }}
                            title={`${a.category_name || 'Appointment'}${a.patient_first_name || a.patient_last_name ? ` — ${a.patient_first_name || ''} ${a.patient_last_name || ''}` : ''}${a.title ? ` — ${a.title}` : ''}${canEdit ? ' (drag to move, click to edit)' : ''}`}
                          >
                            <span className="appt-time">
                              {new Date(a.start_time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <span className="appt-title">{a.title || a.category_name || 'Appointment'}</span>
                            {(a.patient_first_name || a.patient_last_name) && (
                              <span className="appt-patient">{[a.patient_first_name, a.patient_last_name].filter(Boolean).join(' ')}</span>
                            )}
                          </div>
                        </Fragment>
                      ))}
                      <div
                        className="day-list-drop-zone day-list-drop-zone-last"
                        data-drop-type="list"
                        data-drop-day={day.toISOString()}
                        data-drop-index={dayAppts.length}
                        onClick={(e) => e.stopPropagation()}
                        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.classList.add('day-list-drop-zone-active'); }}
                        onDragLeave={(e) => { e.currentTarget.classList.remove('day-list-drop-zone-active'); }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          e.currentTarget.classList.remove('day-list-drop-zone-active');
                          handleListColumnDrop(e, day, dayAppts.length);
                        }}
                      />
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
          {canEdit && (
            <button
              className="calendar-add-btn calendar-add-btn-mobile"
              onClick={() => {
                setSelectedAppointment(null);
                setFormSlot({ startTime: new Date() });
                setShowAppointmentForm(true);
              }}
            >
              + New Appointment
            </button>
          )}
          <div className={`calendar-month ${!showWeekends ? 'calendar-month-no-weekends' : ''}`}>
            {(showWeekends ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']).map((d) => (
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
                const isWeekend = padDate.getDay() === 0 || padDate.getDay() === 6;
                cells.push(
                  <div
                    key={`pad-${i}`}
                    className={`month-cell empty month-cell-clickable${isWeekend ? ' month-cell-weekend' : ''}`}
                    data-drop-type="month"
                    data-drop-date={padDate.toISOString()}
                    onClick={() => { setCurrentDate(padDate); setView('day'); }}
                    title="Click to view this day"
                    onDragOver={canEdit ? (e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.classList.add('month-cell-drag-over'); } : undefined}
                    onDragLeave={canEdit ? (e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.classList.remove('month-cell-drag-over'); } : undefined}
                    onDrop={canEdit ? (e) => { e.stopPropagation(); handleMonthCellDrop(e, padDate); } : undefined}
                  >
                    {padDate.getDate()}
                  </div>
                );
              }
              for (let d = 1; d <= daysInMonth; d++) {
                const date = new Date(year, month, d);
                const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                const dayAppts = dayApptsFiltered(date);
                cells.push(
                  <div
                    key={d}
                    className={`month-cell month-cell-clickable${isWeekend ? ' month-cell-weekend' : ''}`}
                    data-drop-type="month"
                    data-drop-date={date.toISOString()}
                    onClick={() => { setCurrentDate(new Date(date)); setView('day'); }}
                    title="Click to view this day"
                    onDragOver={canEdit ? (e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.classList.add('month-cell-drag-over'); } : undefined}
                    onDragLeave={canEdit ? (e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.classList.remove('month-cell-drag-over'); } : undefined}
                    onDrop={canEdit ? (e) => { e.stopPropagation(); handleMonthCellDrop(e, date); } : undefined}
                  >
                    <span className="month-day-num">{d}</span>
                    {dayAppts.length > 0 && (
                      <div className="month-appts">
                        {dayAppts.slice(0, 3).map((a) => (
                          <div
                            key={a.id}
                            className="month-appt"
                            draggable={canEdit}
                            onDragStart={canEdit ? (e) => handleAppointmentDragStart(e, a) : undefined}
                            onDragEnd={canEdit ? handleAppointmentDragEnd : undefined}
                            onTouchStart={canEdit ? (e) => handleTouchStart(e, a) : undefined}
                            onTouchMove={handleTouchMove}
                            onTouchEnd={handleTouchEnd}
                            onTouchCancel={handleTouchCancel}
                            style={{ backgroundColor: a.category_color || '#3B82F6' }}
                            title={`${a.category_name || 'Appointment'} — ${[a.patient_first_name, a.patient_last_name].filter(Boolean).join(' ') || 'No patient'}${canEdit ? ' (drag to move, click to edit)' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedAppointment(a);
                              setShowAppointmentForm(canEdit);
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
                const isWeekend = padDate.getDay() === 0 || padDate.getDay() === 6;
                cells.push(
                  <div
                    key={`end-${i}`}
                    className={`month-cell empty month-cell-clickable${isWeekend ? ' month-cell-weekend' : ''}`}
                    data-drop-type="month"
                    data-drop-date={padDate.toISOString()}
                    onClick={() => { setCurrentDate(padDate); setView('day'); }}
                    title="Click to view this day"
                    onDragOver={canEdit ? (e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.classList.add('month-cell-drag-over'); } : undefined}
                    onDragLeave={canEdit ? (e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.classList.remove('month-cell-drag-over'); } : undefined}
                    onDrop={canEdit ? (e) => { e.stopPropagation(); handleMonthCellDrop(e, padDate); } : undefined}
                  >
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
          {canEdit && (
            <button
              className="calendar-add-btn calendar-add-btn-mobile"
              onClick={() => {
                setSelectedAppointment(null);
                setFormSlot({ startTime: new Date() });
                setShowAppointmentForm(true);
              }}
            >
              + New Appointment
            </button>
          )}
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
          onSave={() => {
            fetchData();
            axios.get(`${API_URL}/patients`).then((res) => setPatients(res.data)).catch(console.error);
          }}
          onClose={() => { setShowAppointmentForm(false); setFormSlot(null); setSelectedAppointment(null); }}
        />
      )}
    </div>
  );
}
