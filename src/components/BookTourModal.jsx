import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../utils/function';
import {
    FiCalendar, FiClock, FiVideo, FiMapPin, FiX, FiCheckCircle,
    FiUsers, FiPhone, FiMail, FiUser, FiShield, FiArrowRight
} from 'react-icons/fi';
import { FaCrown } from 'react-icons/fa';

const DEFAULT_SLOTS = [
    '10:00 AM - 11:00 AM',
    '11:30 AM - 12:30 PM',
    '02:00 PM - 03:00 PM',
    '04:00 PM - 05:00 PM',
    '06:00 PM - 07:00 PM'
];

const EVENT_TYPES = [
    'Wedding / Reception',
    'Engagement Ceremony',
    'Birthday Celebration',
    'Corporate Conference',
    'Family Gathering',
    'Cultural / Religious'
];

const getTomorrowDateString = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
};

const getTodayDateString = () => {
    return new Date().toISOString().split('T')[0];
};

const BookTourModal = ({ isOpen, onClose, venue, user, onRequireLogin, onSuccess }) => {
    const [tourType, setTourType] = useState('in_person');
    const [tourDate, setTourDate] = useState(getTomorrowDateString());
    const [timeSlot, setTimeSlot] = useState('');
    const [slots, setSlots] = useState(DEFAULT_SLOTS.map(s => ({ slot: s, available: true })));
    const [loadingSlots, setLoadingSlots] = useState(false);

    const [eventType, setEventType] = useState('Wedding / Reception');
    const [guestCount, setGuestCount] = useState(2);
    const [visitorName, setVisitorName] = useState('');
    const [visitorPhone, setVisitorPhone] = useState('');
    const [visitorEmail, setVisitorEmail] = useState('');
    const [notes, setNotes] = useState('');

    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [confirmedTour, setConfirmedTour] = useState(null);

    useEffect(() => {
        if (user) {
            setVisitorName(prev => prev || user.name || '');
            setVisitorPhone(prev => prev || user.phone || '');
            setVisitorEmail(prev => prev || user.email || '');
        }
    }, [user]);

    useEffect(() => {
        if (!isOpen || !venue?._id || !tourDate) return;

        let cancelled = false;
        const fetchSlots = async () => {
            setLoadingSlots(true);
            try {
                const res = await axios.get(`${API_URL}/tours/slots`, {
                    params: { venueId: venue._id, date: tourDate }
                });
                if (!cancelled && res.data?.slots) {
                    setSlots(res.data.slots);
                    const firstAvail = res.data.slots.find(s => s.available);
                    setTimeSlot(prev => {
                        const stillAvail = res.data.slots.find(s => s.slot === prev && s.available);
                        return stillAvail ? prev : (firstAvail ? firstAvail.slot : '');
                    });
                }
            } catch (err) {
                if (!cancelled) {
                    setSlots(DEFAULT_SLOTS.map(s => ({ slot: s, available: true })));
                    setTimeSlot(prev => prev || DEFAULT_SLOTS[0]);
                }
            } finally {
                if (!cancelled) setLoadingSlots(false);
            }
        };

        fetchSlots();
        return () => { cancelled = true; };
    }, [isOpen, venue?._id, tourDate]);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        if (!user) {
            onClose();
            if (onRequireLogin) onRequireLogin();
            return;
        }

        if (!tourDate || !timeSlot) {
            setErrorMsg('Please select a date and an available time slot.');
            return;
        }
        if (!visitorName.trim() || !visitorPhone.trim()) {
            setErrorMsg('Please provide your name and mobile number.');
            return;
        }

        setSubmitting(true);
        try {
            const res = await axios.post(`${API_URL}/tours`, {
                mahalId: venue._id,
                userId: user.id || user._id,
                tourType,
                tourDate,
                timeSlot,
                eventType,
                guestCount: tourType === 'video' ? null : (Number(guestCount) || 2),
                visitorName: visitorName.trim(),
                visitorPhone: visitorPhone.trim(),
                visitorEmail: visitorEmail.trim(),
                notes: notes.trim()
            });

            setConfirmedTour(res.data.tour);
            if (onSuccess) onSuccess(res.data.tour);
        } catch (err) {
            setErrorMsg(err.response?.data?.message || 'Unable to schedule tour. Please try another slot.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleResetAndClose = () => {
        setConfirmedTour(null);
        setErrorMsg('');
        setNotes('');
        onClose();
    };

    const inputStyle = {
        width: '100%',
        padding: '10px 14px',
        borderRadius: '12px',
        border: '1.5px solid #e2e8f0',
        fontSize: '0.88rem',
        color: '#0f172a',
        background: '#ffffff',
        outline: 'none',
        boxSizing: 'border-box',
        transition: 'border-color 0.2s ease'
    };

    const labelStyle = {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '0.76rem',
        fontWeight: 700,
        color: '#334155',
        marginBottom: '6px',
        letterSpacing: '0.01em'
    };

    return (
        <div
            onClick={handleResetAndClose}
            style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.72)',
                backdropFilter: 'blur(6px)',
                zIndex: 9999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px',
                overflowY: 'auto'
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    width: '100%',
                    maxWidth: '620px',
                    maxHeight: '92vh',
                    overflowY: 'auto',
                    background: '#ffffff',
                    borderRadius: '24px',
                    boxShadow: '0 25px 60px -12px rgba(0, 0, 0, 0.45)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    fontFamily: 'inherit'
                }}
            >
                {/* Header */}
                <div
                    style={{
                        background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, #4c0519 100%)',
                        padding: '22px 24px',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '12px',
                        position: 'sticky',
                        top: 0,
                        zIndex: 2
                    }}
                >
                    <div>
                        <div
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                letterSpacing: '0.08em',
                                color: '#fbcfe8',
                                marginBottom: '6px'
                            }}
                        >
                            <FaCrown size={11} style={{ color: '#fbbf24' }} />
                            <span>Complimentary Guided Visit</span>
                        </div>
                        <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#ffffff' }}>
                            Book a Venue Tour
                        </h3>
                        <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: 'rgba(255,255,255,0.78)' }}>
                            {venue?.mahalName} {venue?.city ? `• ${venue.city}` : ''}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleResetAndClose}
                        aria-label="Close modal"
                        style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            border: '1px solid rgba(255,255,255,0.2)',
                            background: 'rgba(255,255,255,0.1)',
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            flexShrink: 0
                        }}
                    >
                        <FiX size={18} />
                    </button>
                </div>

                {/* Body */}
                <div style={{ padding: '24px' }}>
                    {confirmedTour ? (
                        <div style={{ textAlign: 'center', padding: '12px 4px' }}>
                            <div
                                style={{
                                    width: '64px',
                                    height: '64px',
                                    borderRadius: '50%',
                                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                    color: '#ffffff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    margin: '0 auto 16px auto',
                                    boxShadow: '0 10px 25px rgba(16, 185, 129, 0.35)'
                                }}
                            >
                                <FiCheckCircle size={32} />
                            </div>
                            <h4 style={{ margin: '0 0 6px 0', fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                                Tour Request Submitted!
                            </h4>
                            <p style={{ margin: '0 0 20px 0', fontSize: '0.86rem', color: '#64748b', lineHeight: 1.5 }}>
                                The venue manager has been notified. You can track confirmation status anytime in your Profile under <strong>Venue Tours</strong>.
                            </p>

                            <div
                                style={{
                                    background: '#f8fafc',
                                    border: '1.5px solid #e2e8f0',
                                    borderRadius: '16px',
                                    padding: '16px',
                                    textAlign: 'left',
                                    marginBottom: '20px',
                                    display: 'grid',
                                    gap: '10px'
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                                    <span style={{ color: '#64748b' }}>Tour Format</span>
                                    <strong style={{ color: '#0f172a' }}>
                                        {confirmedTour.tourType === 'video' ? 'Live Video Tour' : 'In-Person Visit'}
                                    </strong>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                                    <span style={{ color: '#64748b' }}>Date</span>
                                    <strong style={{ color: '#0f172a' }}>{confirmedTour.tourDate}</strong>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                                    <span style={{ color: '#64748b' }}>Time Slot</span>
                                    <strong style={{ color: '#be123c' }}>{confirmedTour.timeSlot}</strong>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                                    <span style={{ color: '#64748b' }}>Status</span>
                                    <span
                                        style={{
                                            padding: '2px 10px',
                                            borderRadius: '9999px',
                                            background: '#fef3c7',
                                            color: '#92400e',
                                            fontWeight: 700,
                                            fontSize: '0.72rem',
                                            textTransform: 'uppercase'
                                        }}
                                    >
                                        {confirmedTour.status}
                                    </span>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleResetAndClose}
                                style={{
                                    width: '100%',
                                    padding: '13px 20px',
                                    borderRadius: '9999px',
                                    border: 'none',
                                    background: 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)',
                                    color: '#ffffff',
                                    fontWeight: 700,
                                    fontSize: '0.9rem',
                                    cursor: 'pointer'
                                }}
                            >
                                Done
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                            {/* Tour Mode Selector */}
                            <div>
                                <div style={labelStyle}>
                                    <span>1. Choose Tour Format</span>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
                                    {[
                                        {
                                            id: 'in_person',
                                            title: 'In-Person Walkthrough',
                                            desc: 'Visit the hall & meet the manager',
                                            icon: <FiMapPin size={18} />
                                        },
                                        {
                                            id: 'video',
                                            title: 'Live Video Tour',
                                            desc: 'Guided WhatsApp / Meet walkthrough',
                                            icon: <FiVideo size={18} />
                                        }
                                    ].map(mode => {
                                        const active = tourType === mode.id;
                                        return (
                                            <button
                                                key={mode.id}
                                                type="button"
                                                onClick={() => setTourType(mode.id)}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '12px',
                                                    padding: '14px',
                                                    borderRadius: '14px',
                                                    border: active ? '2px solid #be123c' : '1.5px solid #e2e8f0',
                                                    background: active ? 'linear-gradient(135deg, #fff1f2 0%, #ffffff 100%)' : '#ffffff',
                                                    textAlign: 'left',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s ease'
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        width: '40px',
                                                        height: '40px',
                                                        borderRadius: '11px',
                                                        background: active ? '#be123c' : '#f1f5f9',
                                                        color: active ? '#ffffff' : '#64748b',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        flexShrink: 0
                                                    }}
                                                >
                                                    {mode.icon}
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0f172a' }}>
                                                        {mode.title}
                                                    </div>
                                                    <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                                                        {mode.desc}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Date & Event Type */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
                                <div>
                                    <label style={labelStyle}>
                                        <FiCalendar size={14} style={{ color: '#be123c' }} />
                                        <span>Preferred Date *</span>
                                    </label>
                                    <input
                                        type="date"
                                        min={getTodayDateString()}
                                        value={tourDate}
                                        onChange={(e) => setTourDate(e.target.value)}
                                        required
                                        style={inputStyle}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>
                                        <FiUsers size={14} style={{ color: '#be123c' }} />
                                        <span>Event Type</span>
                                    </label>
                                    <select
                                        value={eventType}
                                        onChange={(e) => setEventType(e.target.value)}
                                        style={inputStyle}
                                    >
                                        {EVENT_TYPES.map(ev => (
                                            <option key={ev} value={ev}>{ev}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Time Slot Chips */}
                            <div>
                                <div style={{ ...labelStyle, justifyContent: 'space-between' }}>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <FiClock size={14} style={{ color: '#be123c' }} />
                                        <span>Select Available Time Slot *</span>
                                    </span>
                                    {loadingSlots && (
                                        <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 500 }}>
                                            Checking availability...
                                        </span>
                                    )}
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                    {slots.map(({ slot, available }) => {
                                        const selected = timeSlot === slot;
                                        return (
                                            <button
                                                key={slot}
                                                type="button"
                                                disabled={!available}
                                                onClick={() => setTimeSlot(slot)}
                                                style={{
                                                    padding: '9px 14px',
                                                    borderRadius: '10px',
                                                    border: selected
                                                        ? '1.5px solid #be123c'
                                                        : '1.5px solid #e2e8f0',
                                                    background: !available
                                                        ? '#f1f5f9'
                                                        : selected
                                                            ? 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)'
                                                            : '#ffffff',
                                                    color: !available
                                                        ? '#94a3b8'
                                                        : selected
                                                            ? '#ffffff'
                                                            : '#1e293b',
                                                    fontSize: '0.78rem',
                                                    fontWeight: selected ? 700 : 600,
                                                    cursor: available ? 'pointer' : 'not-allowed',
                                                    textDecoration: !available ? 'line-through' : 'none',
                                                    transition: 'all 0.15s ease'
                                                }}
                                            >
                                                {slot}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Visitor Details */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
                                <div>
                                    <label style={labelStyle}>
                                        <FiUser size={13} style={{ color: '#64748b' }} />
                                        <span>Your Name *</span>
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Full name"
                                        value={visitorName}
                                        onChange={(e) => setVisitorName(e.target.value)}
                                        required
                                        style={inputStyle}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>
                                        <FiPhone size={13} style={{ color: '#64748b' }} />
                                        <span>Mobile Number *</span>
                                    </label>
                                    <input
                                        type="tel"
                                        placeholder="+91 98765 43210"
                                        value={visitorPhone}
                                        onChange={(e) => setVisitorPhone(e.target.value)}
                                        required
                                        style={inputStyle}
                                    />
                                </div>
                                {tourType !== 'video' && (
                                    <div>
                                        <label style={labelStyle}>
                                            <FiUsers size={13} style={{ color: '#64748b' }} />
                                            <span>Visitors Coming</span>
                                        </label>
                                        <input
                                            type="number"
                                            min="1"
                                            max="20"
                                            value={guestCount}
                                            onChange={(e) => setGuestCount(e.target.value)}
                                            style={inputStyle}
                                        />
                                    </div>
                                )}
                            </div>

                            <div>
                                <label style={labelStyle}>
                                    <FiMail size={13} style={{ color: '#64748b' }} />
                                    <span>Email (for tour confirmation)</span>
                                </label>
                                <input
                                    type="email"
                                    placeholder="you@example.com"
                                    value={visitorEmail}
                                    onChange={(e) => setVisitorEmail(e.target.value)}
                                    style={inputStyle}
                                />
                            </div>

                            <div>
                                <label style={labelStyle}>
                                    <span>Questions or Areas to Inspect (Optional)</span>
                                </label>
                                <textarea
                                    rows={2}
                                    placeholder="e.g., Would like to see the bridal suite, dining hall, and parking entrance..."
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    style={{ ...inputStyle, resize: 'vertical' }}
                                />
                            </div>

                            {errorMsg && (
                                <div
                                    style={{
                                        padding: '10px 14px',
                                        borderRadius: '10px',
                                        background: '#fef2f2',
                                        border: '1px solid #fecaca',
                                        color: '#b91c1c',
                                        fontSize: '0.82rem',
                                        fontWeight: 600
                                    }}
                                >
                                    {errorMsg}
                                </div>
                            )}

                            {/* Footer */}
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    flexWrap: 'wrap',
                                    gap: '12px',
                                    paddingTop: '8px',
                                    borderTop: '1px solid #f1f5f9'
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', color: '#059669', fontWeight: 600 }}>
                                    <FiShield size={14} />
                                    <span>100% Free • No Booking Commitment</span>
                                </div>
                                <button
                                    type="submit"
                                    disabled={submitting || !timeSlot}
                                    style={{
                                        padding: '12px 24px',
                                        borderRadius: '9999px',
                                        border: 'none',
                                        background: submitting || !timeSlot
                                            ? '#cbd5e1'
                                            : 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)',
                                        color: '#ffffff',
                                        fontWeight: 700,
                                        fontSize: '0.88rem',
                                        cursor: submitting || !timeSlot ? 'not-allowed' : 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        boxShadow: submitting || !timeSlot ? 'none' : '0 8px 20px rgba(190, 18, 60, 0.28)'
                                    }}
                                >
                                    <span>{submitting ? 'Scheduling...' : 'Confirm Tour Request'}</span>
                                    <FiArrowRight size={15} />
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BookTourModal;
