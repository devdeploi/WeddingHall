import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { API_URL } from '../../utils/function';
import {
    FiCalendar, FiClock, FiVideo, FiMapPin, FiUser, FiPhone,
    FiCheckCircle, FiXCircle, FiEdit3, FiRefreshCw, FiExternalLink
} from 'react-icons/fi';

const DEFAULT_SLOTS = [
    '10:00 AM - 11:00 AM',
    '11:30 AM - 12:30 PM',
    '02:00 PM - 03:00 PM',
    '04:00 PM - 05:00 PM',
    '06:00 PM - 07:00 PM'
];

const STATUS_BADGES = {
    pending: { bg: '#fef3c7', color: '#92400e', border: '#fde68a', label: 'Pending' },
    confirmed: { bg: '#dcfce7', color: '#166534', border: '#bbf7d0', label: 'Confirmed' },
    rescheduled: { bg: '#e0f2fe', color: '#075985', border: '#bae6fd', label: 'Rescheduled' },
    completed: { bg: '#f1f5f9', color: '#334155', border: '#cbd5e1', label: 'Completed' },
    cancelled: { bg: '#fee2e2', color: '#991b1b', border: '#fecaca', label: 'Cancelled' },
    declined: { bg: '#fee2e2', color: '#991b1b', border: '#fecaca', label: 'Declined' }
};

const VendorTours = () => {
    const [tours, setTours] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('pending');
    const [actionModal, setActionModal] = useState(null); // { tour, mode: 'confirm' | 'reschedule' | 'decline' }
    const [meetingLink, setMeetingLink] = useState('');
    const [vendorNote, setVendorNote] = useState('');
    const [newDate, setNewDate] = useState('');
    const [newSlot, setNewSlot] = useState('');
    const [saving, setSaving] = useState(false);

    const getVendorId = () => {
        try {
            const stored = JSON.parse(localStorage.getItem('vendor_user'));
            return stored?.id || stored?._id || null;
        } catch {
            return null;
        }
    };

    const fetchTours = async () => {
        const vendorId = getVendorId();
        if (!vendorId) return;
        setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/tours/vendor/${vendorId}`);
            setTours(res.data.tours || []);
        } catch (err) {
            console.error('Failed to fetch vendor tours:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTours();
        const vendorId = getVendorId();
        if (!vendorId) return;

        const sock = io(API_URL.replace('/api', ''));
        sock.on('connect', () => sock.emit('join', vendorId));
        sock.on('newTourRequest', (tour) => {
            setTours(prev => [tour, ...prev.filter(t => t._id !== tour._id)]);
        });
        sock.on('tourStatusUpdated', (updated) => {
            setTours(prev => prev.map(t => (t._id === updated._id ? updated : t)));
        });

        return () => sock.close();
    }, []);

    const openModal = (tour, mode) => {
        setActionModal({ tour, mode });
        setMeetingLink(tour.meetingLink || '');
        setVendorNote(tour.vendorNote || '');
        setNewDate(tour.tourDate || '');
        setNewSlot(tour.timeSlot || DEFAULT_SLOTS[0]);
    };

    const handleQuickComplete = async (tourId) => {
        try {
            const res = await axios.patch(`${API_URL}/tours/${tourId}/status`, { status: 'completed' });
            setTours(prev => prev.map(t => (t._id === tourId ? res.data.tour : t)));
        } catch (err) {
            console.error(err);
        }
    };

    const handleSubmitAction = async (e) => {
        e.preventDefault();
        if (!actionModal) return;
        const { tour, mode } = actionModal;
        setSaving(true);
        try {
            const payload = { vendorNote: vendorNote.trim() };
            if (mode === 'confirm') {
                payload.status = 'confirmed';
                if (tour.tourType === 'video') {
                    payload.meetingLink = meetingLink.trim();
                }
            } else if (mode === 'reschedule') {
                payload.status = 'rescheduled';
                payload.tourDate = newDate;
                payload.timeSlot = newSlot;
            } else if (mode === 'decline') {
                payload.status = 'declined';
            }

            const res = await axios.patch(`${API_URL}/tours/${tour._id}/status`, payload);
            setTours(prev => prev.map(t => (t._id === tour._id ? res.data.tour : t)));
            setActionModal(null);
        } catch (err) {
            console.error('Failed to update tour:', err);
        } finally {
            setSaving(false);
        }
    };

    const counts = {
        all: tours.length,
        pending: tours.filter(t => t.status === 'pending').length,
        upcoming: tours.filter(t => ['confirmed', 'rescheduled'].includes(t.status)).length,
        completed: tours.filter(t => t.status === 'completed').length
    };

    const filteredTours = tours.filter(t => {
        if (filter === 'pending') return t.status === 'pending';
        if (filter === 'upcoming') return ['confirmed', 'rescheduled'].includes(t.status);
        if (filter === 'completed') return t.status === 'completed';
        return true;
    });

    return (
        <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto', paddingBottom: '100px' }}>
            {/* Header */}
            <div
                style={{
                    background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #4c0519 100%)',
                    borderRadius: '20px',
                    padding: '24px 28px',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '16px',
                    marginBottom: '24px',
                    boxShadow: '0 12px 30px rgba(15, 23, 42, 0.14)'
                }}
            >
                <div>
                    <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#fbcfe8', fontWeight: 700, marginBottom: '4px' }}>
                        Flexible Visit Scheduling
                    </div>
                    <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#ffffff' }}>
                        Venue Tour Requests
                    </h2>
                    <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: 'rgba(255,255,255,0.78)' }}>
                        Confirm in-person walkthroughs, share video tour links, or propose new visiting slots
                    </p>
                </div>
                <button
                    type="button"
                    onClick={fetchTours}
                    style={{
                        padding: '10px 18px',
                        borderRadius: '9999px',
                        border: '1px solid rgba(255,255,255,0.25)',
                        background: 'rgba(255,255,255,0.12)',
                        color: '#ffffff',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        cursor: 'pointer'
                    }}
                >
                    <FiRefreshCw size={14} /> Refresh
                </button>
            </div>

            {/* Filter Tabs */}
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '20px', paddingBottom: '4px' }}>
                {[
                    { id: 'pending', label: 'Pending Requests', count: counts.pending },
                    { id: 'upcoming', label: 'Confirmed & Rescheduled', count: counts.upcoming },
                    { id: 'completed', label: 'Completed', count: counts.completed },
                    { id: 'all', label: 'All Tours', count: counts.all }
                ].map(tab => {
                    const active = filter === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setFilter(tab.id)}
                            style={{
                                padding: '10px 18px',
                                borderRadius: '9999px',
                                border: active ? '1.5px solid #be123c' : '1.5px solid #e2e8f0',
                                background: active ? 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)' : '#ffffff',
                                color: active ? '#ffffff' : '#475569',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            <span>{tab.label}</span>
                            <span
                                style={{
                                    padding: '2px 8px',
                                    borderRadius: '9999px',
                                    background: active ? 'rgba(255,255,255,0.22)' : '#f1f5f9',
                                    color: active ? '#ffffff' : '#0f172a',
                                    fontSize: '0.72rem'
                                }}
                            >
                                {tab.count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Tour List */}
            {loading ? (
                <div style={{ padding: '48px', textAlign: 'center', background: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', color: '#64748b' }}>
                    Loading tour requests...
                </div>
            ) : filteredTours.length === 0 ? (
                <div style={{ padding: '56px 24px', textAlign: 'center', background: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0' }}>
                    <FiCalendar size={40} style={{ color: '#cbd5e1', marginBottom: '12px' }} />
                    <h4 style={{ margin: '0 0 6px 0', fontWeight: 700, color: '#0f172a' }}>No Tours in This View</h4>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b' }}>
                        When customers request an in-person or video tour, they will appear here.
                    </p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
                    {filteredTours.map(tour => {
                        const badge = STATUS_BADGES[tour.status] || STATUS_BADGES.pending;
                        return (
                            <div
                                key={tour._id}
                                style={{
                                    background: '#ffffff',
                                    borderRadius: '18px',
                                    padding: '20px',
                                    border: '1.5px solid #e2e8f0',
                                    boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    gap: '14px'
                                }}
                            >
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                                        <div>
                                            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#be123c', display: 'inline-flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
                                                {tour.tourType === 'video' ? <FiVideo size={13} /> : <FiMapPin size={13} />}
                                                <span>{tour.tourType === 'video' ? 'LIVE VIDEO TOUR' : 'IN-PERSON VISIT'}</span>
                                            </div>
                                            <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                                                {tour.mahalId?.mahalName || 'Venue'}
                                            </h4>
                                        </div>
                                        <span
                                            style={{
                                                padding: '4px 10px',
                                                borderRadius: '9999px',
                                                background: badge.bg,
                                                color: badge.color,
                                                border: `1px solid ${badge.border}`,
                                                fontSize: '0.7rem',
                                                fontWeight: 700,
                                                textTransform: 'uppercase'
                                            }}
                                        >
                                            {badge.label}
                                        </span>
                                    </div>

                                    <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.82rem', color: '#334155' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <FiUser size={14} style={{ color: '#64748b' }} />
                                            <strong>{tour.visitorName}</strong>
                                            {tour.tourType !== 'video' && tour.guestCount && (
                                                <span style={{ color: '#64748b' }}>({tour.guestCount} visitors)</span>
                                            )}
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <FiPhone size={14} style={{ color: '#64748b' }} />
                                            <span>{tour.visitorPhone}</span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <FiCalendar size={14} style={{ color: '#be123c' }} />
                                            <strong>{tour.tourDate}</strong>
                                            <FiClock size={14} style={{ color: '#be123c', marginLeft: '6px' }} />
                                            <strong>{tour.timeSlot}</strong>
                                        </div>
                                    </div>

                                    <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                                        <strong>Event:</strong> {tour.eventType}
                                        {tour.notes && (
                                            <div style={{ marginTop: '6px', padding: '8px 10px', background: '#fffbeb', borderRadius: '8px', color: '#78350f', fontSize: '0.78rem' }}>
                                                “{tour.notes}”
                                            </div>
                                        )}
                                    </div>

                                    {tour.meetingLink && (
                                        <a
                                            href={tour.meetingLink}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            style={{
                                                fontSize: '0.78rem',
                                                fontWeight: 700,
                                                color: '#059669',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '5px',
                                                textDecoration: 'none'
                                            }}
                                        >
                                            <FiExternalLink size={13} /> Video Link Attached
                                        </a>
                                    )}
                                </div>

                                {/* Actions */}
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '10px', borderTop: '1px solid #f1f5f9' }}>
                                    {['pending', 'rescheduled'].includes(tour.status) && (
                                        <button
                                            type="button"
                                            onClick={() => openModal(tour, 'confirm')}
                                            style={{
                                                flex: 1,
                                                padding: '8px 12px',
                                                borderRadius: '10px',
                                                border: 'none',
                                                background: '#10b981',
                                                color: '#ffffff',
                                                fontSize: '0.78rem',
                                                fontWeight: 700,
                                                cursor: 'pointer',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '5px'
                                            }}
                                        >
                                            <FiCheckCircle size={14} /> Confirm
                                        </button>
                                    )}
                                    {['pending', 'confirmed', 'rescheduled'].includes(tour.status) && (
                                        <button
                                            type="button"
                                            onClick={() => openModal(tour, 'reschedule')}
                                            style={{
                                                flex: 1,
                                                padding: '8px 12px',
                                                borderRadius: '10px',
                                                border: '1px solid #bae6fd',
                                                background: '#f0f9ff',
                                                color: '#0369a1',
                                                fontSize: '0.78rem',
                                                fontWeight: 700,
                                                cursor: 'pointer',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '5px'
                                            }}
                                        >
                                            <FiEdit3 size={14} /> Reschedule
                                        </button>
                                    )}
                                    {tour.status === 'confirmed' && (
                                        <button
                                            type="button"
                                            onClick={() => handleQuickComplete(tour._id)}
                                            style={{
                                                flex: 1,
                                                padding: '8px 12px',
                                                borderRadius: '10px',
                                                border: '1px solid #cbd5e1',
                                                background: '#f8fafc',
                                                color: '#0f172a',
                                                fontSize: '0.78rem',
                                                fontWeight: 700,
                                                cursor: 'pointer'
                                            }}
                                        >
                                            Mark Visited
                                        </button>
                                    )}
                                    {tour.status === 'pending' && (
                                        <button
                                            type="button"
                                            onClick={() => openModal(tour, 'decline')}
                                            style={{
                                                padding: '8px 12px',
                                                borderRadius: '10px',
                                                border: '1px solid #fecaca',
                                                background: '#fff1f2',
                                                color: '#be123c',
                                                fontSize: '0.78rem',
                                                fontWeight: 700,
                                                cursor: 'pointer',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '4px'
                                            }}
                                        >
                                            <FiXCircle size={14} /> Decline
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Action Modal (Pure Inline CSS) */}
            {actionModal && (
                <div
                    onClick={() => setActionModal(null)}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(15, 23, 42, 0.7)',
                        backdropFilter: 'blur(5px)',
                        zIndex: 9999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '16px'
                    }}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            width: '100%',
                            maxWidth: '460px',
                            background: '#ffffff',
                            borderRadius: '20px',
                            padding: '24px',
                            boxShadow: '0 25px 50px rgba(0,0,0,0.3)'
                        }}
                    >
                        <h4 style={{ margin: '0 0 6px 0', fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                            {actionModal.mode === 'confirm' && 'Confirm Venue Tour'}
                            {actionModal.mode === 'reschedule' && 'Propose New Tour Time'}
                            {actionModal.mode === 'decline' && 'Decline Tour Request'}
                        </h4>
                        <p style={{ margin: '0 0 18px 0', fontSize: '0.82rem', color: '#64748b' }}>
                            Visitor: <strong>{actionModal.tour.visitorName}</strong> ({actionModal.tour.tourDate} • {actionModal.tour.timeSlot})
                        </p>

                        <form onSubmit={handleSubmitAction} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            {actionModal.mode === 'confirm' && actionModal.tour.tourType === 'video' && (
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                                        Video Call Link (Google Meet / Zoom / WhatsApp)
                                    </label>
                                    <input
                                        type="url"
                                        placeholder="https://meet.google.com/..."
                                        value={meetingLink}
                                        onChange={(e) => setMeetingLink(e.target.value)}
                                        style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #e2e8f0', boxSizing: 'border-box' }}
                                    />
                                </div>
                            )}

                            {actionModal.mode === 'reschedule' && (
                                <>
                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                                            New Date
                                        </label>
                                        <input
                                            type="date"
                                            value={newDate}
                                            onChange={(e) => setNewDate(e.target.value)}
                                            required
                                            style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #e2e8f0', boxSizing: 'border-box' }}
                                        />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                                            New Time Slot
                                        </label>
                                        <select
                                            value={newSlot}
                                            onChange={(e) => setNewSlot(e.target.value)}
                                            style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #e2e8f0', boxSizing: 'border-box' }}
                                        >
                                            {DEFAULT_SLOTS.map(s => (
                                                <option key={s} value={s}>{s}</option>
                                            ))}
                                        </select>
                                    </div>
                                </>
                            )}

                            <div>
                                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                                    Note to Visitor (Optional)
                                </label>
                                <textarea
                                    rows={3}
                                    placeholder="Share parking instructions, gate number, or reason for change..."
                                    value={vendorNote}
                                    onChange={(e) => setVendorNote(e.target.value)}
                                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #e2e8f0', boxSizing: 'border-box' }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '6px' }}>
                                <button
                                    type="button"
                                    onClick={() => setActionModal(null)}
                                    style={{
                                        padding: '10px 18px',
                                        borderRadius: '9999px',
                                        border: '1px solid #e2e8f0',
                                        background: '#ffffff',
                                        color: '#475569',
                                        fontWeight: 700,
                                        fontSize: '0.84rem',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    style={{
                                        padding: '10px 22px',
                                        borderRadius: '9999px',
                                        border: 'none',
                                        background: actionModal.mode === 'decline' ? '#dc2626' : '#0f172a',
                                        color: '#ffffff',
                                        fontWeight: 700,
                                        fontSize: '0.84rem',
                                        cursor: saving ? 'not-allowed' : 'pointer'
                                    }}
                                >
                                    {saving ? 'Saving...' : 'Save Update'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default VendorTours;
