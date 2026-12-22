import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../../utils/function';
import Navbar from '../../components/Navbar';
import Footer from './components/Footer';
import SEO from '../../components/SEO';
import { 
    FaMapMarkerAlt, 
    FaUsers, 
    FaRupeeSign, 
    FaCheck, 
    FaTimes as FaCross, 
    FaBuilding, 
    FaUtensils, 
    FaCar, 
    FaBed, 
    FaExchangeAlt,
    FaArrowRight,
    FaShieldAlt
} from 'react-icons/fa';
import { FiClock } from 'react-icons/fi';

const ComparePage = () => {
    const navigate = useNavigate();
    const [venues, setVenues] = useState([]);
    const [loading, setLoading] = useState(true);

    // Active indices for 2-way mobile comparison if 3 venues are selected
    const [mobilePair, setMobilePair] = useState([0, 1]);

    useEffect(() => {
        window.scrollTo(0, 0);
        fetchCompareVenues();
    }, []);

    const fetchCompareVenues = async () => {
        setLoading(true);
        try {
            const storedIds = JSON.parse(localStorage.getItem('compareVenues')) || [];
            if (storedIds.length > 0) {
                const promises = storedIds.map(id => axios.get(`${API_URL}/mahals/${id}`));
                const responses = await Promise.all(promises);
                const fetched = responses.map(res => res.data);
                setVenues(fetched);
                if (fetched.length >= 2) {
                    setMobilePair([0, 1]);
                }
            } else {
                setVenues([]);
            }
        } catch (error) {
            console.error("Error fetching compared venues:", error);
        } finally {
            setLoading(false);
        }
    };

    const removeVenue = (idToRemove) => {
        const storedIds = JSON.parse(localStorage.getItem('compareVenues')) || [];
        const updatedIds = storedIds.filter(id => id !== idToRemove);
        localStorage.setItem('compareVenues', JSON.stringify(updatedIds));
        const updatedVenues = venues.filter(v => v._id !== idToRemove);
        setVenues(updatedVenues);
        setMobilePair([0, Math.min(1, updatedVenues.length - 1)]);
        window.dispatchEvent(new Event('compareUpdated'));
    };

    const format12Hour = (timeStr) => {
        if (!timeStr) return '';
        const [hoursStr, minutesStr] = timeStr.split(':');
        let hours = parseInt(hoursStr, 10);
        const minutes = minutesStr;
        if (isNaN(hours)) return timeStr;
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12;
        return `${hours}:${minutes} ${ampm}`;
    };

    // Mobile venues selected for current comparison
    const vA = venues[mobilePair[0]] || venues[0];
    const vB = venues[mobilePair[1]] || venues[1];

    return (
        <div style={{ background: '#f8fafc', minHeight: '100vh', position: 'relative' }}>
            <SEO title="Compare Venues | MEHFIL ONE" />
            <Navbar />
            
            <div className="container compare-page-wrapper">
                {/* Header */}
                <div className="text-center mb-3 mb-md-4 animate-fade-in-up">
                    <h1 className="fw-bold compare-main-title mb-1" style={{ letterSpacing: '-0.5px' }}>
                        Compare Venues
                    </h1>
                    <p className="text-muted small mb-0">
                        Side-by-side feature and pricing evaluation for your special occasion.
                    </p>
                </div>

                {loading ? (
                    <div className="d-flex justify-content-center align-items-center py-5" style={{ minHeight: '40vh' }}>
                        <div className="spinner-border text-danger" role="status" style={{ width: '3rem', height: '3rem' }}></div>
                    </div>
                ) : venues.length < 2 ? (
                    <div className="text-center py-5 bg-white rounded-4 shadow-sm border border-light animate-fade-in-up mx-auto my-4" style={{ maxWidth: '520px' }}>
                        <div className="p-4 bg-danger bg-opacity-10 text-danger rounded-circle d-inline-block mb-3">
                            {venues.length === 0 ? <FaCross size={32} /> : <FaBuilding size={32} />}
                        </div>
                        <h4 className="fw-bold mb-2">
                            {venues.length === 0 ? "No Venues Selected" : "Select Another Venue"}
                        </h4>
                        <p className="text-muted mb-4 small px-3">
                            {venues.length === 0 
                                ? "Browse our venue collection and pick at least 2 venues to compare side-by-side." 
                                : "You have selected 1 venue. Please pick at least 1 more venue to start comparison."}
                        </p>
                        <button className="btn btn-danger rounded-pill px-5 py-2 shadow-sm fw-bold" onClick={() => navigate('/all-venues')}>
                            Explore Venues
                        </button>
                    </div>
                ) : (
                    <>
                        {/* ========================================================= */}
                        {/* 1. MOBILE RESPONSIVE COMPARISON VIEW (< 768px)          */}
                        {/* ========================================================= */}
                        <div className="d-block d-md-none mobile-compare-layout animate-fade-in">
                            {/* If 3 venues, show pair selector */}
                            {venues.length > 2 && (
                                <div className="mb-3 d-flex justify-content-center align-items-center gap-1 flex-wrap">
                                    <span className="small text-muted me-1 fw-semibold" style={{ fontSize: '11px' }}>Compare:</span>
                                    {[
                                        { label: `${venues[0].mahalName.slice(0, 10)}... vs ${venues[1].mahalName.slice(0, 10)}...`, pair: [0, 1] },
                                        { label: `${venues[0].mahalName.slice(0, 10)}... vs ${venues[2].mahalName.slice(0, 10)}...`, pair: [0, 2] },
                                        { label: `${venues[1].mahalName.slice(0, 10)}... vs ${venues[2].mahalName.slice(0, 10)}...`, pair: [1, 2] }
                                    ].map((tab, tIdx) => {
                                        const isActive = mobilePair[0] === tab.pair[0] && mobilePair[1] === tab.pair[1];
                                        return (
                                            <button
                                                key={tIdx}
                                                type="button"
                                                onClick={() => setMobilePair(tab.pair)}
                                                className={`btn btn-sm rounded-pill px-2 py-1 ${isActive ? 'btn-danger text-white fw-bold' : 'btn-outline-secondary'}`}
                                                style={{ fontSize: '11px' }}
                                            >
                                                {tab.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Sticky Top Venues Header (50% / 50% Split) */}
                            <div className="mobile-sticky-venues-header shadow-sm rounded-4 p-2 mb-3 bg-white border">
                                <div className="row g-2">
                                    {[vA, vB].map((venue, idx) => (
                                        <div key={venue._id} className="col-6">
                                            <div className="position-relative h-100 d-flex flex-column justify-content-between p-2 rounded-3 bg-light border">
                                                {/* Remove Button */}
                                                <button 
                                                    className="btn btn-sm btn-white bg-white border rounded-circle p-0 position-absolute d-flex justify-content-center align-items-center shadow-xs"
                                                    onClick={() => removeVenue(venue._id)}
                                                    style={{ width: '22px', height: '22px', top: '5px', right: '5px', zIndex: 10 }}
                                                    title="Remove"
                                                >
                                                    <FaCross size={8} className="text-danger" />
                                                </button>

                                                {/* Venue Thumbnail & Type */}
                                                <div className="position-relative overflow-hidden rounded-2 mb-2" style={{ height: '80px' }}>
                                                    <img 
                                                        src={`${API_URL.replace('/api', '')}/${venue.coverImage}`} 
                                                        alt={venue.mahalName} 
                                                        className="w-100 h-100 object-fit-cover" 
                                                    />
                                                    <span 
                                                        className="badge bg-danger position-absolute bottom-0 start-0 m-1" 
                                                        style={{ fontSize: '9px', padding: '2px 5px' }}
                                                    >
                                                        {venue.mahalType}
                                                    </span>
                                                </div>

                                                {/* Title & City */}
                                                <h6 className="fw-bold mb-1 text-truncate text-dark" style={{ fontSize: '12px' }} title={venue.mahalName}>
                                                    {venue.mahalName}
                                                </h6>
                                                <small className="text-muted text-truncate d-flex align-items-center gap-1 mb-2" style={{ fontSize: '10px' }}>
                                                    <FaMapMarkerAlt className="text-danger flex-shrink-0" size={9} />
                                                    {venue.city}
                                                </small>

                                                {/* View Button */}
                                                <button 
                                                    className="btn btn-outline-dark btn-sm w-100 rounded-pill py-1 fw-bold"
                                                    onClick={() => navigate(`/venue/${venue._id}`)}
                                                    style={{ fontSize: '10px' }}
                                                >
                                                    View Details <FaArrowRight size={8} className="ms-1" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Mobile Metric Cards */}
                            <div className="mobile-metrics-list">
                                {/* SECTION: PRICING & OFFERS */}
                                <div className="card border-0 rounded-4 shadow-xs mb-3 overflow-hidden bg-white">
                                    <div className="card-header bg-light py-2 px-3 border-0">
                                        <span className="fw-bold text-danger text-uppercase tracking-wider" style={{ fontSize: '11px' }}>
                                            💰 Pricing & Offers
                                        </span>
                                    </div>
                                    <div className="card-body p-0">
                                        {/* Metric: Full Day Rent */}
                                        <div className="p-3 border-bottom">
                                            <div className="text-center text-muted fw-bold mb-2" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                                                Full Day Rent
                                            </div>
                                            <div className="row g-2 text-center align-items-center">
                                                <div className="col-6 border-end">
                                                    <span className="fw-bold text-danger fs-6 d-flex justify-content-center align-items-center gap-1">
                                                        <FaRupeeSign size={13} />{vA.fullDayPrice?.toLocaleString('en-IN') || 'N/A'}
                                                    </span>
                                                </div>
                                                <div className="col-6">
                                                    <span className="fw-bold text-danger fs-6 d-flex justify-content-center align-items-center gap-1">
                                                        <FaRupeeSign size={13} />{vB.fullDayPrice?.toLocaleString('en-IN') || 'N/A'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Metric: Special Discount */}
                                        <div className="p-3 border-bottom">
                                            <div className="text-center text-muted fw-bold mb-2" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                                                Special Discount
                                            </div>
                                            <div className="row g-2 text-center align-items-center">
                                                <div className="col-6 border-end">
                                                    {Number(vA.discountMax) > 0 ? (
                                                        <span className="badge bg-success bg-opacity-10 text-success border border-success fw-bold px-2 py-1 rounded-pill" style={{ fontSize: '10px' }}>
                                                            Up to {vA.discountMax}% OFF
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted small">-</span>
                                                    )}
                                                </div>
                                                <div className="col-6">
                                                    {Number(vB.discountMax) > 0 ? (
                                                        <span className="badge bg-success bg-opacity-10 text-success border border-success fw-bold px-2 py-1 rounded-pill" style={{ fontSize: '10px' }}>
                                                            Up to {vB.discountMax}% OFF
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted small">-</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Metric: Advance Payment */}
                                        <div className="p-3">
                                            <div className="text-center text-muted fw-bold mb-2" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                                                Advance Payment
                                            </div>
                                            <div className="row g-2 text-center align-items-center">
                                                <div className="col-6 border-end">
                                                    <span className="fw-semibold text-dark small">
                                                        {vA.advanceAmount ? `₹${vA.advanceAmount.toLocaleString('en-IN')}` : 'Contact Venue'}
                                                    </span>
                                                </div>
                                                <div className="col-6">
                                                    <span className="fw-semibold text-dark small">
                                                        {vB.advanceAmount ? `₹${vB.advanceAmount.toLocaleString('en-IN')}` : 'Contact Venue'}
                                                    </span>
                                                </div>
                                        {/* Metric: Best Price Guarantee */}
                                        <div className="p-3 border-top">
                                            <div className="text-center text-muted fw-bold mb-2" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                                                Price Transparency Tag
                                            </div>
                                            <div className="row g-2 text-center align-items-center">
                                                <div className="col-6 border-end">
                                                    {vA.bestPriceGuarantee !== false ? (
                                                        <span className="badge bg-success bg-opacity-10 text-success fw-bold px-2 py-1 rounded-pill" style={{ fontSize: '10px' }}>
                                                            <FaShieldAlt size={9} className="me-1" /> Guaranteed Best Rate
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted small">Standard Rate</span>
                                                    )}
                                                </div>
                                                <div className="col-6">
                                                    {vB.bestPriceGuarantee !== false ? (
                                                        <span className="badge bg-success bg-opacity-10 text-success fw-bold px-2 py-1 rounded-pill" style={{ fontSize: '10px' }}>
                                                            <FaShieldAlt size={9} className="me-1" /> Guaranteed Best Rate
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted small">Standard Rate</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* SECTION: CAPACITY & DIMENSIONS */}
                                <div className="card border-0 rounded-4 shadow-xs mb-3 overflow-hidden bg-white">
                                    <div className="card-header bg-light py-2 px-3 border-0">
                                        <span className="fw-bold text-danger text-uppercase tracking-wider" style={{ fontSize: '11px' }}>
                                            👥 Capacity & Dimensions
                                        </span>
                                    </div>
                                    <div className="card-body p-0">
                                        {/* Seating */}
                                        <div className="p-3 border-bottom">
                                            <div className="text-center text-muted fw-bold mb-2" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                                                <FaUsers className="me-1" /> Seating Capacity
                                            </div>
                                            <div className="row g-2 text-center align-items-center">
                                                <div className="col-6 border-end">
                                                    <span className="fw-bold text-dark fs-6">{vA.seatingCapacity}</span>
                                                    <span className="text-muted d-block" style={{ fontSize: '10px' }}>Seats</span>
                                                </div>
                                                <div className="col-6">
                                                    <span className="fw-bold text-dark fs-6">{vB.seatingCapacity}</span>
                                                    <span className="text-muted d-block" style={{ fontSize: '10px' }}>Seats</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Dining */}
                                        <div className="p-3 border-bottom">
                                            <div className="text-center text-muted fw-bold mb-2" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                                                <FaUtensils className="me-1" /> Dining Capacity
                                            </div>
                                            <div className="row g-2 text-center align-items-center">
                                                <div className="col-6 border-end">
                                                    <span className="fw-bold text-dark fs-6">{vA.diningCapacity}</span>
                                                    <span className="text-muted d-block" style={{ fontSize: '10px' }}>Guests</span>
                                                </div>
                                                <div className="col-6">
                                                    <span className="fw-bold text-dark fs-6">{vB.diningCapacity}</span>
                                                    <span className="text-muted d-block" style={{ fontSize: '10px' }}>Guests</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Parking */}
                                        <div className="p-3">
                                            <div className="text-center text-muted fw-bold mb-2" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                                                <FaCar className="me-1" /> Parking Space
                                            </div>
                                            <div className="row g-2 text-center align-items-center">
                                                <div className="col-6 border-end">
                                                    <span className="fw-semibold text-dark small">
                                                        {vA.facilities?.parking ? `${vA.parkingCapacity || 'Yes'} Vehicles` : 'No'}
                                                    </span>
                                                </div>
                                                <div className="col-6">
                                                    <span className="fw-semibold text-dark small">
                                                        {vB.facilities?.parking ? `${vB.parkingCapacity || 'Yes'} Vehicles` : 'No'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* SECTION: FACILITIES & AMENITIES */}
                                <div className="card border-0 rounded-4 shadow-xs mb-3 overflow-hidden bg-white">
                                    <div className="card-header bg-light py-2 px-3 border-0">
                                        <span className="fw-bold text-danger text-uppercase tracking-wider" style={{ fontSize: '11px' }}>
                                            ❄ Facilities & Amenities
                                        </span>
                                    </div>
                                    <div className="card-body p-0">
                                        {/* AC */}
                                        <div className="p-3 border-bottom">
                                            <div className="text-center text-muted fw-bold mb-2" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                                                Air Conditioning (AC)
                                            </div>
                                            <div className="row g-2 text-center align-items-center">
                                                <div className="col-6 border-end">
                                                    {vA.facilities?.ac ? (
                                                        <span className="badge bg-success bg-opacity-10 text-success fw-bold px-2 py-1 rounded-pill" style={{ fontSize: '11px' }}>
                                                            <FaCheck size={9} className="me-1" /> AC Available
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted small">Non-AC</span>
                                                    )}
                                                </div>
                                                <div className="col-6">
                                                    {vB.facilities?.ac ? (
                                                        <span className="badge bg-success bg-opacity-10 text-success fw-bold px-2 py-1 rounded-pill" style={{ fontSize: '11px' }}>
                                                            <FaCheck size={9} className="me-1" /> AC Available
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted small">Non-AC</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Rooms */}
                                        <div className="p-3 border-bottom">
                                            <div className="text-center text-muted fw-bold mb-2" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                                                <FaBed className="me-1" /> Guest Rooms
                                            </div>
                                            <div className="row g-2 text-center align-items-center">
                                                <div className="col-6 border-end">
                                                    <span className="fw-semibold text-dark small">
                                                        {vA.totalRooms > 0 ? `${vA.totalRooms} Rooms` : 'None'}
                                                    </span>
                                                </div>
                                                <div className="col-6">
                                                    <span className="fw-semibold text-dark small">
                                                        {vB.totalRooms > 0 ? `${vB.totalRooms} Rooms` : 'None'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Catering */}
                                        <div className="p-3">
                                            <div className="text-center text-muted fw-bold mb-2" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                                                Catering Services
                                            </div>
                                            <div className="row g-2 text-center align-items-center">
                                                <div className="col-6 border-end">
                                                    <span className="badge bg-dark fw-normal px-2 py-1 rounded-pill" style={{ fontSize: '10px' }}>
                                                        {vA.catering?.available ? vA.catering.type : 'Outside Allowed'}
                                                    </span>
                                                </div>
                                                <div className="col-6">
                                                    <span className="badge bg-dark fw-normal px-2 py-1 rounded-pill" style={{ fontSize: '10px' }}>
                                                        {vB.catering?.available ? vB.catering.type : 'Outside Allowed'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* SECTION: OPERATIONAL DETAILS */}
                                <div className="card border-0 rounded-4 shadow-xs mb-4 overflow-hidden bg-white">
                                    <div className="card-header bg-light py-2 px-3 border-0">
                                        <span className="fw-bold text-danger text-uppercase tracking-wider" style={{ fontSize: '11px' }}>
                                            ⏰ Shift Timings
                                        </span>
                                    </div>
                                    <div className="card-body p-0">
                                        {/* Morning Shift */}
                                        <div className="p-3 border-bottom">
                                            <div className="text-center text-muted fw-bold mb-2" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                                                Morning Shift
                                            </div>
                                            <div className="row g-2 text-center align-items-center">
                                                <div className="col-6 border-end">
                                                    <span className="fw-semibold text-dark" style={{ fontSize: '11px' }}>
                                                        {vA.morningTimeFrom && vA.morningTimeTo ? `${format12Hour(vA.morningTimeFrom)} - ${format12Hour(vA.morningTimeTo)}` : 'N/A'}
                                                    </span>
                                                </div>
                                                <div className="col-6">
                                                    <span className="fw-semibold text-dark" style={{ fontSize: '11px' }}>
                                                        {vB.morningTimeFrom && vB.morningTimeTo ? `${format12Hour(vB.morningTimeFrom)} - ${format12Hour(vB.morningTimeTo)}` : 'N/A'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Evening Shift */}
                                        <div className="p-3">
                                            <div className="text-center text-muted fw-bold mb-2" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                                                Evening Shift
                                            </div>
                                            <div className="row g-2 text-center align-items-center">
                                                <div className="col-6 border-end">
                                                    <span className="fw-semibold text-dark" style={{ fontSize: '11px' }}>
                                                        {vA.eveningTimeFrom && vA.eveningTimeTo ? `${format12Hour(vA.eveningTimeFrom)} - ${format12Hour(vA.eveningTimeTo)}` : 'N/A'}
                                                    </span>
                                                </div>
                                                <div className="col-6">
                                                    <span className="fw-semibold text-dark" style={{ fontSize: '11px' }}>
                                                        {vB.eveningTimeFrom && vB.eveningTimeTo ? `${format12Hour(vB.eveningTimeFrom)} - ${format12Hour(vB.eveningTimeTo)}` : 'N/A'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ========================================================= */}
                        {/* 2. DESKTOP COMPARISON TABLE (>= 768px)                    */}
                        {/* ========================================================= */}
                        <div className="d-none d-md-block compare-container position-relative animate-fade-in">
                            <div className="table-responsive rounded-4 shadow-sm border bg-white custom-compare-scroll">
                                <table className="table table-borderless mb-0 align-middle compare-table">
                                    <thead className="bg-white sticky-top shadow-sm" style={{ zIndex: 12 }}>
                                        <tr>
                                            <th className="p-4 align-bottom col-feature-sticky">
                                                <h5 className="fw-bold text-dark mb-0">Overview</h5>
                                                <p className="text-muted small mb-0">Compare features side-by-side</p>
                                            </th>
                                            {venues.map((venue, index) => (
                                                <th key={venue._id} className={`p-4 text-center position-relative bg-white col-venue ${index < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                    <button 
                                                        className="btn btn-light border rounded-circle p-0 position-absolute d-flex justify-content-center align-items-center shadow-sm hover-scale"
                                                        onClick={() => removeVenue(venue._id)}
                                                        style={{ width: '30px', height: '30px', top: '12px', right: '12px', zIndex: 20 }}
                                                        title="Remove from comparison"
                                                    >
                                                        <FaCross size={11} className="text-danger" />
                                                    </button>
                                                    
                                                    <div className="position-relative overflow-hidden rounded-3 mb-3 shadow-sm" style={{ height: '150px' }}>
                                                        <img 
                                                            src={`${API_URL.replace('/api', '')}/${venue.coverImage}`} 
                                                            alt={venue.mahalName} 
                                                            className="w-100 h-100 object-fit-cover hover-scale-img transition-all"
                                                        />
                                                        <div className="position-absolute bottom-0 start-0 w-100 p-2" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)' }}>
                                                            <span className="badge bg-danger fw-bold">{venue.mahalType}</span>
                                                        </div>
                                                    </div>
                                                    
                                                    <h6 className="fw-bold text-dark mb-1 text-truncate" title={venue.mahalName}>
                                                        {venue.mahalName}
                                                    </h6>
                                                    <div className="text-muted small d-flex justify-content-center align-items-center gap-1 mb-3">
                                                        <FaMapMarkerAlt className="text-danger" /> {venue.city}, {venue.district}
                                                    </div>
                                                    
                                                    <button 
                                                        className="btn btn-outline-dark w-100 rounded-pill fw-bold hover-bg-dark"
                                                        onClick={() => navigate(`/venue/${venue._id}`)}
                                                    >
                                                        View Details
                                                    </button>
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {/* Section 1: Pricing */}
                                        <tr className="bg-light">
                                            <td colSpan={venues.length + 1} className="py-2 px-4 fw-bold text-danger small text-uppercase tracking-wider border-bottom border-light">
                                                Pricing & Offers
                                            </td>
                                        </tr>
                                        <tr className="border-bottom border-light hover-bg">
                                            <td className="p-4 fw-bold text-dark col-feature-sticky">Full Day Rent</td>
                                            {venues.map((venue, idx) => (
                                                <td key={venue._id} className={`p-4 text-center ${idx < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                    <div className="h4 fw-bold text-danger mb-0 d-flex justify-content-center align-items-center gap-1">
                                                        <FaRupeeSign size={20} />{venue.fullDayPrice?.toLocaleString('en-IN') || 'N/A'}
                                                    </div>
                                                </td>
                                            ))}
                                        </tr>
                                        <tr className="border-bottom border-light hover-bg">
                                            <td className="p-4 fw-bold text-dark col-feature-sticky">Special Discount</td>
                                            {venues.map((venue, idx) => (
                                                <td key={venue._id} className={`p-4 text-center ${idx < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                    {Number(venue.discountMax) > 0 ? (
                                                        <span className="badge bg-success bg-opacity-10 text-success border border-success fw-bold px-3 py-2 rounded-pill">
                                                            Up to {venue.discountMax}% OFF
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted">-</span>
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                        <tr className="border-bottom border-light hover-bg">
                                            <td className="p-4 fw-bold text-dark col-feature-sticky">Advance Payment</td>
                                            {venues.map((venue, idx) => (
                                                <td key={venue._id} className={`p-4 text-center ${idx < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                    {venue.advanceAmount ? (
                                                        <span className="fw-bold text-dark d-flex justify-content-center align-items-center gap-1">
                                                            <FaRupeeSign />{venue.advanceAmount.toLocaleString('en-IN')}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted">Contact Venue</span>
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                        <tr className="border-bottom border-light hover-bg">
                                            <td className="p-4 fw-bold text-dark col-feature-sticky">Best Price Guarantee</td>
                                            {venues.map((venue, idx) => (
                                                <td key={venue._id} className={`p-4 text-center ${idx < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                    {venue.bestPriceGuarantee !== false ? (
                                                        <span className="badge bg-success bg-opacity-10 text-success border border-success fw-bold px-3 py-2 rounded-pill">
                                                            <FaShieldAlt size={10} className="me-1" /> Guaranteed Direct Rate
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted small">Standard Direct</span>
                                                    )}
                                                </td>
                                            ))}
                                        </tr>

                                        {/* Section 2: Capacity */}
                                        <tr className="bg-light">
                                            <td colSpan={venues.length + 1} className="py-2 px-4 fw-bold text-danger small text-uppercase tracking-wider border-bottom border-light">
                                                Capacity & Dimensions
                                            </td>
                                        </tr>
                                        <tr className="border-bottom border-light hover-bg">
                                            <td className="p-4 fw-bold text-dark col-feature-sticky d-flex align-items-center gap-2">
                                                <FaUsers className="text-muted" /> Seating Capacity
                                            </td>
                                            {venues.map((venue, idx) => (
                                                <td key={venue._id} className={`p-4 text-center fw-bold fs-5 text-dark ${idx < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                    {venue.seatingCapacity} <span className="fs-6 text-muted fw-normal">Guests</span>
                                                </td>
                                            ))}
                                        </tr>
                                        <tr className="border-bottom border-light hover-bg">
                                            <td className="p-4 fw-bold text-dark col-feature-sticky">
                                                Seating Layouts
                                            </td>
                                            {venues.map((venue, idx) => {
                                                const arr = venue.seatingArrangements || {};
                                                const entries = [
                                                    { label: 'Theater', val: arr.theater },
                                                    { label: 'Banquet', val: arr.banquet },
                                                    { label: 'Classroom', val: arr.classroom },
                                                    { label: 'U-Shape', val: arr.uShape },
                                                    { label: 'Boardroom', val: arr.boardroom }
                                                ].filter(e => Number(e.val) > 0);

                                                return (
                                                    <td key={venue._id} className={`p-4 text-center ${idx < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                        {entries.length === 0 ? (
                                                            <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Not specified</span>
                                                        ) : (
                                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', alignItems: 'center' }}>
                                                                {entries.map(e => (
                                                                    <div
                                                                        key={e.label}
                                                                        style={{
                                                                            display: 'inline-flex',
                                                                            justifyContent: 'space-between',
                                                                            gap: '10px',
                                                                            minWidth: '140px',
                                                                            padding: '3px 10px',
                                                                            borderRadius: '8px',
                                                                            background: '#f8fafc',
                                                                            border: '1px solid #e2e8f0',
                                                                            fontSize: '0.74rem'
                                                                        }}
                                                                    >
                                                                        <span style={{ color: '#64748b', fontWeight: 600 }}>{e.label}</span>
                                                                        <strong style={{ color: '#0f172a' }}>{e.val}</strong>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                        <tr className="border-bottom border-light hover-bg">
                                            <td className="p-4 fw-bold text-dark col-feature-sticky d-flex align-items-center gap-2">
                                                <FaUtensils className="text-muted" /> Dining Capacity
                                            </td>
                                            {venues.map((venue, idx) => (
                                                <td key={venue._id} className={`p-4 text-center fw-bold fs-5 text-dark ${idx < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                    {venue.diningCapacity} <span className="fs-6 text-muted fw-normal">Guests</span>
                                                </td>
                                            ))}
                                        </tr>
                                        <tr className="border-bottom border-light hover-bg">
                                            <td className="p-4 fw-bold text-dark col-feature-sticky d-flex align-items-center gap-2">
                                                <FaCar className="text-muted" /> Parking Space
                                            </td>
                                            {venues.map((venue, idx) => (
                                                <td key={venue._id} className={`p-4 text-center ${idx < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                    {venue.facilities?.parking ? (
                                                        <span className="fw-bold text-dark">{venue.parkingCapacity || 'Available'} <span className="text-muted fw-normal">Vehicles</span></span>
                                                    ) : (
                                                        <FaCross className="text-muted" />
                                                    )}
                                                </td>
                                            ))}
                                        </tr>

                                        {/* Section 3: Facilities */}
                                        <tr className="bg-light">
                                            <td colSpan={venues.length + 1} className="py-2 px-4 fw-bold text-danger small text-uppercase tracking-wider border-bottom border-light">
                                                Facilities & Amenities
                                            </td>
                                        </tr>
                                        <tr className="border-bottom border-light hover-bg">
                                            <td className="p-4 fw-bold text-dark col-feature-sticky d-flex align-items-center gap-2">
                                                <span>❄</span> Air Conditioning
                                            </td>
                                            {venues.map((venue, idx) => (
                                                <td key={venue._id} className={`p-4 text-center ${idx < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                    {venue.facilities?.ac ? (
                                                        <div className="d-flex justify-content-center">
                                                            <div className="bg-success text-white rounded-circle d-flex justify-content-center align-items-center shadow-sm" style={{ width: '28px', height: '28px' }}>
                                                                <FaCheck size={12} />
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted">-</span>
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                        <tr className="border-bottom border-light hover-bg">
                                            <td className="p-4 fw-bold text-dark col-feature-sticky d-flex align-items-center gap-2">
                                                <FaBed className="text-muted" /> Guest Rooms
                                            </td>
                                            {venues.map((venue, idx) => (
                                                <td key={venue._id} className={`p-4 text-center fw-bold text-dark ${idx < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                    {venue.totalRooms > 0 ? (
                                                        <span>{venue.totalRooms} <span className="text-muted fw-normal">Rooms</span></span>
                                                    ) : (
                                                        <span className="text-muted">-</span>
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                        <tr className="border-bottom border-light hover-bg">
                                            <td className="p-4 fw-bold text-dark col-feature-sticky">Catering Services</td>
                                            {venues.map((venue, idx) => (
                                                <td key={venue._id} className={`p-4 text-center ${idx < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                    {venue.catering?.available ? (
                                                        <span className="badge bg-dark fw-normal px-3 py-2 rounded-pill">
                                                            {venue.catering.type} Available
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted">Outside Allowed</span>
                                                    )}
                                                </td>
                                            ))}
                                        </tr>

                                        {/* Section 4: Operational */}
                                        <tr className="bg-light">
                                            <td colSpan={venues.length + 1} className="py-2 px-4 fw-bold text-danger small text-uppercase tracking-wider border-bottom border-light">
                                                Operational Details
                                            </td>
                                        </tr>
                                        <tr className="border-bottom border-light hover-bg">
                                            <td className="p-4 fw-bold text-dark col-feature-sticky d-flex align-items-center gap-2">
                                                <FiClock className="text-muted" /> Morning Shift
                                            </td>
                                            {venues.map((venue, idx) => (
                                                <td key={venue._id} className={`p-4 text-center text-dark ${idx < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                    {venue.morningTimeFrom && venue.morningTimeTo ? (
                                                        <div className="fw-bold">{format12Hour(venue.morningTimeFrom)} - {format12Hour(venue.morningTimeTo)}</div>
                                                    ) : (
                                                        <span className="text-muted">N/A</span>
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                        <tr className="hover-bg">
                                            <td className="p-4 fw-bold text-dark col-feature-sticky d-flex align-items-center gap-2">
                                                <FiClock className="text-muted" /> Evening Shift
                                            </td>
                                            {venues.map((venue, idx) => (
                                                <td key={venue._id} className={`p-4 text-center text-dark ${idx < venues.length - 1 ? 'border-end border-light' : ''}`}>
                                                    {venue.eveningTimeFrom && venue.eveningTimeTo ? (
                                                        <div className="fw-bold">{format12Hour(venue.eveningTimeFrom)} - {format12Hour(venue.eveningTimeTo)}</div>
                                                    ) : (
                                                        <span className="text-muted">N/A</span>
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}
            </div>

            <style>{`
                .compare-page-wrapper {
                    padding-top: 100px;
                    padding-bottom: 40px;
                }
                .compare-main-title {
                    font-size: 2.2rem;
                }
                .col-feature-sticky {
                    position: sticky;
                    left: 0;
                    z-index: 10;
                    background: #f8f9fa;
                    width: 220px;
                    min-width: 220px;
                    border-right: 1.5px solid #e9ecef;
                }
                .compare-table thead .col-feature-sticky {
                    z-index: 15;
                    background: #ffffff;
                }
                .col-venue {
                    min-width: 250px;
                    vertical-align: top;
                }
                .custom-compare-scroll {
                    scrollbar-width: thin;
                    scrollbar-color: #dc3545 #f1f3f5;
                }
                .custom-compare-scroll::-webkit-scrollbar {
                    height: 6px;
                }
                .custom-compare-scroll::-webkit-scrollbar-thumb {
                    background: #dc3545;
                    border-radius: 4px;
                }
                .hover-scale {
                    transition: transform 0.2s ease;
                }
                .hover-scale:hover {
                    transform: scale(1.1);
                }
                .hover-scale-img {
                    transition: transform 0.4s ease;
                }
                .hover-bg-dark:hover {
                    background-color: #111;
                    color: #fff;
                }
                .shadow-xs {
                    box-shadow: 0 1px 3px rgba(0,0,0,0.06);
                }
                .animate-fade-in-up {
                    animation: fadeInUp 0.4s ease-out forwards;
                }
                .animate-fade-in {
                    animation: fadeIn 0.4s ease-out forwards;
                }
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(12px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }

                @media (max-width: 768px) {
                    .compare-page-wrapper {
                        padding-top: 85px;
                        padding-left: 12px;
                        padding-right: 12px;
                    }
                    .compare-main-title {
                        font-size: 1.6rem;
                    }
                    .mobile-sticky-venues-header {
                        position: sticky;
                        top: 75px;
                        z-index: 100;
                    }
                }
            `}</style>
            
            <Footer />
        </div>
    );
};

export default ComparePage;
