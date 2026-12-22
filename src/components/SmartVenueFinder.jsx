import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { FaWandMagicSparkles } from 'react-icons/fa6';
import {
    FaTimes,
    FaUsers,
    FaRupeeSign,
    FaMapMarkerAlt,
    FaStar,
    FaCheckCircle,
    FaArrowRight,
    FaArrowLeft,
    FaRing,
    FaBriefcase,
    FaBirthdayCake,
    FaRocket,
    FaGlassCheers,
    FaCalendarAlt,
    FaPaperPlane,
    FaCheck,
    FaExternalLinkAlt,
    FaExclamationCircle,
    FaSlidersH
} from 'react-icons/fa';
import axios from 'axios';
import { API_URL } from '../utils/function';
import './SmartVenueFinder.css';

const EVENT_TYPES = [
    {
        id: 'Wedding',
        name: 'Wedding',
        subtitle: 'Marriage & Mandapams',
        icon: FaRing,
        gradient: 'linear-gradient(135deg, #FF6B6B 0%, #EE5253 100%)',
        accent: '#dc2626',
        bgLight: '#FFF5F5'
    },
    {
        id: 'Corporate Offsite',
        name: 'Corporate',
        subtitle: 'Conferences & Summits',
        icon: FaBriefcase,
        gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        accent: '#2563eb',
        bgLight: '#EFF6FF'
    },
    {
        id: 'Birthday',
        name: 'Birthday',
        subtitle: 'Family & Milestones',
        icon: FaBirthdayCake,
        gradient: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)',
        accent: '#d97706',
        bgLight: '#FFFBEB'
    },
    {
        id: 'Product Launch',
        name: 'Product Launch',
        subtitle: 'Keynotes & Expos',
        icon: FaRocket,
        gradient: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
        accent: '#7c3aed',
        bgLight: '#FAF5FF'
    },
    {
        id: 'Reception',
        name: 'Reception / Gala',
        subtitle: 'Cocktails & Dinners',
        icon: FaGlassCheers,
        gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
        accent: '#059669',
        bgLight: '#ECFDF5'
    }
];

const POPULAR_CITIES = ['Chennai', 'Coimbatore', 'Madurai', 'Trichy', 'Salem', 'Bangalore'];
const GUEST_PRESETS = [50, 150, 300, 500, 1000];
const BUDGET_PRESETS = [
    { label: '₹50k', value: 50000 },
    { label: '₹1 Lakh', value: 100000 },
    { label: '₹2.5 Lakh', value: 250000 },
    { label: '₹5 Lakh', value: 500000 },
    { label: '₹10 Lakh+', value: 1000000 }
];

const VENUE_FEATURES = [
    { id: 'luxury', label: 'Luxury / Central AC' },
    { id: 'food', label: 'In-house Catering' },
    { id: 'parking', label: 'Spacious Vehicle Parking' },
    { id: 'corporate', label: 'Corporate Tech (Wi-Fi, AV)' }
];

const STEPS = [
    { num: 1, label: 'Event Occasion' },
    { num: 2, label: 'Guests & Budget' },
    { num: 3, label: 'Location & Date' },
    { num: 4, label: 'Top Recommendations' }
];

const getStoredUser = () => {
    try {
        const rawUser = localStorage.getItem('user');
        return rawUser ? JSON.parse(rawUser) : null;
    } catch {
        return null;
    }
};

const createInitialInquiryForm = () => {
    const user = getStoredUser();
    return {
        userName: user?.fullName || '',
        userPhone: user?.phone || '',
        userEmail: user?.email || '',
        notes: ''
    };
};

const SmartVenueFinder = ({ show, onClose }) => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState(null);
    const [errors, setErrors] = useState({});

    // Form criteria
    const [formData, setFormData] = useState({
        eventType: 'Wedding',
        guests: '150',
        budget: '100000',
        city: '',
        eventDate: '',
        isDateFlexible: false,
        priority: []
    });

    // Venues selected for broadcast quote inquiry
    const [selectedVenueIds, setSelectedVenueIds] = useState([]);

    // Lead Capture Form
    const [inquiryForm, setInquiryForm] = useState(createInitialInquiryForm);

    const [inquiryLoading, setInquiryLoading] = useState(false);
    const [inquirySubmitted, setInquirySubmitted] = useState(false);
    const [contactedVenues, setContactedVenues] = useState([]);

    // Prevent background body scroll & completely hide navbar while modal is open
    useEffect(() => {
        const navElements = document.querySelectorAll('nav, header, [style*="zIndex: 2000"], [style*="z-index: 2000"]');
        if (show) {
            document.body.style.overflow = 'hidden';
            document.body.classList.add('modal-smart-finder-open');
            navElements.forEach(el => {
                el.style.setProperty('display', 'none', 'important');
            });
        } else {
            document.body.style.overflow = 'unset';
            document.body.classList.remove('modal-smart-finder-open');
            navElements.forEach(el => {
                el.style.display = '';
            });
        }
        return () => {
            document.body.style.overflow = 'unset';
            document.body.classList.remove('modal-smart-finder-open');
            navElements.forEach(el => {
                el.style.display = '';
            });
        };
    }, [show]);

    const handleClose = () => {
        setStep(1);
        setResults(null);
        setErrors({});
        setInquirySubmitted(false);
        setInquiryForm(createInitialInquiryForm());
        onClose();
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        const nextValue = type === 'checkbox' ? checked : value;

        setFormData(prev => ({
            ...prev,
            [name]: nextValue
        }));

        setErrors(prev => {
            const next = { ...prev };
            if (name === 'isDateFlexible' && checked) {
                delete next.eventDate;
            } else if ((name === 'guests' || name === 'budget') && value !== '' && Number(value) <= 0) {
                next[name] = name === 'guests'
                    ? 'Guest count must be greater than 0.'
                    : 'Rental budget must be greater than ₹0.';
            } else {
                delete next[name];
            }
            return next;
        });
    };

    const handleInquiryChange = (e) => {
        setInquiryForm({
            ...inquiryForm,
            [e.target.name]: e.target.value
        });
    };

    const validateStep = (currentStep) => {
        const newErrors = {};

        if (currentStep === 2) {
            const guestCount = Number(formData.guests);
            if (!formData.guests.toString().trim() || Number.isNaN(guestCount) || guestCount <= 0) {
                newErrors.guests = 'Please enter or select a guest count greater than 0.';
            }

            const budgetAmount = Number(formData.budget);
            if (!formData.budget.toString().trim() || Number.isNaN(budgetAmount) || budgetAmount <= 0) {
                newErrors.budget = 'Please enter or select a rental budget greater than ₹0.';
            }
        }

        if (currentStep === 3) {
            if (!formData.city || !formData.city.trim()) {
                newErrors.city = 'Please enter or select a preferred location.';
            }
            if (!formData.isDateFlexible && !formData.eventDate) {
                newErrors.eventDate = 'Please select an event date or check "My event dates are flexible".';
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleNext = () => {
        if (!validateStep(step)) return;
        setStep(prev => Math.min(4, prev + 1));
    };

    const handlePrev = () => {
        setErrors({});
        setStep(prev => Math.max(1, prev - 1));
    };

    const handleSelectVenue = (venueId) => {
        setSelectedVenueIds(prev =>
            prev.includes(venueId) ? prev.filter(id => id !== venueId) : [...prev, venueId]
        );
    };

    const handleToggleFeature = (featureId) => {
        setFormData(prev => {
            const current = Array.isArray(prev.priority) ? prev.priority : [];
            const exists = current.includes(featureId);
            return {
                ...prev,
                priority: exists ? current.filter(id => id !== featureId) : [...current, featureId]
            };
        });
    };

    const getTomorrowDate = () => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        return d.toISOString().split('T')[0];
    };

    const handleSubmit = async () => {
        if (!validateStep(3)) return;
        setLoading(true);
        try {
            const queryParams = {
                eventType: formData.eventType,
                guests: formData.guests,
                budget: formData.budget,
                city: formData.city,
                priority: Array.isArray(formData.priority) ? formData.priority.join(',') : formData.priority,
                ...(formData.eventDate && !formData.isDateFlexible ? { eventDate: formData.eventDate } : {})
            };

            const params = new URLSearchParams(queryParams).toString();
            const res = await axios.get(`${API_URL}/mahals/smart-match?${params}`);
            const data = res.data || [];
            setResults(data);

            setSelectedVenueIds(data.map(v => v._id));

            const formattedDate = formData.eventDate && !formData.isDateFlexible
                ? new Date(formData.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                : 'Flexible Date';
            setInquiryForm(prev => ({
                ...prev,
                notes: `Looking for venue availability for ${formData.eventType} (${formattedDate}). Expected: ${formData.guests || '150'} guests with budget ~₹${formData.budget ? Number(formData.budget).toLocaleString('en-IN') : '1,00,000'}. Please send your best quotation proposal.`
            }));

            setStep(4);
        } catch (error) {
            console.error('Smart Match Error:', error);
            alert('Something went wrong while finding venues. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleSendInquiry = async (e) => {
        e.preventDefault();
        if (selectedVenueIds.length === 0) {
            alert('Please select at least one venue to receive a quotation.');
            return;
        }
        if (!inquiryForm.userName.trim() || !inquiryForm.userPhone.trim()) {
            alert('Please provide your Name and Mobile Number.');
            return;
        }

        setInquiryLoading(true);
        try {
            const storedUser = getStoredUser();
            const userId = storedUser?._id || null;

            const payload = {
                venueIds: selectedVenueIds,
                userName: inquiryForm.userName,
                userPhone: inquiryForm.userPhone,
                userEmail: inquiryForm.userEmail,
                eventType: formData.eventType,
                eventDate: formData.isDateFlexible ? '' : formData.eventDate,
                guests: formData.guests,
                budget: formData.budget,
                city: formData.city,
                notes: inquiryForm.notes,
                userId
            };

            const res = await axios.post(`${API_URL}/mahals/smart-match/inquire`, payload);
            setContactedVenues(res.data.contactedVenues || []);
            setInquirySubmitted(true);
        } catch (error) {
            console.error('Broadcast Inquiry Error:', error);
            alert(error.response?.data?.msg || 'Failed to broadcast inquiry. Please try again.');
        } finally {
            setInquiryLoading(false);
        }
    };

    if (!show) return null;

    const formattedDisplayDate = formData.eventDate && !formData.isDateFlexible
        ? new Date(formData.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        : 'Flexible Date';

    return createPortal(
        <div className="svf-overlay">
            <div className="svf-dialog" role="dialog" aria-modal="true" aria-labelledby="svf-modal-title">
                {/* 1. Header */}
                <div className="svf-header">
                    <div className="d-flex align-items-center gap-3 position-relative" style={{ zIndex: 1 }}>
                        <div className="svf-brand-icon">
                            <FaWandMagicSparkles size={20} />
                        </div>
                        <div>
                            <div className="d-flex align-items-center flex-wrap gap-2">
                                <h5 id="svf-modal-title" className="svf-title">
                                    Help Me Find a Venue
                                </h5>
                                <span className="svf-ai-badge">AI Smart Matcher</span>
                            </div>
                            <span className="svf-subtitle">
                                Answer 3 quick questions to discover your best-matched venues &amp; get instant quotes
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleClose}
                        className="svf-close-btn"
                        aria-label="Close venue finder"
                        title="Close"
                    >
                        <FaTimes size={14} />
                    </button>
                </div>

                {/* 2. Stepper Progress Bar */}
                <div className="svf-stepper">
                    <div className="svf-stepper-track">
                        {STEPS.map((s, idx) => {
                            const isCurrent = step === s.num;
                            const isDone = step > s.num;
                            return (
                                <React.Fragment key={s.num}>
                                    <div className="d-flex align-items-center gap-2">
                                        <div
                                            className={`svf-step-circle ${isDone ? 'is-done' : isCurrent ? 'is-current' : ''}`}
                                        >
                                            {isDone ? <FaCheck size={10} /> : s.num}
                                        </div>
                                        <span
                                            className={`svf-step-label d-none d-sm-inline ${isDone ? 'is-done' : isCurrent ? 'is-current' : ''}`}
                                        >
                                            {s.label}
                                        </span>
                                    </div>
                                    {idx < STEPS.length - 1 && (
                                        <div
                                            className={`svf-step-connector d-none d-md-block ${step > idx + 1 ? 'is-done' : ''}`}
                                        />
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                </div>

                {/* 3. Modal Scrollable Body */}
                <div className="svf-body">
                    {/* STEP 1: EVENT TYPE */}
                    {step === 1 && (
                        <div className="svf-fade-in text-center mx-auto" style={{ maxWidth: '840px' }}>
                            <div className="mb-3">
                                <span className="svf-eyebrow">Step 1 of 3 · Occasion</span>
                                <h4 className="svf-heading">What kind of event are you hosting?</h4>
                                <p className="svf-lead">
                                    We tailor venue capacities, hall formats, and equipment recommendations for your occasion.
                                </p>
                            </div>

                            <div className="row g-3 justify-content-center mb-2">
                                {EVENT_TYPES.map((evt) => {
                                    const Icon = evt.icon;
                                    const isSelected = formData.eventType === evt.id;
                                    return (
                                        <div key={evt.id} className="col-6 col-md-4 col-lg">
                                            <div
                                                role="button"
                                                tabIndex={0}
                                                onClick={() => setFormData(prev => ({ ...prev, eventType: evt.id }))}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault();
                                                        setFormData(prev => ({ ...prev, eventType: evt.id }));
                                                    }
                                                }}
                                                className={`svf-event-card ${isSelected ? 'is-selected' : ''}`}
                                                style={{
                                                    backgroundColor: isSelected ? evt.bgLight : '#ffffff',
                                                    borderColor: isSelected ? evt.accent : undefined,
                                                    boxShadow: isSelected ? `0 14px 28px -10px ${evt.accent}38` : undefined
                                                }}
                                            >
                                                {isSelected && (
                                                    <div
                                                        style={{
                                                            position: 'absolute',
                                                            top: '10px',
                                                            right: '10px',
                                                            width: '20px',
                                                            height: '20px',
                                                            borderRadius: '50%',
                                                            backgroundColor: evt.accent,
                                                            color: '#ffffff',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            fontSize: '10px',
                                                            boxShadow: `0 2px 6px ${evt.accent}50`
                                                        }}
                                                    >
                                                        <FaCheck />
                                                    </div>
                                                )}

                                                <div
                                                    className="svf-event-icon"
                                                    style={{
                                                        background: evt.gradient,
                                                        boxShadow: `0 8px 18px -4px ${evt.accent}45`
                                                    }}
                                                >
                                                    <Icon size={24} />
                                                </div>

                                                <h6 className="fw-bold mb-1 text-dark" style={{ fontSize: '14.5px' }}>
                                                    {evt.name}
                                                </h6>
                                                <small style={{ color: '#64748b', fontSize: '11.5px', lineHeight: '1.35' }}>
                                                    {evt.subtitle}
                                                </small>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* STEP 2: GUESTS & BUDGET */}
                    {step === 2 && (
                        <div className="svf-fade-in mx-auto" style={{ maxWidth: '840px' }}>
                            <div className="text-center mb-3">
                                <span className="svf-eyebrow">Step 2 of 3 · Capacity &amp; Budget</span>
                                <h4 className="svf-heading">Guest Count &amp; Budget Range</h4>
                                <p className="svf-lead">
                                    We filter out halls that cannot accommodate your guests or exceed your planned budget.
                                </p>
                            </div>

                            <div className="svf-card">
                                <div className="row g-3">
                                    {/* Guest Count */}
                                    <div className="col-12 col-md-6">
                                        <div className="svf-field-block">
                                            <div className="d-flex justify-content-between align-items-center mb-2 gap-2 flex-wrap">
                                                <label htmlFor="svf-guests-input" className="svf-field-label">
                                                    <span className="svf-label-icon">
                                                        <FaUsers />
                                                    </span>
                                                    Expected Guests <span className="text-danger">*</span>
                                                </label>
                                                <span className="svf-value-pill">
                                                    {formData.guests || 0} guests
                                                </span>
                                            </div>

                                            <div className={`svf-input-wrap svf-number-wrap ${errors.guests ? 'is-invalid' : ''}`}>
                                                <span className="svf-input-prefix">
                                                    <FaUsers />
                                                </span>
                                                <input
                                                    id="svf-guests-input"
                                                    type="number"
                                                    name="guests"
                                                    min="1"
                                                    className="svf-input hide-spinners"
                                                    placeholder="e.g. 250"
                                                    value={formData.guests}
                                                    onChange={handleChange}
                                                    autoFocus
                                                />
                                                <span className="svf-input-suffix">Guests</span>
                                            </div>

                                            {errors.guests && (
                                                <div className="svf-error-msg">
                                                    <FaExclamationCircle size={13} />
                                                    <span>{errors.guests}</span>
                                                </div>
                                            )}

                                            <div className="d-flex flex-wrap gap-2 mt-3">
                                                {GUEST_PRESETS.map((count) => {
                                                    const isActive = formData.guests === count.toString();
                                                    return (
                                                        <button
                                                            key={count}
                                                            type="button"
                                                            onClick={() => {
                                                                setFormData(prev => ({ ...prev, guests: count.toString() }));
                                                                setErrors(prev => ({ ...prev, guests: undefined }));
                                                            }}
                                                            className={`svf-chip ${isActive ? 'is-active' : ''}`}
                                                        >
                                                            {count} guests
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Budget */}
                                    <div className="col-12 col-md-6">
                                        <div className="svf-field-block">
                                            <div className="d-flex justify-content-between align-items-center mb-2 gap-2 flex-wrap">
                                                <label htmlFor="svf-budget-input" className="svf-field-label">
                                                    <span className="svf-label-icon">
                                                        <FaRupeeSign />
                                                    </span>
                                                    Target Rental Budget <span className="text-danger">*</span>
                                                </label>
                                                <span className="svf-value-pill is-neutral">
                                                    ₹{formData.budget ? Number(formData.budget).toLocaleString('en-IN') : '0'}
                                                </span>
                                            </div>

                                            <div className={`svf-input-wrap svf-number-wrap ${errors.budget ? 'is-invalid' : ''}`}>
                                                <span className="svf-input-prefix">
                                                    <FaRupeeSign />
                                                </span>
                                                <input
                                                    id="svf-budget-input"
                                                    type="number"
                                                    name="budget"
                                                    min="1"
                                                    className="svf-input hide-spinners"
                                                    placeholder="e.g. 100000"
                                                    value={formData.budget}
                                                    onChange={handleChange}
                                                />
                                                <span className="svf-input-suffix">INR</span>
                                            </div>

                                            {errors.budget && (
                                                <div className="svf-error-msg">
                                                    <FaExclamationCircle size={13} />
                                                    <span>{errors.budget}</span>
                                                </div>
                                            )}

                                            <div className="d-flex flex-wrap gap-2 mt-3">
                                                {BUDGET_PRESETS.map((b) => {
                                                    const isActive = formData.budget === b.value.toString();
                                                    return (
                                                        <button
                                                            key={b.value}
                                                            type="button"
                                                            onClick={() => {
                                                                setFormData(prev => ({ ...prev, budget: b.value.toString() }));
                                                                setErrors(prev => ({ ...prev, budget: undefined }));
                                                            }}
                                                            className={`svf-chip ${isActive ? 'is-active' : ''}`}
                                                        >
                                                            {b.label}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STEP 3: LOCATION & DATE */}
                    {step === 3 && (
                        <div className="svf-fade-in mx-auto" style={{ maxWidth: '840px' }}>
                            <div className="text-center mb-3">
                                <span className="svf-eyebrow">Step 3 of 3 · Location &amp; Timing</span>
                                <h4 className="svf-heading">Preferred Location &amp; Event Date</h4>
                                <p className="svf-lead">
                                    We check real-time availability and proximity to your desired city or locality.
                                </p>
                            </div>

                            <div className="svf-card">
                                <div className="row g-3">
                                    {/* Location */}
                                    <div className="col-12 col-md-6">
                                        <div className="svf-field-block">
                                            <label htmlFor="svf-city-input" className="svf-field-label mb-2">
                                                <span className="svf-label-icon">
                                                    <FaMapMarkerAlt />
                                                </span>
                                                City / Preferred Area <span className="text-danger">*</span>
                                            </label>

                                            <div className={`svf-input-wrap ${errors.city ? 'is-invalid' : ''}`}>
                                                <span className="svf-input-prefix">
                                                    <FaMapMarkerAlt />
                                                </span>
                                                <input
                                                    id="svf-city-input"
                                                    type="text"
                                                    name="city"
                                                    className="svf-input"
                                                    placeholder="e.g. Chennai, Madurai, Anna Nagar..."
                                                    value={formData.city}
                                                    onChange={handleChange}
                                                    autoFocus
                                                />
                                            </div>

                                            {errors.city && (
                                                <div className="svf-error-msg">
                                                    <FaExclamationCircle size={13} />
                                                    <span>{errors.city}</span>
                                                </div>
                                            )}

                                            <div className="d-flex flex-wrap gap-2 mt-2 pt-1">
                                                {POPULAR_CITIES.map((c) => {
                                                    const isActive = formData.city.trim().toLowerCase() === c.toLowerCase();
                                                    return (
                                                        <button
                                                            key={c}
                                                            type="button"
                                                            onClick={() => {
                                                                setFormData(prev => ({ ...prev, city: c }));
                                                                setErrors(prev => ({ ...prev, city: undefined }));
                                                            }}
                                                            className={`svf-chip ${isActive ? 'is-active' : ''}`}
                                                        >
                                                            {c}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Event Date */}
                                    <div className="col-12 col-md-6">
                                        <div className="svf-field-block">
                                            <label htmlFor="svf-date-input" className="svf-field-label mb-2">
                                                <span className="svf-label-icon">
                                                    <FaCalendarAlt />
                                                </span>
                                                Event Date <span className="text-danger">*</span>
                                            </label>

                                            <div
                                                className={`svf-input-wrap ${errors.eventDate ? 'is-invalid' : ''} ${
                                                    formData.isDateFlexible ? 'is-disabled' : ''
                                                }`}
                                            >
                                                <span className="svf-input-prefix">
                                                    <FaCalendarAlt />
                                                </span>
                                                <input
                                                    id="svf-date-input"
                                                    type="date"
                                                    name="eventDate"
                                                    min={getTomorrowDate()}
                                                    disabled={formData.isDateFlexible}
                                                    className="svf-input"
                                                    value={formData.eventDate}
                                                    onChange={handleChange}
                                                />
                                            </div>

                                            {errors.eventDate && (
                                                <div className="svf-error-msg">
                                                    <FaExclamationCircle size={13} />
                                                    <span>{errors.eventDate}</span>
                                                </div>
                                            )}

                                            <label
                                                htmlFor="smartDateFlexible"
                                                className={`svf-toggle-box ${formData.isDateFlexible ? 'is-checked' : ''}`}
                                            >
                                                <input
                                                    className="form-check-input m-0"
                                                    type="checkbox"
                                                    id="smartDateFlexible"
                                                    name="isDateFlexible"
                                                    checked={formData.isDateFlexible}
                                                    onChange={handleChange}
                                                />
                                                <span className="small fw-medium text-dark">
                                                    My event dates are flexible
                                                </span>
                                            </label>
                                        </div>
                                    </div>

                                    {/* Must-Have Venue Feature Checkboxes */}
                                    <div className="col-12">
                                        <div className="svf-field-block">
                                            <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
                                                <span className="svf-field-label">
                                                    <span className="svf-label-icon">
                                                        <FaSlidersH />
                                                    </span>
                                                    Must-Have Venue Feature <span className="text-muted fw-normal">(Optional)</span>
                                                </span>
                                                {Array.isArray(formData.priority) && formData.priority.length > 0 && (
                                                    <span className="svf-value-pill">
                                                        {formData.priority.length} selected
                                                    </span>
                                                )}
                                            </div>

                                            <div className="row g-2">
                                                {VENUE_FEATURES.map((feat) => {
                                                    const isChecked = Array.isArray(formData.priority) && formData.priority.includes(feat.id);
                                                    return (
                                                        <div key={feat.id} className="col-12 col-sm-6 col-lg-3">
                                                            <label
                                                                htmlFor={`svf-feat-${feat.id}`}
                                                                className={`svf-feature-check ${isChecked ? 'is-checked' : ''}`}
                                                            >
                                                                <input
                                                                    id={`svf-feat-${feat.id}`}
                                                                    type="checkbox"
                                                                    className="form-check-input m-0 flex-shrink-0"
                                                                    checked={isChecked}
                                                                    onChange={() => handleToggleFeature(feat.id)}
                                                                />
                                                                <span className="svf-feature-check-label">{feat.label}</span>
                                                            </label>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STEP 4: RESULTS & BROADCAST QUOTE INQUIRY */}
                    {step === 4 && (
                        <div className="svf-fade-in mx-auto" style={{ maxWidth: '900px' }}>
                            <div className="text-center mb-4">
                                <span className="svf-eyebrow">Curated Shortlist</span>
                                <h4 className="svf-heading">Your Top 3 Best-Matching Venues</h4>
                                <div className="svf-summary-bar">
                                    <span className="svf-summary-pill">{formData.eventType}</span>
                                    <span className="svf-summary-pill">{formData.guests} guests</span>
                                    <span className="svf-summary-pill">
                                        Budget: ₹{formData.budget ? Number(formData.budget).toLocaleString('en-IN') : 'Flexible'}
                                    </span>
                                    <span className="svf-summary-pill">{formData.city}</span>
                                    <span className="svf-summary-pill">{formattedDisplayDate}</span>
                                </div>
                            </div>

                            {results && results.length > 0 ? (
                                <>
                                    {/* 3 Result Cards */}
                                    <div className="row g-3 mb-4">
                                        {results.map((venue, idx) => {
                                            const isSelected = selectedVenueIds.includes(venue._id);
                                            return (
                                                <div key={venue._id} className="col-12 col-md-4">
                                                    <div className={`svf-venue-card ${isSelected ? 'is-selected' : ''}`}>
                                                        {/* Image */}
                                                        <div className="svf-venue-img-wrap">
                                                            {idx === 0 && (
                                                                <div className="svf-best-badge">
                                                                    <FaStar size={10} /> #1 Best Match
                                                                </div>
                                                            )}
                                                            <div className="svf-match-badge">
                                                                {venue.matchScore}% Match
                                                            </div>
                                                            <img
                                                                src={`${API_URL.replace('/api', '')}/${venue.coverImage}`}
                                                                alt={venue.mahalName}
                                                                className="svf-venue-img"
                                                            />
                                                            <div className="svf-venue-img-overlay" />
                                                        </div>

                                                        {/* Content */}
                                                        <div
                                                            style={{
                                                                padding: '16px',
                                                                flex: 1,
                                                                display: 'flex',
                                                                flexDirection: 'column',
                                                                justifyContent: 'space-between'
                                                            }}
                                                        >
                                                            <div>
                                                                <h6
                                                                    className="fw-bold mb-1 text-truncate text-dark"
                                                                    style={{ fontSize: '15px' }}
                                                                    title={venue.mahalName}
                                                                >
                                                                    {venue.mahalName}
                                                                </h6>
                                                                <p className="small text-muted mb-3 text-truncate" style={{ fontSize: '12.5px' }}>
                                                                    <FaMapMarkerAlt className="text-danger me-1" size={11} />
                                                                    {venue.city}, {venue.district}
                                                                </p>

                                                                <div className="svf-metric-grid">
                                                                    <div>
                                                                        <span
                                                                            style={{
                                                                                fontSize: '10px',
                                                                                color: '#64748b',
                                                                                display: 'block',
                                                                                textTransform: 'uppercase',
                                                                                fontWeight: '700',
                                                                                letterSpacing: '0.04em'
                                                                            }}
                                                                        >
                                                                            Full-Day Rent
                                                                        </span>
                                                                        <span className="fw-bold text-danger" style={{ fontSize: '14px' }}>
                                                                            ₹{venue.fullDayPrice?.toLocaleString('en-IN')}
                                                                        </span>
                                                                    </div>
                                                                    <div className="text-end">
                                                                        <span
                                                                            style={{
                                                                                fontSize: '10px',
                                                                                color: '#64748b',
                                                                                display: 'block',
                                                                                textTransform: 'uppercase',
                                                                                fontWeight: '700',
                                                                                letterSpacing: '0.04em'
                                                                            }}
                                                                        >
                                                                            Seating
                                                                        </span>
                                                                        <span className="fw-bold text-dark" style={{ fontSize: '14px' }}>
                                                                            {venue.seatingCapacity} guests
                                                                        </span>
                                                                    </div>
                                                                </div>

                                                                <div className="d-flex flex-column gap-1 mb-3">
                                                                    {(venue.matchReasons || []).slice(0, 2).map((reason, rIdx) => (
                                                                        <span
                                                                            key={rIdx}
                                                                            style={{
                                                                                fontSize: '11.5px',
                                                                                color: '#059669',
                                                                                display: 'flex',
                                                                                alignItems: 'center',
                                                                                gap: '6px',
                                                                                fontWeight: '500'
                                                                            }}
                                                                        >
                                                                            <FaCheck size={9} /> {reason}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            </div>

                                                            <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                                                                <label
                                                                    style={{
                                                                        fontSize: '12.5px',
                                                                        fontWeight: '600',
                                                                        cursor: 'pointer',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        gap: '6px',
                                                                        color: '#0f172a'
                                                                    }}
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        className="form-check-input m-0"
                                                                        style={{ cursor: 'pointer' }}
                                                                        checked={isSelected}
                                                                        onChange={() => handleSelectVenue(venue._id)}
                                                                    />
                                                                    Request Quote
                                                                </label>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-sm btn-link p-0 text-danger text-decoration-none fw-bold d-inline-flex align-items-center gap-1"
                                                                    style={{ fontSize: '12px' }}
                                                                    onClick={() => {
                                                                        handleClose();
                                                                        navigate(`/venue/${venue._id}`);
                                                                    }}
                                                                >
                                                                    View Details <FaExternalLinkAlt size={9} />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Broadcast Quote Inquiry Form */}
                                    <div className="svf-inquiry-panel">
                                        {inquirySubmitted ? (
                                            <div className="text-center py-3 svf-fade-in">
                                                <div
                                                    style={{
                                                        width: '56px',
                                                        height: '56px',
                                                        borderRadius: '50%',
                                                        backgroundColor: '#d1fae5',
                                                        color: '#059669',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        marginBottom: '12px'
                                                    }}
                                                >
                                                    <FaCheckCircle size={28} />
                                                </div>
                                                <h5 className="fw-bold text-success mb-1">
                                                    Quote Requests Successfully Dispatched!
                                                </h5>
                                                <p className="small text-muted mb-3" style={{ maxWidth: '500px', margin: '0 auto' }}>
                                                    Your event requirements were broadcasted to:
                                                </p>
                                                <div className="d-flex justify-content-center flex-wrap gap-2 mb-3">
                                                    {contactedVenues.map((vName, idx) => (
                                                        <span key={idx} className="badge bg-white text-dark border px-3 py-2 rounded-pill fw-semibold">
                                                            ✓ {vName}
                                                        </span>
                                                    ))}
                                                </div>
                                                <p className="small text-muted mb-3">
                                                    The venue managers will call or email you directly with formal quotation breakdowns.
                                                </p>
                                                <button
                                                    type="button"
                                                    className="svf-btn-primary"
                                                    onClick={handleClose}
                                                >
                                                    Done
                                                </button>
                                            </div>
                                        ) : (
                                            <form onSubmit={handleSendInquiry}>
                                                <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                                                    <div>
                                                        <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                                                            <FaPaperPlane className="text-danger" />
                                                            Get Formal Quotations from {selectedVenueIds.length} Selected Venue(s)
                                                        </h6>
                                                        <small className="text-muted">
                                                            Venue managers will prepare and send custom pricing proposals directly to you.
                                                        </small>
                                                    </div>
                                                    <span className="svf-value-pill">
                                                        {selectedVenueIds.length} Selected
                                                    </span>
                                                </div>

                                                <div className="row g-2 mb-3">
                                                    <div className="col-12 col-md-4">
                                                        <input
                                                            type="text"
                                                            name="userName"
                                                            required
                                                            placeholder="Your Full Name *"
                                                            className="svf-inquiry-input"
                                                            value={inquiryForm.userName}
                                                            onChange={handleInquiryChange}
                                                        />
                                                    </div>
                                                    <div className="col-12 col-md-4">
                                                        <input
                                                            type="tel"
                                                            name="userPhone"
                                                            required
                                                            placeholder="Mobile Number *"
                                                            className="svf-inquiry-input"
                                                            value={inquiryForm.userPhone}
                                                            onChange={handleInquiryChange}
                                                        />
                                                    </div>
                                                    <div className="col-12 col-md-4">
                                                        <input
                                                            type="email"
                                                            name="userEmail"
                                                            placeholder="Email Address"
                                                            className="svf-inquiry-input"
                                                            value={inquiryForm.userEmail}
                                                            onChange={handleInquiryChange}
                                                        />
                                                    </div>
                                                    <div className="col-12">
                                                        <textarea
                                                            name="notes"
                                                            rows="2"
                                                            placeholder="Any special requirements..."
                                                            className="svf-inquiry-input"
                                                            value={inquiryForm.notes}
                                                            onChange={handleInquiryChange}
                                                        />
                                                    </div>
                                                </div>

                                                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                                                    <button
                                                        type="button"
                                                        className="svf-btn-secondary"
                                                        onClick={handlePrev}
                                                    >
                                                        <FaArrowLeft size={12} /> Refine Search
                                                    </button>
                                                    <button
                                                        type="submit"
                                                        className="svf-btn-primary"
                                                        disabled={inquiryLoading || selectedVenueIds.length === 0}
                                                    >
                                                        {inquiryLoading ? (
                                                            <>
                                                                <span className="spinner-border spinner-border-sm" />
                                                                Sending Inquiry...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <FaPaperPlane size={13} />
                                                                Send Quote Inquiry to All {selectedVenueIds.length} Venues
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </form>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="svf-card text-center py-5">
                                    <p className="text-muted mb-3">No venues found matching your exact criteria.</p>
                                    <button
                                        type="button"
                                        className="svf-btn-secondary"
                                        onClick={() => setStep(1)}
                                    >
                                        Adjust Requirements
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* 4. Fixed Pinned Footer */}
                {step < 4 && (
                    <div className="svf-footer">
                        {step > 1 ? (
                            <button
                                type="button"
                                className="svf-btn-secondary"
                                onClick={handlePrev}
                            >
                                <FaArrowLeft size={12} /> Back
                            </button>
                        ) : (
                            <span className="small text-muted fw-medium d-none d-sm-inline">
                                Takes under 30 seconds · Free instant quotes
                            </span>
                        )}

                        {step < 3 ? (
                            <button
                                type="button"
                                className="svf-btn-primary"
                                onClick={handleNext}
                            >
                                Continue <FaArrowRight size={12} />
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="svf-btn-primary"
                                onClick={handleSubmit}
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm" />
                                        Finding Matches...
                                    </>
                                ) : (
                                    <>
                                        <FaWandMagicSparkles size={14} /> Find My Matching Venues
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
};

export default SmartVenueFinder;
