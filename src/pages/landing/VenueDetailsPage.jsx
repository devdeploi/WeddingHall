import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../../utils/function';
import { useToast } from '../../hooks/useToast';
import Toast from '../../components/Toast';
import OnlineBookingForm from './components/OnlineBookingForm';
import VirtualTour360Viewer from '../../components/VirtualTour360Viewer';
import FloorPlanViewer from '../../components/FloorPlanViewer';
import BookTourModal from '../../components/BookTourModal';
import { FiArrowLeft, FiCheckCircle, FiStar, FiCalendar, FiMapPin, FiMap, FiUsers, FiInfo, FiMessageCircle, FiSend, FiClock, FiPhone, FiMail, FiHeart, FiMaximize, FiShield, FiSmile, FiEdit3, FiFilter, FiDownload, FiPackage, FiLayers, FiAward, FiCamera, FiVideo, FiThumbsUp, FiX, FiPlayCircle, FiImage, FiUploadCloud, FiTrash2, FiBox } from 'react-icons/fi';
import { FaRupeeSign, FaChevronRight, FaTags, FaUsers, FaUtensils, FaCar, FaExchangeAlt, FaCheck, FaTimes, FaBuilding, FaCrown, FaGem, FaGift, FaPlay, FaChevronLeft, FaRing, FaGlassCheers, FaBirthdayCake, FaBriefcase, FaLandmark, FaQuoteLeft } from 'react-icons/fa';
import Navbar from '../../components/Navbar';
import Footer from './components/Footer';
import SEO from '../../components/SEO';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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

const VenueDetailsPage = () => {
    const { id } = useParams();
    const { toast, showToast } = useToast();
    const navigate = useNavigate();
    const location = useLocation();

    const [venue, setVenue] = useState(null);
    const [activeTab, setActiveTab] = useState(location.state?.initialTab || 'details');
    const [reviews, setReviews] = useState([]);
    const [reviewSummary, setReviewSummary] = useState(null);
    const [customerMedia, setCustomerMedia] = useState([]);
    const [userEligibility, setUserEligibility] = useState({ checked: false, isVerified: false, booking: null });
    const [reviewFilterType, setReviewFilterType] = useState('all'); // 'all' | 'media' | 'verified'
    const [mediaLightbox, setMediaLightbox] = useState({ isOpen: false, items: [], currentIndex: 0 });
    const [bookings, setBookings] = useState([]);
    const [hoveredTab, setHoveredTab] = useState(null);
    const [showTourModal, setShowTourModal] = useState(false);
    const [newReview, setNewReview] = useState({ 
        rating: 5, 
        comment: '',
        eventType: 'Wedding / Reception',
        photos: [],
        photoPreviews: [],
        video: null,
        videoPreview: null,
        aspects: {
            ambience: 5,
            foodQuality: 5,
            cleanliness: 5,
            staffBehavior: 5,
            valueForMoney: 5
        }
    });
    const [loading, setLoading] = useState(true);
    const [reviewLoading, setReviewLoading] = useState(false);
    const [showReviewForm, setShowReviewForm] = useState(false);
    const [visibleReviewsCount, setVisibleReviewsCount] = useState(5);
    const [reviewSort, setReviewSort] = useState('newest');
    const [reviewRatingFilter, setReviewRatingFilter] = useState('all');

    const getRatingSentiment = (score) => {
        if (score >= 4.8) return { label: 'Exceptional', bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' };
        if (score >= 4.0) return { label: 'Very Good', bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' };
        if (score >= 3.0) return { label: 'Good', bg: '#fef3c7', text: '#b45309', border: '#fde68a' };
        if (score >= 2.0) return { label: 'Fair', bg: '#ffedd5', text: '#c2410c', border: '#fed7aa' };
        return { label: 'Poor', bg: '#fee2e2', text: '#b91c1c', border: '#fecaca' };
    };

    const ASPECT_CONFIG = [
        { 
            key: 'ambience', 
            label: 'Ambience & Decor', 
            icon: <FaBuilding size={15} />, 
            iconBg: '#eff6ff', 
            iconColor: '#2563eb', 
            desc: 'Decor, lighting, acoustics & spaciousness' 
        },
        { 
            key: 'foodQuality', 
            label: 'Food & Catering', 
            icon: <FaUtensils size={14} />, 
            iconBg: '#fffbeb', 
            iconColor: '#d97706', 
            desc: 'Taste, presentation & menu options' 
        },
        { 
            key: 'cleanliness', 
            label: 'Cleanliness & Hygiene', 
            icon: <FiCheckCircle size={15} />, 
            iconBg: '#ecfdf5', 
            iconColor: '#059669', 
            desc: 'Restrooms, dining space & hall' 
        },
        { 
            key: 'staffBehavior', 
            label: 'Staff & Hospitality', 
            icon: <FiSmile size={16} />, 
            iconBg: '#f5f3ff', 
            iconColor: '#7c3aed', 
            desc: 'Manager support & coordination' 
        },
        { 
            key: 'valueForMoney', 
            label: 'Value for Money', 
            icon: <FaRupeeSign size={13} />, 
            iconBg: '#fff1f2', 
            iconColor: '#e11d48', 
            desc: 'Worth relative to rental quote' 
        }
    ];

    const setAspectRating = (aspectKey, value) => {
        setNewReview(prev => {
            const updatedAspects = {
                ...prev.aspects,
                [aspectKey]: value
            };
            const avg = Number((
                (updatedAspects.ambience + updatedAspects.foodQuality + updatedAspects.cleanliness + updatedAspects.staffBehavior + updatedAspects.valueForMoney) / 5
            ).toFixed(1));
            return {
                ...prev,
                aspects: updatedAspects,
                rating: avg
            };
        });
    };

    const resolveMediaUrl = (url) => {
        if (!url) return '';
        if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
            return url;
        }
        const cleanPath = url.replace(/\\/g, '/').replace(/^\//, '');
        return `${API_URL.replace('/api', '')}/${cleanPath}`;
    };

    const openMediaLightbox = (items, index = 0) => {
        if (!items || items.length === 0) return;
        setMediaLightbox({
            isOpen: true,
            items: items,
            currentIndex: index
        });
    };

    const closeMediaLightbox = () => {
        setMediaLightbox({
            isOpen: false,
            items: [],
            currentIndex: 0
        });
    };

    const nextMediaItem = () => {
        setMediaLightbox(prev => ({
            ...prev,
            currentIndex: (prev.currentIndex + 1) % prev.items.length
        }));
    };

    const prevMediaItem = () => {
        setMediaLightbox(prev => ({
            ...prev,
            currentIndex: (prev.currentIndex - 1 + prev.items.length) % prev.items.length
        }));
    };

    const handlePhotoSelect = (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        const currentCount = newReview.photos?.length || 0;
        const remainingSlots = 6 - currentCount;
        if (remainingSlots <= 0) {
            showToast("Maximum 6 photos allowed per review", "error");
            return;
        }
        const selected = files.slice(0, remainingSlots);
        const newPreviews = selected.map(file => URL.createObjectURL(file));

        setNewReview(prev => ({
            ...prev,
            photos: [...(prev.photos || []), ...selected],
            photoPreviews: [...(prev.photoPreviews || []), ...newPreviews]
        }));
    };

    const handleRemovePhoto = (index) => {
        setNewReview(prev => {
            const updatedPhotos = [...(prev.photos || [])];
            const updatedPreviews = [...(prev.photoPreviews || [])];
            if (updatedPreviews[index]) {
                URL.revokeObjectURL(updatedPreviews[index]);
            }
            updatedPhotos.splice(index, 1);
            updatedPreviews.splice(index, 1);
            return {
                ...prev,
                photos: updatedPhotos,
                photoPreviews: updatedPreviews
            };
        });
    };

    const handleVideoSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 35 * 1024 * 1024) {
            showToast("Video exceeds 35MB limit (select a short event clip)", "error");
            return;
        }

        if (newReview.videoPreview) {
            URL.revokeObjectURL(newReview.videoPreview);
        }

        const previewUrl = URL.createObjectURL(file);
        setNewReview(prev => ({
            ...prev,
            video: file,
            videoPreview: previewUrl
        }));
    };

    const handleRemoveVideo = () => {
        if (newReview.videoPreview) {
            URL.revokeObjectURL(newReview.videoPreview);
        }
        setNewReview(prev => ({
            ...prev,
            video: null,
            videoPreview: null
        }));
    };

    const user = JSON.parse(localStorage.getItem('user'));

    const [calendarDate, setCalendarDate] = useState(new Date());
    const [calendarView, setCalendarView] = useState('calendar'); // 'calendar', 'month', 'year'
    const [yearRangeStart, setYearRangeStart] = useState(Math.floor(new Date().getFullYear() / 12) * 12);

    // Booking Form State
    const [showBookingModal, setShowBookingModal] = useState(false);
    const [showLoginPrompt, setShowLoginPrompt] = useState(false);
    const [selectedDate, setSelectedDate] = useState(null);
    const [bookingForm, setBookingForm] = useState({
        shift: 'Morning',
        fullName: user?.fullName || user?.name || '',
        phone: user?.phone || user?.mobile || '',
        guests: ''
    });
    const [bookingLoading, setBookingLoading] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);
    const [isWishlisted, setIsWishlisted] = useState(false);
    const [wishlistLoading, setWishlistLoading] = useState(false);

    // All-Inclusive Event Packages State (Feature 8)
    const [selectedPackage, setSelectedPackage] = useState(null);

    // 360 Virtual Tour & Floor Plan State (Feature 7)
    const [virtualTourTab, setVirtualTourTab] = useState('tour');

    const hasVirtualTour = Boolean(
        venue?.virtualTour?.enabled && (
            (venue.virtualTour.tourType === 'embed' ? Boolean(venue.virtualTour.embedUrl?.trim()) : Boolean(venue.virtualTour.panoramaImage)) ||
            Boolean(venue.virtualTour.embedUrl?.trim() || venue.virtualTour.panoramaImage)
        )
    );
    const hasFloorPlan = Boolean(venue?.floorPlan?.available && (venue.floorPlan.image || venue.floorPlan.totalSqFt));
    const has3DOrLayout = hasVirtualTour || hasFloorPlan;

    // Proposal Form State
    const [showProposalModal, setShowProposalModal] = useState(false);
    const [proposalForm, setProposalForm] = useState({
        guests: '',
        corporateGuests: '',
        shift: 'Morning',
        ac: 'Non-AC',
        food: 'None',
        pricingMode: 'standard',
        corporatePackageIdx: 0
    });
    const [delegateCounts, setDelegateCounts] = useState({});
    
    // Compare State
    const [compareVenues, setCompareVenues] = useState([]);

    const calendarRef = useRef(null);

    useEffect(() => {
        window.scrollTo(0, 0);
        fetchVenueDetails();
        
        const storedIds = JSON.parse(localStorage.getItem('compareVenues')) || [];
        setCompareVenues(storedIds);

        const handleCompareUpdate = () => {
            setCompareVenues(JSON.parse(localStorage.getItem('compareVenues')) || []);
        };
        window.addEventListener('compareUpdated', handleCompareUpdate);
        return () => window.removeEventListener('compareUpdated', handleCompareUpdate);
    }, [id]);

    useEffect(() => {
        const hasAnyPackages = (venue?.eventPackages?.length > 0) || (venue?.corporateDayPackages?.length > 0);
        if (venue && activeTab === 'packages' && !hasAnyPackages) {
            setActiveTab('details');
        }
    }, [venue, activeTab]);

    useEffect(() => {
        if (venue && activeTab === 'virtualTour' && !has3DOrLayout) {
            setActiveTab('details');
        }
    }, [venue, activeTab, has3DOrLayout]);

    useEffect(() => {
        if (!hasVirtualTour && hasFloorPlan) {
            setVirtualTourTab('floorplan');
        } else if (hasVirtualTour) {
            setVirtualTourTab('tour');
        }
    }, [hasVirtualTour, hasFloorPlan]);

    const toggleCompare = () => {
        if(!venue) return;
        let storedIds = JSON.parse(localStorage.getItem('compareVenues')) || [];
        
        if (storedIds.includes(venue._id)) {
            storedIds = storedIds.filter(vId => vId !== venue._id);
            showToast("Removed from comparison", "info");
        } else {
            if (storedIds.length >= 3) {
                showToast("You can only compare up to 3 venues at a time.", "error");
                return;
            }
            storedIds.push(venue._id);
            showToast("Added to comparison", "success");
        }
        
        localStorage.setItem('compareVenues', JSON.stringify(storedIds));
        setCompareVenues(storedIds);
        window.dispatchEvent(new Event('compareUpdated'));
    };

    useEffect(() => {
        if (id) {
            fetchBookings();
        }
    }, [id, calendarDate.getMonth(), calendarDate.getFullYear()]);

    const fetchVenueDetails = async () => {
        try {
            const res = await axios.get(`${API_URL}/mahals/${id}`);
            setVenue(res.data.mahal || res.data);
            fetchReviews();
            if (user) {
                checkWishlistStatus();
            }
        } catch (error) {
            console.error("Error fetching venue details", error);
        } finally {
            setLoading(false);
        }
    };

    const checkWishlistStatus = async () => {
        try {
            const res = await axios.get(`${API_URL}/users/${user.id || user._id}`);
            if (res.data.wishlist && res.data.wishlist.some(item => (item._id || item) === id)) {
                setIsWishlisted(true);
            }
        } catch (error) {
            console.error("Error fetching user wishlist", error);
        }
    };

    const handleToggleWishlist = async () => {
        if (!user) {
            setShowLoginPrompt(true);
            return;
        }

        setWishlistLoading(true);
        try {
            const res = await axios.post(`${API_URL}/users/${user.id || user._id}/wishlist`, { mahalId: id });
            // res.data should be the updated wishlist array
            if (res.data.some(itemId => (itemId._id || itemId) === id)) {
                setIsWishlisted(true);
            } else {
                setIsWishlisted(false);
            }
        } catch (error) {
            console.error("Error toggling wishlist", error);
        } finally {
            setWishlistLoading(false);
        }
    };

    const fetchReviews = async () => {
        try {
            const res = await axios.get(`${API_URL}/reviews/${id}`);
            setReviews(res.data.reviews || []);
            if (res.data.summary) {
                setReviewSummary(res.data.summary);
            }
            // Customer photo & video media reel
            const mediaRes = await axios.get(`${API_URL}/reviews/${id}/media`);
            setCustomerMedia(mediaRes.data.media || []);
        } catch (error) {
            console.error("Error fetching reviews", error);
        }
    };

    const checkUserEligibility = async () => {
        if (!user || !id) return;
        try {
            const res = await axios.get(`${API_URL}/reviews/eligibility/${id}/${user.id || user._id}`);
            setUserEligibility({
                checked: true,
                isVerified: !!res.data.isVerified,
                booking: res.data.booking || null
            });
            if (res.data.isVerified && res.data.booking?.eventType) {
                setNewReview(prev => ({ ...prev, eventType: res.data.booking.eventType }));
            }
        } catch (error) {
            console.error("Error checking review eligibility", error);
        }
    };

    useEffect(() => {
        if (id && user) {
            checkUserEligibility();
        }
    }, [id, user?.id, user?._id]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!mediaLightbox.isOpen) return;
            if (e.key === 'Escape') closeMediaLightbox();
            if (e.key === 'ArrowRight') nextMediaItem();
            if (e.key === 'ArrowLeft') prevMediaItem();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [mediaLightbox.isOpen, mediaLightbox.items.length]);

    const fetchBookings = async () => {
        try {
            const res = await axios.get(`${API_URL}/bookings`, {
                params: { mahalId: id, all: 'true' }
            });

            const bookingsMap = {};
            (res.data.bookings || []).forEach(booking => {
                if (booking.isMultiDay && booking.endDate) {
                    // Multi-day expansion
                    let curr = new Date(booking.date);
                    curr.setHours(0, 0, 0, 0);
                    const end = new Date(booking.endDate);
                    end.setHours(0, 0, 0, 0);

                    while (curr <= end) {
                        const dStr = `${curr.getFullYear()}-${String(curr.getMonth() + 1).padStart(2, '0')}-${String(curr.getDate()).padStart(2, '0')}`;
                        if (!bookingsMap[dStr]) bookingsMap[dStr] = [];

                        let dShift = 'Full Day';
                        const isStartDay = curr.getTime() === new Date(booking.date).setHours(0, 0, 0, 0);
                        const isEndDay = curr.getTime() === end.getTime();

                        if (isStartDay) {
                            dShift = booking.shift === 'Evening' ? 'Evening' : 'Full Day';
                        } else if (isEndDay) {
                            const eShift = booking.endShift || booking.dayShifts?.[dStr] || 'Full Day';
                            dShift = eShift === 'Morning' ? 'Morning' : 'Full Day';
                        }

                        bookingsMap[dStr].push({ ...booking, displayShift: dShift });
                        curr.setDate(curr.getDate() + 1);
                    }
                } else {
                    const bDate = new Date(booking.date);
                    const dStr = `${bDate.getFullYear()}-${String(bDate.getMonth() + 1).padStart(2, '0')}-${String(bDate.getDate()).padStart(2, '0')}`;
                    if (!bookingsMap[dStr]) bookingsMap[dStr] = [];
                    bookingsMap[dStr].push({ ...booking, displayShift: booking.shift });
                }
            });
            setBookings(bookingsMap);
        } catch (error) {
            console.error("Error fetching bookings", error);
        }
    };

    const handleHelpfulVote = async (reviewId) => {
        if (!user) {
            showToast("Please login to vote on reviews", "info");
            return;
        }
        try {
            const currentUserId = (user.id || user._id).toString();
            const res = await axios.post(`${API_URL}/reviews/${reviewId}/helpful`, {
                userId: currentUserId
            });
            setReviews(prev => prev.map(rev => {
                if (rev._id === reviewId) {
                    const currentVotes = (rev.helpfulVotes || []).map(v => (v._id || v).toString());
                    let updatedVotes;
                    if (res.data.hasVoted) {
                        updatedVotes = [...currentVotes, currentUserId];
                    } else {
                        updatedVotes = currentVotes.filter(v => v !== currentUserId);
                    }
                    return {
                        ...rev,
                        helpfulVotes: updatedVotes,
                        helpfulCount: res.data.helpfulCount ?? updatedVotes.length
                    };
                }
                return rev;
            }));
            showToast(res.data.msg, "success");
        } catch (error) {
            console.error("Error voting helpful", error);
            showToast("Error recording vote", "error");
        }
    };

    const filteredReviews = reviews.filter(rev => {
        // Rating star filter
        if (reviewRatingFilter !== 'all' && Math.floor(rev.rating || 5) !== Number(reviewRatingFilter)) {
            return false;
        }
        // Review type filter (media or verified)
        if (reviewFilterType === 'media') {
            const hasPhotos = rev.photos && rev.photos.length > 0;
            const hasVideos = rev.videos && rev.videos.length > 0;
            if (!hasPhotos && !hasVideos) return false;
        }
        if (reviewFilterType === 'verified') {
            if (!rev.isVerifiedBooking) return false;
        }
        return true;
    }).sort((a, b) => {
        if (reviewSort === 'highest') return (b.rating || 5) - (a.rating || 5);
        if (reviewSort === 'lowest') return (a.rating || 5) - (b.rating || 5);
        if (reviewSort === 'helpful') return (b.helpfulCount || 0) - (a.helpfulCount || 0);
        return new Date(b.createdAt) - new Date(a.createdAt);
    });

    const handleAddReview = async (e) => {
        e.preventDefault();
        if (!user) {
            showToast("Please login to add a review", "error");
            return;
        }
        if (!newReview.comment.trim()) {
            showToast("Please enter feedback comment", "error");
            return;
        }

        setReviewLoading(true);
        try {
            const formData = new FormData();
            formData.append('mahalId', id);
            formData.append('userId', user.id || user._id);
            formData.append('userName', user.name);
            formData.append('rating', newReview.rating);
            formData.append('aspects', JSON.stringify(newReview.aspects));
            formData.append('comment', newReview.comment);
            formData.append('eventType', newReview.eventType || 'Wedding / Reception');

            if (newReview.photos && newReview.photos.length > 0) {
                newReview.photos.forEach(file => {
                    formData.append('photos', file);
                });
            }
            if (newReview.video) {
                formData.append('video', newReview.video);
            }

            const res = await axios.post(`${API_URL}/reviews/add`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (res.data.isVerified) {
                showToast("✓ Verified Host Review submitted with event media!", "success");
            } else {
                showToast("Review submitted successfully!", "success");
            }

            // Cleanup preview URLs
            if (newReview.photoPreviews) {
                newReview.photoPreviews.forEach(url => URL.revokeObjectURL(url));
            }
            if (newReview.videoPreview) {
                URL.revokeObjectURL(newReview.videoPreview);
            }

            setNewReview({ 
                rating: 5, 
                comment: '',
                eventType: 'Wedding / Reception',
                photos: [],
                photoPreviews: [],
                video: null,
                videoPreview: null,
                aspects: { ambience: 5, foodQuality: 5, cleanliness: 5, staffBehavior: 5, valueForMoney: 5 }
            });
            setShowReviewForm(false);
            fetchReviews();
        } catch (error) {
            console.error("Error adding review", error);
            showToast(error.response?.data?.msg || "Error adding review", "error");
        } finally {
            setReviewLoading(false);
        }
    };

    const getBookingStatus = (date) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const checkDate = new Date(date);
        checkDate.setHours(0, 0, 0, 0);

        if (checkDate < today) return { status: 'Closed', color: 'text-muted' };

        const dateStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
        const dayBookings = (bookings[dateStr] || []).filter(b => b.bookingStatus !== 'Cancelled');

        if (dayBookings.length === 0) return { status: 'Available', color: 'text-success' };

        const shifts = dayBookings.map(b => b.displayShift || b.shift);
        if (shifts.includes('Full Day')) return { status: 'Fully Booked', color: 'text-danger' };
        if (shifts.includes('Morning') && shifts.includes('Evening')) return { status: 'Fully Booked', color: 'text-danger' };

        if (shifts.includes('Morning')) return { status: 'Evening Free', color: 'text-warning' };
        if (shifts.includes('Evening')) return { status: 'Morning Free', color: 'text-warning' };

        return { status: 'Booked', color: 'text-danger' };
    };

    const changePeriod = (offset) => {
        const newDate = new Date(calendarDate);
        if (calendarView === 'calendar') {
            newDate.setMonth(newDate.getMonth() + offset);
        } else if (calendarView === 'month') {
            newDate.setFullYear(newDate.getFullYear() + offset);
        } else if (calendarView === 'year') {
            setYearRangeStart(prev => prev + (offset * 12));
            return;
        }
        setCalendarDate(newDate);
    };

    const toggleViewMode = () => {
        if (calendarView === 'calendar') setCalendarView('month');
        else if (calendarView === 'month') setCalendarView('year');
    };
    const handleDateClick = (date, status) => {
        if (status === 'Closed') {
            showToast("This date is in the past. Please select a future date for booking.", "error");
            return;
        }
        if (status === 'Fully Booked') {
            showToast("This date is fully booked. Please select another date.", "error");
            return;
        }

        if (!user) {
            setShowLoginPrompt(true);
            return;
        }

        setSelectedDate(date);
        setBookingForm({
            ...bookingForm,
            fullName: user?.fullName || user?.name || '',
            phone: user?.phone || user?.mobile || ''
        });
        setShowBookingModal(true);
    };

    const handleBookingSubmit = async (e) => {
        e.preventDefault();
        if (!bookingForm.shift || !bookingForm.guests) {
            showToast("Please select a shift and enter number of guests.", "error");
            return;
        }

        setBookingLoading(true);
        try {
            await axios.post(`${API_URL}/bookings`, {
                mahalId: id,
                customerName: bookingForm.fullName,
                customerPhone: bookingForm.phone,
                date: selectedDate.toISOString().split('T')[0],
                shift: bookingForm.shift,
                bookingType: 'Online',
                guests: bookingForm.guests
            });
            showToast("Booking request submitted successfully! The manager will contact you soon.", "success");
            setShowBookingModal(false);
            fetchBookings();
        } catch (error) {
            console.error("Error submitting booking", error);
            showToast(error.response?.data?.message || "Failed to submit booking. Please try again.", "error");
        } finally {
            setBookingLoading(false);
        }
    };

    const handleGenerateProposal = () => {
        if (!proposalForm.guests || proposalForm.guests <= 0) {
            showToast("Please enter a valid number of guests.", "error");
            return;
        }

        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width;
        const pageHeight = doc.internal.pageSize.height;
        
        // --- Header Section ---
        doc.setFillColor(220, 53, 69); // Brand Red
        doc.rect(0, 0, pageWidth, 45, 'F');
        
        // Brand/Venue Name
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(24);
        doc.setFont("helvetica", "bold");
        doc.text(venue.mahalName.toUpperCase(), pageWidth / 2, 22, { align: 'center' });
        
        // Address & Contact
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text(`${venue.doorNo}, ${venue.street}, ${venue.city}, ${venue.district}`, pageWidth / 2, 30, { align: 'center' });
        doc.text(`Email: ${venue.email || 'support@mehfilone.in'} | Ph: +91 ${venue.mobile}`, pageWidth / 2, 36, { align: 'center' });

        // --- Document Title ---
        doc.setTextColor(220, 53, 69);
        doc.setFontSize(18);
        doc.setFont("helvetica", "bold");
        doc.text("PROVISIONAL QUOTATION", 14, 60);
        
        // --- Proposal Details Box ---
        doc.setFillColor(248, 249, 250); // Light Gray
        doc.rect(14, 65, pageWidth - 28, 40, 'F');
        doc.setDrawColor(220, 224, 228);
        doc.rect(14, 65, pageWidth - 28, 40, 'S');

        const todayDate = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
        
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
        
        // Left Column
        doc.setFont("helvetica", "bold");
        doc.text("Date Generated:", 20, 75);
        doc.setFont("helvetica", "normal");
        doc.text(todayDate, 55, 75);

        doc.setFont("helvetica", "bold");
        doc.text("Event Shift:", 20, 85);
        doc.setFont("helvetica", "normal");
        doc.text(proposalForm.shift, 55, 85);

        doc.setFont("helvetica", "bold");
        doc.text("Expected Guests:", 20, 95);
        doc.setFont("helvetica", "normal");
        doc.text(proposalForm.guests.toString(), 55, 95);

        // Right Column
        doc.setFont("helvetica", "bold");
        doc.text("AC Preference:", 110, 75);
        doc.setFont("helvetica", "normal");
        doc.text(proposalForm.ac, 145, 75);

        doc.setFont("helvetica", "bold");
        doc.text("Food Preference:", 110, 85);
        doc.setFont("helvetica", "normal");
        doc.text(proposalForm.food, 145, 85);

        // --- Calculation Logic ---
        let baseRent = 0;
        let acCharge = 0;
        let foodCharge = 0;
        let cleaningCharge = 0;
        const tableData = [];

        const corpPkgs = venue.corporateDayPackages || [];
        const selectedCorpPkg = proposalForm.pricingMode === 'corporate' ? corpPkgs[Number(proposalForm.corporatePackageIdx) || 0] : null;

        if (selectedCorpPkg) {
            const minD = Number(selectedCorpPkg.minDelegates) || 15;
            const maxD = Number(selectedCorpPkg.maxDelegates) || 200;
            const rawDelegates = Number(proposalForm.corporateGuests) || minD;
            if (rawDelegates < minD || rawDelegates > maxD) {
                showToast(`Please enter a delegate count between ${minD} and ${maxD}.`, 'error');
                return;
            }
            const delegates = rawDelegates;
            const perRate = Number(selectedCorpPkg.pricePerDelegate) || 0;
            baseRent = delegates * perRate;
            tableData.push([
                `${selectedCorpPkg.packageName} (${selectedCorpPkg.durationType})`,
                `${delegates} Delegates @ Rs. ${perRate.toLocaleString('en-IN')}/person`,
                `Rs. ${baseRent.toLocaleString('en-IN')}`
            ]);
            if (Array.isArray(selectedCorpPkg.inclusions) && selectedCorpPkg.inclusions.length > 0) {
                tableData.push([
                    'Package Inclusions',
                    selectedCorpPkg.inclusions.slice(0, 4).join(', '),
                    'Included'
                ]);
            }
        } else {
            if (proposalForm.shift === 'Morning') baseRent = venue.morningPrice || (venue.fullDayPrice / 2);
            else if (proposalForm.shift === 'Evening') baseRent = venue.eveningPrice || (venue.fullDayPrice / 2);
            else if (proposalForm.shift === 'Full Day') baseRent = venue.fullDayPrice;

            if (proposalForm.ac === 'AC' && venue.acPrice) acCharge = Number(venue.acPrice);

            if (proposalForm.food !== 'None' && venue.catering && venue.catering.available) {
                const startPrice = venue.catering.startPrice || 0;
                foodCharge = Number(startPrice) * Number(proposalForm.guests);
            }

            if (venue.cleaningPrice) cleaningCharge = Number(venue.cleaningPrice);

            tableData.push(['Venue Rental (Base)', proposalForm.shift, `Rs. ${baseRent.toLocaleString('en-IN')}`]);
            if (acCharge > 0) tableData.push(['Air Conditioning Charge', 'Fixed', `Rs. ${acCharge.toLocaleString('en-IN')}`]);
            if (foodCharge > 0) tableData.push(['Catering Estimate', `${proposalForm.guests} pax @ ${venue.catering.startPrice}/plate`, `Rs. ${foodCharge.toLocaleString('en-IN')}`]);
            if (cleaningCharge > 0) tableData.push(['Cleaning Services', 'Fixed', `Rs. ${cleaningCharge.toLocaleString('en-IN')}`]);
        }

        const subtotal = baseRent + acCharge + foodCharge + cleaningCharge;
        const tax = subtotal * 0.18; // 18% GST Example
        const grandTotal = subtotal + tax;

        autoTable(doc, {
            startY: 115,
            head: [['Description', 'Details', 'Amount (INR)']],
            body: tableData,
            theme: 'striped',
            headStyles: { fillColor: [220, 53, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
            styles: { fontSize: 10, cellPadding: 6 },
            alternateRowStyles: { fillColor: [248, 249, 250] },
            columnStyles: { 2: { halign: 'right', fontStyle: 'bold' } }
        });

        // --- Totals Section ---
        const finalY = doc.lastAutoTable.finalY + 15;
        const rightAlignX = pageWidth - 14;

        doc.setFontSize(11);
        doc.setFont("helvetica", "normal");
        doc.text(`Subtotal:`, rightAlignX - 40, finalY, { align: 'right' });
        doc.text(`Rs. ${subtotal.toLocaleString('en-IN')}`, rightAlignX, finalY, { align: 'right' });

        doc.text(`Taxes (18% GST):`, rightAlignX - 40, finalY + 8, { align: 'right' });
        doc.text(`Rs. ${tax.toLocaleString('en-IN')}`, rightAlignX, finalY + 8, { align: 'right' });

        doc.setDrawColor(200, 200, 200);
        doc.line(rightAlignX - 80, finalY + 12, rightAlignX, finalY + 12);

        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(220, 53, 69);
        doc.text(`Grand Total:`, rightAlignX - 40, finalY + 20, { align: 'right' });
        doc.text(`Rs. ${grandTotal.toLocaleString('en-IN')}`, rightAlignX, finalY + 20, { align: 'right' });

        // --- Terms & Conditions ---
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Terms & Conditions", 14, finalY + 45);
        
        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(80, 80, 80);
        const termsText = venue.terms ? venue.terms.substring(0, 300) + '...' : "1. Advance payment is required to confirm the booking.\n2. Refund policies apply strictly as per venue management rules.\n3. Outside food and beverages might be restricted based on hall policy.\n4. Any damages to the property during the event will be charged to the client.";
        const splitTerms = doc.splitTextToSize(termsText, pageWidth - 28);
        doc.text(splitTerms, 14, finalY + 52);

        // --- Footer ---
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text("This is an auto-generated provisional quotation from the Mehfil One platform.", pageWidth / 2, pageHeight - 15, { align: 'center' });
        doc.text("Prices are estimated and subject to final confirmation by the venue management.", pageWidth / 2, pageHeight - 10, { align: 'center' });

        doc.save(`${venue.mahalName.replace(/\s+/g, '_')}_Quotation.pdf`);
        setShowProposalModal(false);
        showToast("Proposal downloaded successfully!", "success");
    };

    // Feature 8: Dynamic All-Inclusive Event Packages (Only displayed if configured by vendor)
    const getVenuePackages = () => {
        if (!venue || !venue.eventPackages || !Array.isArray(venue.eventPackages)) return [];
        return venue.eventPackages.filter(p => p.isActive !== false);
    };

    const handleSelectPackageForBooking = (pkg) => {
        setSelectedPackage(pkg);
        if (!selectedDate) {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            setSelectedDate(tomorrow);
        }
        setShowBookingModal(true);
        showToast(`Selected "${pkg.packageName}". Complete booking details below!`, "info");
    };

    const handleDownloadPackageProposal = (pkg) => {
        if (!venue || !pkg) return;

        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width;
        const pageHeight = doc.internal.pageSize.height;

        // Header Background
        doc.setFillColor(15, 23, 42); // slate-900
        doc.rect(0, 0, pageWidth, 42, 'F');

        // Brand Title
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(20);
        doc.setFont("helvetica", "bold");
        doc.text("MEHFIL ONE", 14, 20);

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text("ALL-INCLUSIVE EVENT PACKAGE PROPOSAL", 14, 28);
        doc.text(`DATE: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`, pageWidth - 14, 28, { align: 'right' });

        // Venue & Client Info
        doc.setTextColor(30, 41, 59);
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text(venue.mahalName, 14, 52);

        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(100, 116, 139);
        doc.text(`${venue.doorNo ? venue.doorNo + ', ' : ''}${venue.street || ''}, ${venue.city}, ${venue.state || 'Tamil Nadu'} - ${venue.pincode || ''}`, 14, 58);
        doc.text(`Official Venue Contact: ${venue.mobile || venue.phone || '+91-9876543210'} | Verified Venue Partner`, 14, 63);

        // Package Summary Ribbon
        doc.setFillColor(254, 243, 199); // amber-100
        doc.roundedRect(14, 70, pageWidth - 28, 24, 3, 3, 'F');
        doc.setFontSize(10);
        doc.setTextColor(180, 83, 9); // amber-700
        doc.setFont("helvetica", "bold");
        doc.text(`PACKAGE: ${pkg.packageName.toUpperCase()} (${(pkg.tier || 'Gold').toUpperCase()} TIER)`, 20, 78);
        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(71, 85, 105);
        doc.text(`Event Type: ${pkg.eventType || 'Wedding & Reception'}  |  Included Guests: ${pkg.guestCount || 300} Pax  |  Promotional Tag: ${pkg.badge || 'Featured'}`, 20, 86);

        // Inclusions autoTable
        const inclusions = (pkg.inclusions && pkg.inclusions.length > 0) ? pkg.inclusions : [
            'Dedicated Hall Access (Full-Day / Shift)',
            'Multi-Course Buffet Catering for included guest count',
            'Theme Flower Stage & Mandap Decoration',
            'Audio System, DJ Setup & Dual Wireless Microphones',
            'Air-Conditioned Dressing Rooms for Family/Hosts',
            'Full Housekeeping & Dedicated Event Support'
        ];

        const tableData = inclusions.map((inc, i) => [
            `0${i + 1}`,
            inc,
            'Fully Included in Package'
        ]);

        autoTable(doc, {
            startY: 102,
            head: [['#', 'Included Package Deliverable / Scope of Service', 'Status']],
            body: tableData,
            theme: 'striped',
            headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
            styles: { fontSize: 9, cellPadding: 5 },
            columnStyles: { 
                0: { width: 12, halign: 'center' },
                2: { width: 55, halign: 'right', fontStyle: 'bold', textColor: [5, 150, 105] }
            }
        });

        const finalY = doc.lastAutoTable.finalY + 12;
        const rightAlignX = pageWidth - 14;

        const price = Number(pkg.price) || 0;
        const orig = Number(pkg.originalPrice) || (price ? Math.round(price * 1.25) : 0);
        const savings = orig > price ? orig - price : 0;
        const gstAmount = venue.applyGst ? Math.round(price * 0.18) : 0;
        const total = price + gstAmount;

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(71, 85, 105);
        if (orig > price) {
            doc.text(`Standard Itemized Value:`, rightAlignX - 45, finalY, { align: 'right' });
            doc.text(`Rs. ${orig.toLocaleString('en-IN')}`, rightAlignX, finalY, { align: 'right' });

            doc.setTextColor(5, 150, 105);
            doc.setFont("helvetica", "bold");
            doc.text(`Bundled Package Savings:`, rightAlignX - 45, finalY + 7, { align: 'right' });
            doc.text(`- Rs. ${savings.toLocaleString('en-IN')}`, rightAlignX, finalY + 7, { align: 'right' });
        }

        const currentY = orig > price ? finalY + 14 : finalY;
        doc.setTextColor(15, 23, 42);
        doc.setFont("helvetica", "bold");
        doc.text(`Bundled Package Rate:`, rightAlignX - 45, currentY, { align: 'right' });
        doc.text(`Rs. ${price.toLocaleString('en-IN')}`, rightAlignX, currentY, { align: 'right' });

        if (venue.applyGst) {
            doc.setFont("helvetica", "normal");
            doc.setTextColor(71, 85, 105);
            doc.text(`Applicable Taxes (18% GST):`, rightAlignX - 45, currentY + 7, { align: 'right' });
            doc.text(`Rs. ${gstAmount.toLocaleString('en-IN')}`, rightAlignX, currentY + 7, { align: 'right' });

            doc.setDrawColor(226, 232, 240);
            doc.line(rightAlignX - 90, currentY + 11, rightAlignX, currentY + 11);

            doc.setFontSize(13);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(15, 23, 42);
            doc.text(`Total Package Payable:`, rightAlignX - 45, currentY + 19, { align: 'right' });
            doc.text(`Rs. ${total.toLocaleString('en-IN')}`, rightAlignX, currentY + 19, { align: 'right' });
        }

        // Terms
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(15, 23, 42);
        doc.text("Package Terms & Booking Conditions:", 14, currentY + (venue.applyGst ? 36 : 24));

        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(100, 116, 139);
        const terms = [
            "1. Package pricing is guaranteed upon paying advance confirmation through the platform.",
            "2. Extra guest count above package baseline will be billed at standard per-plate catering rate.",
            "3. Custom menu choices and floral theme variations can be finalized directly with venue host.",
            "4. Free date reschedule permitted up to 30 days prior to event date subject to availability."
        ];
        terms.forEach((t, idx) => {
            doc.text(t, 14, currentY + (venue.applyGst ? 43 : 31) + (idx * 5));
        });

        // Footer
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        doc.text("Mehfil One Luxury Event Platform — All-Inclusive Event Packages Division", pageWidth / 2, pageHeight - 12, { align: 'center' });

        doc.save(`${venue.mahalName.replace(/\s+/g, '_')}_${pkg.packageName.replace(/\s+/g, '_')}_Proposal.pdf`);
        showToast(`Quotation downloaded for ${pkg.packageName}!`, "success");
    };

    if (loading) return (
        <div className="d-flex justify-content-center align-items-center vh-100">
            <div className="spinner-border text-danger" role="status"></div>
        </div>
    );

    if (!venue) return (
        <div className="text-center py-5">
            <h3>Venue not found</h3>
            <button className="btn btn-dark mt-3" onClick={() => navigate('/')}>Back to Home</button>
        </div>
    );

    return (
        <div className="venue-details-page bg-white min-vh-100" style={{ overflowX: 'clip', width: '100%', maxWidth: '100vw' }}>
            <SEO 
                title={`${venue.mahalName} - Book Venue Online`}
                description={`Book ${venue.mahalName} in ${venue.city}. Capacity: ${venue.seatingCapacity}+ guests. View amenities, price ₹${venue.fullDayPrice?.toLocaleString('en-IN')}, availability and reserve on MEHFIL ONE.`}
                canonicalUrl={`https://mehfilone.in/venue/${venue._id}`}
                schema={{
                    "@context": "https://schema.org",
                    "@type": "EventVenue",
                    "name": venue.mahalName,
                    "description": venue.description || `Luxury event venue in ${venue.city}`,
                    "image": `${API_URL.replace('/api', '')}/${venue.coverImage}`,
                    "telephone": venue.phone || "+91-9876543210",
                    "address": {
                        "@type": "PostalAddress",
                        "streetAddress": venue.address || venue.city,
                        "addressLocality": venue.city,
                        "addressCountry": "IN"
                    },
                    "priceRange": `₹${venue.fullDayPrice}`
                }}
            />
            <Navbar />

            {/* Hero Header Section - Responsive Height */}
            <div className="venue-hero-section position-relative" style={{ overflow: 'hidden' }}>
                <img src={`${API_URL.replace('/api', '')}/${venue.coverImage}`} alt="" className="w-100 h-100 object-fit-cover" />
                <div className="position-absolute top-0 left-0 w-100 h-100" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.2), rgba(0,0,0,0.85))' }}></div>

                <div className="position-absolute top-0 start-0 w-100 p-3 p-md-5" style={{ zIndex: 10 }}>
                    <div className="container">
                        <button
                            onClick={() => navigate(-1)}
                            className="btn btn-link text-white text-decoration-none d-inline-flex align-items-center gap-2 mb-0 animate-fade-in"
                            style={{
                                fontWeight: 600,
                                fontSize: '0.84rem',
                                marginTop: '72px',
                                padding: '7px 15px',
                                borderRadius: '9999px',
                                background: 'rgba(15, 23, 42, 0.58)',
                                backdropFilter: 'blur(8px)',
                                border: '1px solid rgba(255, 255, 255, 0.2)'
                            }}
                        >
                            <FiArrowLeft /> Back to Discovery
                        </button>
                    </div>
                </div>

                <div className="position-absolute bottom-0 start-0 w-100 p-3 p-md-5">
                    <div className="container">
                        <div className="row align-items-end g-4">
                            <div className="col-lg-8">
                                <div className="d-flex align-items-center gap-3 mb-2 animate-fade-in-up">
                                    <h1 className="venue-title fw-bold text-white mb-0" style={{ letterSpacing: '-0.03em' }}>{venue.mahalName}</h1>
                                    <button
                                        className="btn btn-light rounded-circle shadow-sm d-flex align-items-center justify-content-center p-0 transition-all hover-scale"
                                        style={{ width: '48px', height: '48px', opacity: wishlistLoading ? 0.5 : 1 }}
                                        onClick={handleToggleWishlist}
                                        disabled={wishlistLoading}
                                    >
                                        <FiHeart size={20} fill={isWishlisted ? "currentColor" : "none"} className={isWishlisted ? "text-danger" : "text-dark"} />
                                    </button>
                                    <button
                                        className={`btn ${compareVenues.includes(venue._id) ? 'btn-danger' : 'btn-light'} rounded-circle shadow-sm d-flex align-items-center justify-content-center p-0 transition-all hover-scale`}
                                        style={{ width: '48px', height: '48px' }}
                                        onClick={toggleCompare}
                                        title={compareVenues.includes(venue._id) ? "Remove from Compare" : "Add to Compare"}
                                    >
                                        {compareVenues.includes(venue._id) ? <FaCheck size={18} /> : <FaExchangeAlt size={18} className={compareVenues.includes(venue._id) ? "text-white" : "text-dark"} />}
                                    </button>
                                </div>

                                {/* Eligible Discount Highlight Chip */}
                                {Number(venue.discountMax) > 0 && (
                                    <div className="d-inline-flex align-items-center mb-3 animate-fade-in-up delay-100" style={{ background: 'linear-gradient(90deg, rgba(230,57,70,0.9) 0%, rgba(99,102,241,0.9) 100%)', borderRadius: '100px', padding: '6px 16px', gap: '8px', border: '1px solid rgba(255,255,255,0.4)', backdropFilter: 'blur(10px)', boxShadow: '0 4px 15px rgba(230,57,70,0.5)' }}>
                                        <FaTags className="text-white" style={{ fontSize: '0.9rem' }} />
                                        <span className="text-white fw-bold" style={{ fontSize: '0.75rem', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                                            Special Offer: Up to {venue.discountMax}% Off
                                        </span>
                                    </div>
                                )}

                                {/* 360 Virtual Tour Quick Launch Button */}
                                {hasVirtualTour && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveTab('virtualTour');
                                            setVirtualTourTab('tour');
                                            window.scrollTo({ top: 600, behavior: 'smooth' });
                                        }}
                                        className="btn btn-sm text-white rounded-pill px-3 py-1.5 fw-bold d-inline-flex align-items-center gap-1.5 ms-2 mb-3 shadow-lg border-0 transition-all hover-scale"
                                        style={{
                                            background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.9) 0%, rgba(37, 99, 235, 0.9) 100%)',
                                            border: '1px solid rgba(255,255,255,0.4)',
                                            backdropFilter: 'blur(8px)',
                                            fontSize: '0.75rem'
                                        }}
                                    >
                                        🌐 360° Virtual Walkthrough
                                    </button>
                                )}
                                <div className="d-flex flex-wrap align-items-center gap-3 gap-md-4 text-white-50 animate-fade-in-up delay-100">
                                    <div className="d-flex align-items-center gap-2 small"><FiMapPin className="text-danger" /> {venue.city}, {venue.district}</div>
                                    <div className="d-flex align-items-center gap-2 small"><FiUsers className="text-danger" /> {venue.seatingCapacity}+ Guests</div>
                                    <div className="d-flex align-items-center gap-2 small">
                                        <div className="d-flex gap-1 text-warning">
                                            {(() => {
                                                const avg = reviews.length > 0 ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length : 0;
                                                return [1, 2, 3, 4, 5].map(s => (
                                                    <FiStar key={s} size={12} fill={s <= Math.round(avg) ? "currentColor" : "none"} />
                                                ));
                                            })()}
                                        </div>
                                        <span className="text-white fw-bold">
                                            {reviews.length > 0
                                                ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
                                                : "0.0"}
                                        </span>
                                        <span className="text-white-50">({reviews.length} {reviews.length === 1 ? 'Review' : 'Reviews'})</span>
                                    </div>
                                </div>
                            </div>
                            <div className="col-lg-4 text-lg-end d-none d-lg-block">
                                <div className="glass-card d-inline-block p-4 rounded-4" style={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.2)' }}>
                                    <div className="text-white-50 small fw-bold text-uppercase mb-1">Starting From</div>
                                    <div className="h2 fw-bold text-white mb-0 d-flex align-items-center justify-content-lg-end gap-2">
                                        <FaRupeeSign /> {venue.fullDayPrice?.toLocaleString('en-IN')}
                                    </div>
                                    {venue.bestPriceGuarantee !== false && (
                                        <div 
                                            className="mt-2 d-inline-flex align-items-center gap-1 badge rounded-pill px-3 py-2 fw-semibold"
                                            style={{ 
                                                background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)', 
                                                color: '#fff',
                                                fontSize: '11px',
                                                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)'
                                            }}
                                        >
                                            <FiShield size={12} className="me-1" /><span>Guaranteed Best Price</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Price Sticky Header */}
            <div className="d-lg-none bg-dark text-white p-3 sticky-top shadow-lg" style={{ top: '60px', zIndex: 1000 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', maxWidth: '100%' }}>
                    <div>
                        <div className="small text-white-50 text-uppercase fw-bold" style={{ fontSize: '0.6rem' }}>Starting Price</div>
                        <div className="h5 fw-bold mb-0"><FaRupeeSign size={14} /> {venue.fullDayPrice?.toLocaleString('en-IN')}</div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowTourModal(true)}
                        style={{
                            padding: '9px 16px',
                            borderRadius: '9999px',
                            border: '1px solid rgba(251, 207, 232, 0.45)',
                            background: 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)',
                            color: '#ffffff',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            boxShadow: '0 4px 12px rgba(190, 18, 60, 0.35)'
                        }}
                    >
                        <FiVideo size={14} />
                        <span>Book Tour</span>
                    </button>
                </div>
            </div>

            {/* Content Tabs Section */}
            <div className="container py-4 py-md-5">
                <div className="row g-4 g-lg-5">
                    {/* Main Content Area */}
                    <div className="col-lg-8" style={{ minWidth: 0, maxWidth: '100%' }}>
                        {/* Elite Architectural Section Navigation (Pure Inline CSS - No Bootstrap) */}
                        <div 
                            style={{ 
                                width: '100%', 
                                maxWidth: '100%', 
                                borderBottom: '1.5px solid #e2e8f0', 
                                position: 'relative', 
                                marginBottom: '2rem' 
                            }}
                        >
                            <div 
                                style={{ 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    gap: '8px', 
                                    overflowX: 'auto', 
                                    overflowY: 'hidden', 
                                    maxWidth: '100%', 
                                    WebkitOverflowScrolling: 'touch', 
                                    whiteSpace: 'nowrap',
                                    scrollbarWidth: 'none',
                                    msOverflowStyle: 'none'
                                }}
                            >
                                {(() => {
                                    const venuePkgs = getVenuePackages();
                                    const corpPkgs = venue.corporateDayPackages || [];
                                    const totalPkgCount = venuePkgs.length + corpPkgs.length;
                                    const tabsList = [
                                        { id: 'details', label: 'Details', icon: <FiInfo size={14} /> },
                                        ...(totalPkgCount > 0 ? [{ id: 'packages', label: 'Packages', badge: `${totalPkgCount} Bundles`, icon: <FiPackage size={14} /> }] : []),
                                        ...(has3DOrLayout ? [{ id: 'virtualTour', label: '360° Tour & Layout', badge: hasVirtualTour ? '360°' : 'Blueprint', icon: <FiBox size={14} /> }] : []),
                                        { id: 'availability', label: 'Availability', icon: <FiCalendar size={14} /> },
                                        { id: 'reviews', label: 'Reviews', badge: reviews.length > 0 ? `${reviews.length}` : null, icon: <FiStar size={14} /> }
                                    ];
                                    return tabsList.map(tab => {
                                        const isActive = activeTab === tab.id;
                                        const isHovered = hoveredTab === tab.id;
                                        return (
                                            <button
                                                key={tab.id}
                                                type="button"
                                                onClick={() => setActiveTab(tab.id)}
                                                onMouseEnter={() => setHoveredTab(tab.id)}
                                                onMouseLeave={() => setHoveredTab(null)}
                                                style={{ 
                                                    background: 'transparent',
                                                    border: 'none',
                                                    outline: 'none',
                                                    padding: '12px 18px 14px 18px',
                                                    margin: 0,
                                                    cursor: 'pointer',
                                                    position: 'relative',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '8px',
                                                    color: isActive ? '#0f172a' : (isHovered ? '#0f172a' : '#64748b'),
                                                    fontWeight: isActive ? 700 : 500,
                                                    fontSize: '0.9rem',
                                                    letterSpacing: '-0.01em',
                                                    whiteSpace: 'nowrap',
                                                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
                                                }}
                                            >
                                                <span 
                                                    style={{ 
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        color: isActive ? '#be123c' : (isHovered ? '#be123c' : '#94a3b8'),
                                                        fontSize: '0.95rem',
                                                        transition: 'color 0.2s ease'
                                                    }}
                                                >
                                                    {tab.icon}
                                                </span>
                                                <span>{tab.label}</span>
                                                {tab.badge && (
                                                    <span 
                                                        style={{ 
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            padding: '2px 8px',
                                                            borderRadius: '9999px',
                                                            fontSize: '0.66rem',
                                                            fontWeight: 700,
                                                            lineHeight: 1.2,
                                                            background: isActive ? '#fff1f2' : (isHovered ? '#f8fafc' : '#f1f5f9'),
                                                            color: isActive ? '#be123c' : '#64748b',
                                                            border: isActive ? '1px solid #fecdd3' : '1px solid #e2e8f0',
                                                            letterSpacing: '0.02em',
                                                            transition: 'all 0.2s ease'
                                                        }}
                                                    >
                                                        {tab.badge}
                                                    </span>
                                                )}

                                                {/* Active Underline Indicator Bar */}
                                                {isActive && (
                                                    <span 
                                                        style={{ 
                                                            position: 'absolute',
                                                            bottom: '-1.5px',
                                                            left: '8px',
                                                            right: '8px',
                                                            height: '3px',
                                                            background: 'linear-gradient(90deg, #be123c 0%, #e11d48 100%)',
                                                            borderRadius: '3px 3px 0 0',
                                                            boxShadow: '0 -2px 8px rgba(190, 18, 60, 0.4)'
                                                         }}
                                                    />
                                                )}
                                            </button>
                                        );
                                    });
                                })()}
                            </div>
                        </div>

                        {/* Tab Content */}
                        <div className="tab-content" style={{ minHeight: '400px' }}>
                            {activeTab === 'details' && (
                                <div className="animate-fade-in-up">
                                    <div className="d-flex align-items-center gap-3 mb-2">
                                        <div style={{ width: '4px', height: '28px', borderRadius: '2px', background: 'linear-gradient(180deg, #dc3545, #ff8a94)' }} />
                                        <h4 className="fw-bold mb-0" style={{ letterSpacing: '-0.01em' }}>About the Venue</h4>
                                    </div>
                                    <p className="text-muted lh-lg mb-4" style={{ textAlign: 'justify', fontSize: '0.92rem', paddingLeft: '14px', borderLeft: '2px solid #f0f0f0' }}>{venue.description}</p>

                                    {/* Responsive 3-Stat Capacity Highlights */}
                                    <div className="row g-2 g-md-3 mb-4 mb-md-5">
                                        {[
                                            { label: 'Seating', value: venue.seatingCapacity, sub: 'Guests', icon: <FaUsers size={18} /> },
                                            { label: 'Dining', value: venue.diningCapacity, sub: 'Capacity', icon: <FaUtensils size={16} /> },
                                            { label: 'Parking', value: venue.parkingCapacity, sub: 'Vehicles', icon: <FaCar size={18} /> },
                                        ].map((stat) => (
                                            <div className="col-4 col-md-4" key={stat.label}>
                                                <div style={{
                                                    padding: '16px 8px',
                                                    borderRadius: '14px',
                                                    background: 'linear-gradient(135deg, #fff 60%, #fff5f5 100%)',
                                                    border: '1px solid rgba(220,53,69,0.12)',
                                                    boxShadow: '0 4px 16px rgba(220,53,69,0.04)',
                                                    textAlign: 'center',
                                                    transition: 'all 0.3s ease'
                                                }} className="stat-detail-card h-100 d-flex flex-column justify-content-center">
                                                    <div style={{
                                                        width: '36px', height: '36px',
                                                        borderRadius: '10px', background: 'rgba(220,53,69,0.08)',
                                                        color: '#dc3545', display: 'flex',
                                                        alignItems: 'center', justifyContent: 'center',
                                                        margin: '0 auto 8px auto'
                                                    }}>
                                                        {stat.icon}
                                                    </div>
                                                    <div style={{ fontSize: '0.58rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#dc3545', marginBottom: '2px' }}>{stat.label}</div>
                                                    <div className="fw-bolder text-dark" style={{ fontSize: '1.35rem', letterSpacing: '-0.02em', lineHeight: 1.1 }}>{stat.value}</div>
                                                    <div style={{ fontSize: '0.68rem', color: '#888', marginTop: '2px' }}>{stat.sub}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Corporate Seating Arrangement Breakdown (Pure Inline CSS) */}
                                    {(() => {
                                        const arr = venue.seatingArrangements || {};
                                        const layouts = [
                                            {
                                                key: 'theater',
                                                name: 'Theater',
                                                sub: 'Keynotes & Town Halls',
                                                cap: Number(arr.theater) || 0,
                                                svg: (
                                                    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                                                        <rect x="6" y="4" width="16" height="3" rx="1.5" fill="#be123c" />
                                                        <circle cx="8" cy="12" r="2" fill="#475569" /><circle cx="14" cy="12" r="2" fill="#475569" /><circle cx="20" cy="12" r="2" fill="#475569" />
                                                        <circle cx="8" cy="18" r="2" fill="#64748b" /><circle cx="14" cy="18" r="2" fill="#64748b" /><circle cx="20" cy="18" r="2" fill="#64748b" />
                                                        <circle cx="8" cy="24" r="2" fill="#94a3b8" /><circle cx="14" cy="24" r="2" fill="#94a3b8" /><circle cx="20" cy="24" r="2" fill="#94a3b8" />
                                                    </svg>
                                                )
                                            },
                                            {
                                                key: 'banquet',
                                                name: 'Banquet',
                                                sub: 'Gala & Award Nights',
                                                cap: Number(arr.banquet) || 0,
                                                svg: (
                                                    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                                                        <circle cx="9" cy="9" r="3.5" stroke="#be123c" strokeWidth="1.8" />
                                                        <circle cx="19" cy="9" r="3.5" stroke="#be123c" strokeWidth="1.8" />
                                                        <circle cx="9" cy="19" r="3.5" stroke="#475569" strokeWidth="1.8" />
                                                        <circle cx="19" cy="19" r="3.5" stroke="#475569" strokeWidth="1.8" />
                                                    </svg>
                                                )
                                            },
                                            {
                                                key: 'classroom',
                                                name: 'Classroom',
                                                sub: 'Workshops & Training',
                                                cap: Number(arr.classroom) || 0,
                                                svg: (
                                                    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                                                        <rect x="6" y="4" width="16" height="2.5" rx="1" fill="#be123c" />
                                                        <rect x="4" y="10" width="9" height="3" rx="1" fill="#475569" />
                                                        <rect x="15" y="10" width="9" height="3" rx="1" fill="#475569" />
                                                        <rect x="4" y="17" width="9" height="3" rx="1" fill="#64748b" />
                                                        <rect x="15" y="17" width="9" height="3" rx="1" fill="#64748b" />
                                                    </svg>
                                                )
                                            },
                                            {
                                                key: 'uShape',
                                                name: 'U-Shape',
                                                sub: 'Interactive Discussions',
                                                cap: Number(arr.uShape) || 0,
                                                svg: (
                                                    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                                                        <rect x="7" y="4" width="14" height="2.5" rx="1" fill="#be123c" />
                                                        <path d="M6 10V20C6 22.2 7.8 24 10 24H18C20.2 24 22 22.2 22 20V10" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
                                                    </svg>
                                                )
                                            },
                                            {
                                                key: 'boardroom',
                                                name: 'Boardroom',
                                                sub: 'Executive Summits',
                                                cap: Number(arr.boardroom) || 0,
                                                svg: (
                                                    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                                                        <rect x="9" y="7" width="10" height="14" rx="5" fill="#475569" />
                                                        <circle cx="5.5" cy="10" r="1.6" fill="#be123c" />
                                                        <circle cx="5.5" cy="14" r="1.6" fill="#be123c" />
                                                        <circle cx="5.5" cy="18" r="1.6" fill="#be123c" />
                                                        <circle cx="22.5" cy="10" r="1.6" fill="#be123c" />
                                                        <circle cx="22.5" cy="14" r="1.6" fill="#be123c" />
                                                        <circle cx="22.5" cy="18" r="1.6" fill="#be123c" />
                                                    </svg>
                                                )
                                            }
                                        ].filter(l => l.cap > 0);

                                        if (layouts.length === 0) return null;

                                        return (
                                            <div style={{ marginTop: '28px', marginBottom: '28px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                        <div style={{ width: '4px', height: '24px', borderRadius: '2px', background: 'linear-gradient(180deg, #0f172a, #be123c)' }} />
                                                        <h5 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                                                            Seating Arrangement Breakdown
                                                        </h5>
                                                    </div>
                                                    <span
                                                        style={{
                                                            padding: '4px 10px',
                                                            borderRadius: '9999px',
                                                            background: '#eff6ff',
                                                            color: '#1d4ed8',
                                                            border: '1px solid #bfdbfe',
                                                            fontSize: '0.68rem',
                                                            fontWeight: 700
                                                        }}
                                                    >
                                                        Corporate & Event Setups
                                                    </span>
                                                </div>

                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '12px' }}>
                                                    {layouts.map(layout => (
                                                        <div
                                                            key={layout.key}
                                                            style={{
                                                                padding: '16px 12px',
                                                                borderRadius: '16px',
                                                                background: '#ffffff',
                                                                border: '1.5px solid #e2e8f0',
                                                                boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)',
                                                                textAlign: 'center',
                                                                display: 'flex',
                                                                flexDirection: 'column',
                                                                alignItems: 'center',
                                                                gap: '6px'
                                                            }}
                                                        >
                                                            <div
                                                                style={{
                                                                    width: '44px',
                                                                    height: '44px',
                                                                    borderRadius: '12px',
                                                                    background: '#f8fafc',
                                                                    border: '1px solid #e2e8f0',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    marginBottom: '2px'
                                                                }}
                                                            >
                                                                {layout.svg}
                                                            </div>
                                                            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a' }}>
                                                                {layout.name}
                                                            </div>
                                                            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#be123c', lineHeight: 1.1 }}>
                                                                {layout.cap.toLocaleString('en-IN')}
                                                                <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#64748b', marginLeft: '3px' }}>ppl</span>
                                                            </div>
                                                            <div style={{ fontSize: '0.68rem', color: '#64748b', lineHeight: 1.3 }}>
                                                                {layout.sub}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    <div className="d-flex align-items-center gap-3 mb-4 mt-5 pt-3">
                                        <div style={{ width: '4px', height: '24px', borderRadius: '2px', background: 'linear-gradient(180deg, #dc3545, #ff8a94)' }} />
                                        <h5 className="fw-bold mb-0">Elite Amenities</h5>
                                    </div>
                                    <div className="row g-3 mb-5">
                                        {Object.entries(venue.facilities || {}).map(([key, val]) => (
                                            val === true && !key.toLowerCase().includes('price') && (
                                                <div key={key} className="col-md-4 col-6">
                                                    <div style={{
                                                        padding: '14px 18px',
                                                        borderRadius: '12px',
                                                        background: 'linear-gradient(135deg, #fff5f5, #fff)',
                                                        border: '1px solid rgba(220,53,69,0.12)',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '10px',
                                                        transition: 'all 0.3s ease',
                                                        boxShadow: '0 2px 10px rgba(220,53,69,0.04)',
                                                    }} className="amenity-chip">
                                                        <div style={{
                                                            width: '28px', height: '28px', borderRadius: '8px',
                                                            background: 'linear-gradient(135deg, #dc3545, #ff6b7a)',
                                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                            flexShrink: 0,
                                                        }}>
                                                            <FiCheckCircle size={14} color="white" />
                                                        </div>
                                                        <span style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'capitalize', color: '#333', letterSpacing: '0.01em' }}>{key}</span>
                                                    </div>
                                                </div>
                                            )
                                        ))}
                                    </div>

                                    {venue.corporateAmenities && Object.values(venue.corporateAmenities).some(val => val) && (
                                        <>
                                            <div className="d-flex align-items-center gap-3 mb-4 mt-5 pt-3">
                                                <div style={{ width: '4px', height: '24px', borderRadius: '2px', background: 'linear-gradient(180deg, #6366f1, #818cf8)' }} />
                                                <h5 className="fw-bold mb-0">Corporate Amenities</h5>
                                            </div>
                                            <div className="row g-3 mb-5">
                                                {Object.entries(venue.corporateAmenities).map(([key, val]) => (
                                                    val === true && (
                                                        <div key={key} className="col-md-4 col-6">
                                                            <div style={{
                                                                padding: '14px 18px',
                                                                borderRadius: '12px',
                                                                background: 'linear-gradient(135deg, #eef2ff, #fff)',
                                                                border: '1px solid rgba(99,102,241,0.12)',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '10px',
                                                                transition: 'all 0.3s ease',
                                                                boxShadow: '0 2px 10px rgba(99,102,241,0.04)',
                                                            }} className="amenity-chip">
                                                                <div style={{
                                                                    width: '28px', height: '28px', borderRadius: '8px',
                                                                    background: 'linear-gradient(135deg, #6366f1, #818cf8)',
                                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                                    flexShrink: 0,
                                                                }}>
                                                                    <FiCheckCircle size={14} color="white" />
                                                                </div>
                                                                <span style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'capitalize', color: '#333', letterSpacing: '0.01em' }}>
                                                                    {key.replace(/([A-Z])/g, ' $1').trim().replace(/^\w/, c => c.toUpperCase())}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    )
                                                ))}
                                            </div>
                                        </>
                                    )}

                                    {/* All-Inclusive Packages Preview Showcase */}
                                    {(() => {
                                        const pkgs = getVenuePackages();
                                        if (pkgs.length === 0) return null;
                                        const featured = pkgs.find(p => p.tier === 'Gold') || pkgs[0];
                                        const price = Number(featured.price) || 0;
                                        const orig = Number(featured.originalPrice) || 0;
                                        const savings = orig > price ? orig - price : 0;

                                        return (
                                            <div className="my-5 p-4 p-md-4.5 rounded-4 border position-relative overflow-hidden shadow-xs"
                                                 style={{ 
                                                     background: 'linear-gradient(135deg, #fffbeb 0%, #ffffff 55%, #fef3c7 100%)',
                                                     borderColor: '#fde68a'
                                                 }}
                                            >
                                                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3 pb-2 border-bottom" style={{ borderColor: '#fde68a' }}>
                                                    <div>
                                                        <div className="d-flex align-items-center gap-2 mb-1.5">
                                                            <span className="badge rounded-pill px-2.5 py-1 fw-bold text-white shadow-2xs" 
                                                                  style={{ background: 'linear-gradient(135deg, #b45309 0%, #d97706 100%)', fontSize: '0.68rem', letterSpacing: '0.05em' }}>
                                                                ⭐ ALL-INCLUSIVE PACKAGES
                                                            </span>
                                                            <span className="badge rounded-pill px-2.5 py-1 fw-bold" 
                                                                  style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', fontSize: '0.68rem' }}>
                                                                Ready-to-Book Bundles
                                                            </span>
                                                        </div>
                                                        <h5 className="fw-bold text-dark mb-1" style={{ letterSpacing: '-0.01em' }}>
                                                            {featured.packageName}
                                                        </h5>
                                                        <p className="text-muted small mb-0" style={{ fontSize: '0.78rem', maxWidth: '580px' }}>
                                                            {featured.description}
                                                        </p>
                                                    </div>
                                                    <div className="text-md-end">
                                                        <div className="text-muted x-small text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>Bundled Package Price</div>
                                                        <div className="d-flex align-items-baseline gap-1.5">
                                                            <span className="fs-3 fw-bold text-dark">₹{price.toLocaleString('en-IN')}</span>
                                                            {orig > price && (
                                                                <span className="text-muted small text-decoration-line-through">₹{orig.toLocaleString('en-IN')}</span>
                                                            )}
                                                        </div>
                                                        {savings > 0 && (
                                                            <span className="badge bg-success bg-opacity-10 text-success fw-bold rounded-pill px-2 py-0.5" style={{ fontSize: '0.65rem' }}>
                                                                Save ₹{savings.toLocaleString('en-IN')} with Bundle
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="row g-3 align-items-center">
                                                    <div className="col-12 col-md-8">
                                                        <div className="d-flex flex-wrap gap-2">
                                                            {(featured.inclusions || []).slice(0, 4).map((inc, i) => (
                                                                <span key={i} className="d-inline-flex align-items-center gap-1.5 px-2.5 py-1 rounded-pill bg-white border shadow-2xs text-dark small" style={{ borderColor: '#fde68a', fontSize: '0.75rem' }}>
                                                                    <FiCheckCircle size={11} className="text-success flex-shrink-0" />
                                                                    <span>{inc}</span>
                                                                </span>
                                                            ))}
                                                            {(featured.inclusions || []).length > 4 && (
                                                                <span className="d-inline-flex align-items-center px-2 py-1 rounded-pill bg-white text-muted border small" style={{ fontSize: '0.72rem' }}>
                                                                    +{(featured.inclusions || []).length - 4} more deliverables
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="col-12 col-md-4 text-md-end d-flex gap-2 justify-content-md-end">
                                                        <button 
                                                            type="button" 
                                                            className="btn btn-sm btn-dark rounded-pill px-3 py-1.5 fw-bold shadow-xs text-white"
                                                            style={{ fontSize: '0.78rem' }}
                                                            onClick={() => setActiveTab('packages')}
                                                        >
                                                            View All ({pkgs.length}) →
                                                        </button>
                                                        <button 
                                                            type="button" 
                                                            className="btn btn-sm btn-danger rounded-pill px-3 py-1.5 fw-bold shadow-xs text-white"
                                                            style={{ fontSize: '0.78rem', background: 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)', border: 'none' }}
                                                            onClick={() => handleSelectPackageForBooking(featured)}
                                                        >
                                                            Book Package
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    {/* 360 Walkthrough & Layout Teaser (Feature 7) */}
                                    {has3DOrLayout && (
                                        <div 
                                            className="p-3.5 p-md-4 rounded-4 mb-4 transition-all"
                                            style={{ 
                                                background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)', 
                                                border: '1px solid #e2e8f0',
                                                boxShadow: '0 4px 20px -2px rgba(15, 23, 42, 0.05)'
                                            }}
                                        >
                                            <div className="row align-items-center g-3">
                                                <div className="col-12 col-md-8">
                                                    <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
                                                        <span className="badge rounded-pill px-3 py-1 fw-bold shadow-2xs" 
                                                              style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '0.68rem', letterSpacing: '0.04em', border: '1px solid #bae6fd' }}>
                                                            🌐 INTERACTIVE 360° TOUR
                                                        </span>
                                                        {hasFloorPlan && (
                                                            <span className="badge rounded-pill px-3 py-1 fw-bold shadow-2xs" 
                                                                  style={{ background: '#f1f5f9', color: '#475569', fontSize: '0.68rem', border: '1px solid #cbd5e1' }}>
                                                                📐 Blueprint On-File
                                                            </span>
                                                        )}
                                                    </div>
                                                    <h5 className="fw-bold mb-1" style={{ color: '#0f172a', letterSpacing: '-0.02em', fontSize: '1.08rem' }}>
                                                        Experience Hall In Immersive 360°
                                                    </h5>
                                                    <p className="small mb-0" style={{ color: '#64748b', lineHeight: '1.55' }}>
                                                        Walk through the entrance, stage dais, dining spaces, and inspect precise architectural spatial specs virtually.
                                                    </p>
                                                </div>
                                                <div className="col-12 col-md-4 text-md-end">
                                                    <button 
                                                        type="button" 
                                                        className="btn btn-sm text-white rounded-pill px-3.5 py-2 fw-bold shadow-xs d-inline-flex align-items-center gap-1.5"
                                                        style={{ fontSize: '0.8rem', background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', border: 'none' }}
                                                        onClick={() => {
                                                            setActiveTab('virtualTour');
                                                            window.scrollTo({ top: 600, behavior: 'smooth' });
                                                        }}
                                                    >
                                                        <span>Launch 360° Experience</span>
                                                        <span>→</span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="row g-4 mb-5">
                                        <div className="col-md-6">
                                            <div className="d-flex align-items-center gap-3 mb-4 mt-4">
                                                <div style={{ width: '4px', height: '24px', borderRadius: '2px', background: 'linear-gradient(180deg, #dc3545, #ff8a94)' }} />
                                                <h5 className="fw-bold mb-0">Operational Timings</h5>
                                            </div>
                                            <div style={{ borderRadius: '16px', border: '1px solid rgba(220,53,69,0.1)', overflow: 'hidden', boxShadow: '0 4px 20px rgba(220,53,69,0.05)' }}>
                                                <div style={{ padding: '20px 24px', background: 'linear-gradient(135deg, #fff5f5, #fff)', borderBottom: '1px solid rgba(220,53,69,0.08)' }}>
                                                    <div className="d-flex align-items-center gap-3">
                                                        <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #dc3545, #ff6b7a)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(220,53,69,0.3)', flexShrink: 0 }}>
                                                            <FiClock size={18} color="white" />
                                                        </div>
                                                        <div>
                                                            <div style={{ fontSize: '0.6rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#dc3545', marginBottom: '2px' }}>Morning Shift</div>
                                                            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#111' }}>{format12Hour(venue.morningTimeFrom)} — {format12Hour(venue.morningTimeTo)}</div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div style={{ padding: '20px 24px', background: '#fff' }}>
                                                    <div className="d-flex align-items-center gap-3">
                                                        <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #440a0e, #dc3545)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(68,10,14,0.25)', flexShrink: 0 }}>
                                                            <FiClock size={18} color="white" />
                                                        </div>
                                                        <div>
                                                            <div style={{ fontSize: '0.6rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#440a0e', marginBottom: '2px' }}>Evening Shift</div>
                                                            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#111' }}>{format12Hour(venue.eveningTimeFrom)} — {format12Hour(venue.eveningTimeTo)}</div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="d-flex align-items-center gap-3 mb-4 mt-4">
                                                <div style={{ width: '4px', height: '24px', borderRadius: '2px', background: 'linear-gradient(180deg, #dc3545, #ff8a94)' }} />
                                                <h5 className="fw-bold mb-0">Location Details</h5>
                                            </div>
                                            <div style={{ borderRadius: '16px', border: '1px solid rgba(220,53,69,0.1)', overflow: 'hidden', boxShadow: '0 4px 20px rgba(220,53,69,0.05)', height: 'calc(100% - 68px)' }}>
                                                <div style={{ padding: '20px 24px', background: 'linear-gradient(135deg, #fff5f5, #fff)', borderBottom: '1px solid rgba(220,53,69,0.08)' }}>
                                                    <div className="d-flex align-items-start gap-3">
                                                        <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #dc3545, #ff6b7a)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(220,53,69,0.3)', flexShrink: 0, marginTop: '2px' }}>
                                                            <FiMapPin size={18} color="white" />
                                                        </div>
                                                        <div className="d-flex justify-content-between align-items-center w-100">
                                                            <div>
                                                                <div style={{ fontSize: '0.6rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#dc3545', marginBottom: '4px' }}>Full Address</div>
                                                                <div style={{ fontWeight: 700, color: '#111', marginBottom: '2px' }}>{venue.doorNo}, {venue.street}</div>
                                                                <div style={{ fontSize: '0.85rem', color: '#888' }}>{venue.city}, {venue.district} — {venue.pincode}</div>
                                                            </div>
                                                            {venue.mapUrl && (
                                                                <a href={venue.mapUrl} target="_blank" rel="noopener noreferrer" className="d-flex align-items-center justify-content-center flex-shrink-0 ms-3 transition-all" style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#fff', border: '1px solid #eaeaea', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.1)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)'; }} title="Open in Google Maps">
                                                                    <img src="https://upload.wikimedia.org/wikipedia/commons/a/aa/Google_Maps_icon_%282020%29.svg" alt="Google Maps" style={{ width: '24px', height: '24px' }} />
                                                                </a>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div style={{ padding: '20px 24px', background: '#fff' }}>
                                                    <div className="d-flex align-items-start gap-3">
                                                        <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #440a0e, #dc3545)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(68,10,14,0.25)', flexShrink: 0, marginTop: '2px' }}>
                                                            <FiInfo size={18} color="white" />
                                                        </div>
                                                        <div>
                                                            <div style={{ fontSize: '0.6rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#440a0e', marginBottom: '4px' }}>Accessibility</div>
                                                            <div style={{ fontWeight: 700, color: '#111', marginBottom: '2px' }}>Prime Location in {venue.district}</div>
                                                            <div style={{ fontSize: '0.85rem', color: '#888' }}>Easily accessible by public transport</div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <h5 className="fw-bold mb-4 mt-5 pt-3">Gallery Showcase</h5>
                                    <div className="row g-3">
                                        {venue.galleryImages?.map((img, i) => (
                                            <div key={i} className="col-md-6 col-12">
                                                <div
                                                    className="position-relative overflow-hidden rounded-4 shadow-sm hover-scale cursor-pointer"
                                                    style={{ height: '300px' }}
                                                    onClick={() => setSelectedImage(`${API_URL.replace('/api', '')}/${img}`)}
                                                >
                                                    <img src={`${API_URL.replace('/api', '')}/${img}`} alt="Gallery" className="w-100 h-100 object-fit-cover" />
                                                    <div className="position-absolute bottom-0 end-0 m-3">
                                                        <div className="bg-white rounded-circle d-flex align-items-center justify-content-center shadow-sm hover-scale-sm" style={{ width: '40px', height: '40px', background: 'rgba(255,255,255,0.9)' }}>
                                                            <FiMaximize className="text-danger" size={20} />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Feature 8: All-Inclusive & Corporate Packages Tab (Pure Inline CSS) */}
                            {activeTab === 'packages' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '36px', maxWidth: '100%' }}>
                                    {/* Header & Filter Controls */}
                                    <div
                                        style={{
                                            display: 'flex',
                                            flexWrap: 'wrap',
                                            justifyContent: 'space-between',
                                            alignItems: 'flex-end',
                                            gap: '16px',
                                            paddingBottom: '18px',
                                            borderBottom: '1.5px solid #e2e8f0'
                                        }}
                                    >
                                        <div style={{ flex: '1 1 320px' }}>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                                                <span
                                                    style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '6px',
                                                        padding: '4px 12px',
                                                        borderRadius: '9999px',
                                                        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                                                        color: '#ffffff',
                                                        fontSize: '0.68rem',
                                                        fontWeight: 700,
                                                        letterSpacing: '0.06em',
                                                        textTransform: 'uppercase'
                                                    }}
                                                >
                                                    <FiPackage size={11} />
                                                    <span>Ready-To-Book Bundles</span>
                                                </span>
                                                <span
                                                    style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        padding: '4px 12px',
                                                        borderRadius: '9999px',
                                                        background: '#ecfdf5',
                                                        color: '#047857',
                                                        border: '1px solid #a7f3d0',
                                                        fontSize: '0.68rem',
                                                        fontWeight: 700
                                                    }}
                                                >
                                                    Transparent Fixed Pricing
                                                </span>
                                            </div>
                                            <h4 style={{ margin: '0 0 6px 0', fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
                                                All-Inclusive Event Packages
                                            </h4>
                                            <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748b', lineHeight: 1.5, maxWidth: '580px' }}>
                                                Save time and budget with turnkey bundles combining Hall Rent, Catering, Stage Decor, and AV Sound.
                                            </p>
                                        </div>
                                    </div>

                                    {/* All-Inclusive Packages Grid */}
                                    {(() => {
                                        const allPkgs = getVenuePackages();

                                        if (allPkgs.length === 0) {
                                            return null;
                                        }

                                        return (
                                            <div
                                                style={{
                                                    display: 'grid',
                                                    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                                                    gap: '20px',
                                                    alignItems: 'stretch'
                                                }}
                                            >
                                                {allPkgs.map((pkg, idx) => {
                                                    const price = Number(pkg.price) || 0;
                                                    const orig = Number(pkg.originalPrice) || 0;
                                                    const savings = orig > price ? orig - price : 0;
                                                    const savingsPct = orig > price ? Math.round((savings / orig) * 100) : 0;
                                                    const tierLower = (pkg.tier || 'gold').toLowerCase();
                                                    const isFeatured = tierLower === 'gold' || pkg.badge === 'Most Popular';

                                                    let tierBg = 'linear-gradient(135deg, #475569 0%, #334155 100%)';
                                                    let cardBorder = '1.5px solid #e2e8f0';
                                                    if (tierLower === 'gold') {
                                                        tierBg = 'linear-gradient(135deg, #b45309 0%, #d97706 100%)';
                                                        cardBorder = isFeatured ? '2px solid #f59e0b' : '1.5px solid #e2e8f0';
                                                    } else if (tierLower === 'platinum') {
                                                        tierBg = 'linear-gradient(135deg, #0f172a 0%, #312e81 100%)';
                                                        cardBorder = '1.5px solid #cbd5e1';
                                                    }

                                                    return (
                                                        <div
                                                            key={idx}
                                                            style={{
                                                                background: '#ffffff',
                                                                borderRadius: '20px',
                                                                border: cardBorder,
                                                                boxShadow: isFeatured
                                                                    ? '0 14px 32px -6px rgba(245, 158, 11, 0.16)'
                                                                    : '0 8px 24px -4px rgba(15, 23, 42, 0.06)',
                                                                overflow: 'hidden',
                                                                display: 'flex',
                                                                flexDirection: 'column',
                                                                justifyContent: 'space-between'
                                                            }}
                                                        >
                                                            {isFeatured && (
                                                                <div
                                                                    style={{
                                                                        background: 'linear-gradient(90deg, #b45309 0%, #f59e0b 50%, #b45309 100%)',
                                                                        color: '#ffffff',
                                                                        textAlign: 'center',
                                                                        padding: '6px 12px',
                                                                        fontSize: '0.68rem',
                                                                        fontWeight: 800,
                                                                        letterSpacing: '0.08em',
                                                                        textTransform: 'uppercase'
                                                                    }}
                                                                >
                                                                    Recommended • Most Popular
                                                                </div>
                                                            )}

                                                            <div style={{ padding: '22px', display: 'flex', flexDirection: 'column', flex: 1, gap: '16px' }}>
                                                                {/* Tier & Event Type Row */}
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                                                                    <span
                                                                        style={{
                                                                            padding: '5px 12px',
                                                                            borderRadius: '9999px',
                                                                            background: tierBg,
                                                                            color: '#ffffff',
                                                                            fontSize: '0.68rem',
                                                                            fontWeight: 800,
                                                                            letterSpacing: '0.03em'
                                                                        }}
                                                                    >
                                                                        {pkg.tier || 'Gold'} Tier
                                                                    </span>
                                                                    <span
                                                                        style={{
                                                                            padding: '4px 10px',
                                                                            borderRadius: '9999px',
                                                                            background: '#f8fafc',
                                                                            color: '#475569',
                                                                            border: '1px solid #e2e8f0',
                                                                            fontSize: '0.7rem',
                                                                            fontWeight: 600
                                                                        }}
                                                                    >
                                                                        {pkg.eventType || 'Wedding & Reception'}
                                                                    </span>
                                                                </div>

                                                                {/* Package Title & Description */}
                                                                <div>
                                                                    <h5 style={{ margin: '0 0 6px 0', fontSize: '1.16rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>
                                                                        {pkg.packageName}
                                                                    </h5>
                                                                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b', lineHeight: 1.5 }}>
                                                                        {pkg.description || 'Comprehensive all-inclusive turnkey event bundle.'}
                                                                    </p>
                                                                </div>

                                                                {/* Architectural Pricing Block */}
                                                                <div
                                                                    style={{
                                                                        background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
                                                                        borderRadius: '14px',
                                                                        padding: '16px',
                                                                        border: '1px solid #e2e8f0'
                                                                    }}
                                                                >
                                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                                                        <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                                                            Bundled Rate
                                                                        </span>
                                                                        {orig > price && (
                                                                            <span style={{ fontSize: '0.82rem', color: '#94a3b8', textDecoration: 'line-through', fontWeight: 600 }}>
                                                                                ₹{orig.toLocaleString('en-IN')}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                                                                        <span style={{ fontSize: '1.7rem', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                                                                            ₹{price.toLocaleString('en-IN')}
                                                                        </span>
                                                                        <span
                                                                            style={{
                                                                                padding: '4px 10px',
                                                                                borderRadius: '9999px',
                                                                                background: '#ffffff',
                                                                                border: '1px solid #cbd5e1',
                                                                                color: '#1e293b',
                                                                                fontSize: '0.72rem',
                                                                                fontWeight: 700
                                                                            }}
                                                                        >
                                                                            {pkg.guestCount || 300} Guests Baseline
                                                                        </span>
                                                                    </div>
                                                                    {savings > 0 && (
                                                                        <div
                                                                            style={{
                                                                                marginTop: '10px',
                                                                                paddingTop: '10px',
                                                                                borderTop: '1px solid #e2e8f0',
                                                                                display: 'flex',
                                                                                alignItems: 'center',
                                                                                gap: '6px',
                                                                                color: '#059669',
                                                                                fontSize: '0.74rem',
                                                                                fontWeight: 700
                                                                            }}
                                                                        >
                                                                            <FiCheckCircle size={13} style={{ flexShrink: 0 }} />
                                                                            <span>Save ₹{savings.toLocaleString('en-IN')} ({savingsPct}% OFF individual items)</span>
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                {/* Deliverables List */}
                                                                <div style={{ flex: 1 }}>
                                                                    <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>
                                                                        Included Deliverables
                                                                    </div>
                                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                                        {(pkg.inclusions || []).map((inc, i) => (
                                                                            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.82rem', color: '#1e293b', lineHeight: 1.4 }}>
                                                                                <FiCheckCircle size={14} style={{ color: '#10b981', flexShrink: 0, marginTop: '2px' }} />
                                                                                <span>{inc}</span>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>

                                                                {/* Action CTAs */}
                                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '14px', borderTop: '1px solid #f1f5f9', marginTop: 'auto' }}>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleSelectPackageForBooking(pkg)}
                                                                        style={{
                                                                            width: '100%',
                                                                            padding: '12px 18px',
                                                                            borderRadius: '9999px',
                                                                            border: 'none',
                                                                            background: isFeatured
                                                                                ? 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)'
                                                                                : 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                                                                            color: '#ffffff',
                                                                            fontSize: '0.84rem',
                                                                            fontWeight: 700,
                                                                            cursor: 'pointer',
                                                                            display: 'flex',
                                                                            alignItems: 'center',
                                                                            justifyContent: 'center',
                                                                            gap: '8px',
                                                                            boxShadow: '0 6px 16px rgba(15, 23, 42, 0.14)'
                                                                        }}
                                                                    >
                                                                        <FiCalendar size={14} />
                                                                        <span>Book This Package</span>
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDownloadPackageProposal(pkg)}
                                                                        style={{
                                                                            width: '100%',
                                                                            padding: '10px 16px',
                                                                            borderRadius: '9999px',
                                                                            border: '1.5px solid #cbd5e1',
                                                                            background: '#ffffff',
                                                                            color: '#334155',
                                                                            fontSize: '0.78rem',
                                                                            fontWeight: 700,
                                                                            cursor: 'pointer',
                                                                            display: 'flex',
                                                                            alignItems: 'center',
                                                                            justifyContent: 'center',
                                                                            gap: '8px'
                                                                        }}
                                                                    >
                                                                        <FiDownload size={13} />
                                                                        <span>Download Proposal (PDF)</span>
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        );
                                    })()}

                                    {/* Per-Delegate Day Packages (Corporate Offsites - Pure Inline CSS) */}
                                    {(venue.corporateDayPackages || []).length > 0 && (
                                        <div style={{ paddingTop: '28px', borderTop: '1.5px solid #e2e8f0' }}>
                                            <div style={{ marginBottom: '20px' }}>
                                                <div
                                                    style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '6px',
                                                        padding: '5px 12px',
                                                        borderRadius: '9999px',
                                                        background: '#eff6ff',
                                                        color: '#1d4ed8',
                                                        border: '1px solid #bfdbfe',
                                                        fontSize: '0.68rem',
                                                        fontWeight: 700,
                                                        letterSpacing: '0.05em',
                                                        textTransform: 'uppercase',
                                                        marginBottom: '10px'
                                                    }}
                                                >
                                                    <FaBriefcase size={11} />
                                                    <span>Corporate Offsites • Per-Delegate Pricing</span>
                                                </div>
                                                <h4 style={{ margin: '0 0 6px 0', fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
                                                    Per-Delegate Day Packages
                                                </h4>
                                                <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748b', lineHeight: 1.5 }}>
                                                    Transparent per-person Half-Day and Full-Day rates for conferences, workshops, and team offsites.
                                                </p>
                                            </div>

                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', alignItems: 'stretch' }}>
                                                {(venue.corporateDayPackages || []).map((corpPkg, cIdx) => {
                                                    const minD = Number(corpPkg.minDelegates) || 15;
                                                    const maxD = Math.max(minD, Number(corpPkg.maxDelegates) || 200);
                                                    const rawValue = delegateCounts[cIdx];
                                                    const numericValue = rawValue === '' || rawValue === undefined ? minD : Number(rawValue);
                                                    const isBelowMin = rawValue !== '' && rawValue !== undefined && Number(rawValue) < minD;
                                                    const isAboveMax = rawValue !== '' && rawValue !== undefined && Number(rawValue) > maxD;
                                                    const clampedDelegates = Math.min(maxD, Math.max(minD, Number.isNaN(numericValue) ? minD : numericValue));
                                                    const perRate = Number(corpPkg.pricePerDelegate) || 0;
                                                    const estimatedSubtotal = clampedDelegates * perRate;

                                                    const handleDelegateInputChange = (e) => {
                                                        const val = e.target.value;
                                                        if (val === '') {
                                                            setDelegateCounts(prev => ({ ...prev, [cIdx]: '' }));
                                                            return;
                                                        }
                                                        const parsed = parseInt(val, 10);
                                                        if (Number.isNaN(parsed)) return;
                                                        if (parsed > maxD) {
                                                            setDelegateCounts(prev => ({ ...prev, [cIdx]: maxD }));
                                                            return;
                                                        }
                                                        setDelegateCounts(prev => ({ ...prev, [cIdx]: Math.max(0, parsed) }));
                                                    };

                                                    const handleDelegateBlur = () => {
                                                        setDelegateCounts(prev => ({ ...prev, [cIdx]: clampedDelegates }));
                                                    };

                                                    return (
                                                        <div
                                                            key={cIdx}
                                                            style={{
                                                                background: '#ffffff',
                                                                borderRadius: '20px',
                                                                border: '1.5px solid #e2e8f0',
                                                                boxShadow: '0 8px 24px -4px rgba(15, 23, 42, 0.06)',
                                                                overflow: 'hidden',
                                                                display: 'flex',
                                                                flexDirection: 'column',
                                                                justifyContent: 'space-between'
                                                            }}
                                                        >
                                                            {/* Corporate Navy Accent Top Strip */}
                                                            <div
                                                                style={{
                                                                    background: 'linear-gradient(90deg, #0f172a 0%, #1e3a8a 100%)',
                                                                    padding: '10px 20px',
                                                                    display: 'flex',
                                                                    justifyContent: 'space-between',
                                                                    alignItems: 'center',
                                                                    color: '#ffffff'
                                                                }}
                                                            >
                                                                <span style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                                                                    {corpPkg.durationType} • {corpPkg.durationHours || (corpPkg.durationType === 'Half-Day' ? 4 : 8)} Hours
                                                                </span>
                                                                {corpPkg.weekdaysOnly && (
                                                                    <span
                                                                        style={{
                                                                            padding: '2px 8px',
                                                                            borderRadius: '9999px',
                                                                            background: 'rgba(255,255,255,0.16)',
                                                                            fontSize: '0.66rem',
                                                                            fontWeight: 700
                                                                        }}
                                                                    >
                                                                        Mon–Fri Only
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <div style={{ padding: '22px', display: 'flex', flexDirection: 'column', flex: 1, gap: '16px' }}>
                                                                <div>
                                                                    <h5 style={{ margin: '0 0 8px 0', fontSize: '1.16rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>
                                                                        {corpPkg.packageName}
                                                                    </h5>
                                                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                                                        <span style={{ fontSize: '1.75rem', fontWeight: 900, color: '#be123c', letterSpacing: '-0.02em' }}>
                                                                            ₹{perRate.toLocaleString('en-IN')}
                                                                        </span>
                                                                        <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
                                                                            / delegate
                                                                        </span>
                                                                    </div>
                                                                </div>

                                                                {/* Interactive Delegate Calculator Box */}
                                                                <div
                                                                    style={{
                                                                        background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
                                                                        borderRadius: '14px',
                                                                        padding: '14px 16px',
                                                                        border: '1px solid #e2e8f0'
                                                                    }}
                                                                >
                                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px' }}>
                                                                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
                                                                            Headcount ({minD}–{maxD} Delegates)
                                                                        </span>
                                                                        <input
                                                                            type="number"
                                                                            min={minD}
                                                                            max={maxD}
                                                                            value={rawValue !== undefined ? rawValue : minD}
                                                                            onChange={handleDelegateInputChange}
                                                                            onBlur={handleDelegateBlur}
                                                                            style={{
                                                                                width: '78px',
                                                                                padding: '5px 8px',
                                                                                borderRadius: '8px',
                                                                                border: (isBelowMin || isAboveMax) ? '1.5px solid #dc2626' : '1.5px solid #cbd5e1',
                                                                                background: '#ffffff',
                                                                                fontWeight: 800,
                                                                                fontSize: '0.86rem',
                                                                                color: (isBelowMin || isAboveMax) ? '#dc2626' : '#0f172a',
                                                                                textAlign: 'center',
                                                                                boxSizing: 'border-box'
                                                                            }}
                                                                        />
                                                                    </div>
                                                                    {(isBelowMin || isAboveMax) && (
                                                                        <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#dc2626', marginBottom: '6px' }}>
                                                                            Enter between {minD} and {maxD} delegates
                                                                        </div>
                                                                    )}
                                                                    <input
                                                                        type="range"
                                                                        min={minD}
                                                                        max={maxD}
                                                                        value={clampedDelegates}
                                                                        onChange={(e) => setDelegateCounts(prev => ({ ...prev, [cIdx]: Number(e.target.value) }))}
                                                                        style={{ width: '100%', accentColor: '#be123c', cursor: 'pointer', margin: '4px 0' }}
                                                                    />
                                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #e2e8f0' }}>
                                                                        <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>Estimated Total:</span>
                                                                        <strong style={{ color: '#0f172a', fontSize: '1.05rem', fontWeight: 800 }}>
                                                                            ₹{estimatedSubtotal.toLocaleString('en-IN')}{' '}
                                                                            <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>+ GST</span>
                                                                        </strong>
                                                                    </div>
                                                                </div>

                                                                {/* Corporate Inclusions */}
                                                                {Array.isArray(corpPkg.inclusions) && corpPkg.inclusions.length > 0 && (
                                                                    <div style={{ flex: 1 }}>
                                                                        <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>
                                                                            Package Inclusions
                                                                        </div>
                                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                                                                            {corpPkg.inclusions.map((inc, iIdx) => (
                                                                                <div key={iIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.82rem', color: '#1e293b', lineHeight: 1.4 }}>
                                                                                    <FiCheckCircle size={14} style={{ color: '#10b981', flexShrink: 0, marginTop: '2px' }} />
                                                                                    <span>{inc}</span>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                )}

                                                                {/* Action CTAs */}
                                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '14px', borderTop: '1px solid #f1f5f9', marginTop: 'auto' }}>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setDelegateCounts(prev => ({ ...prev, [cIdx]: clampedDelegates }));
                                                                            setSelectedPackage({
                                                                                packageName: `${corpPkg.packageName} (${corpPkg.durationType})`,
                                                                                tier: corpPkg.durationType,
                                                                                pricingModel: 'per_delegate',
                                                                                durationType: corpPkg.durationType,
                                                                                pricePerDelegate: perRate,
                                                                                delegateCount: clampedDelegates,
                                                                                minDelegates: minD,
                                                                                maxDelegates: maxD,
                                                                                price: clampedDelegates * perRate,
                                                                                guestCount: clampedDelegates,
                                                                                inclusions: corpPkg.inclusions || []
                                                                            });
                                                                            setActiveTab('availability');
                                                                        }}
                                                                        style={{
                                                                            width: '100%',
                                                                            padding: '12px 18px',
                                                                            borderRadius: '9999px',
                                                                            border: 'none',
                                                                            background: 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)',
                                                                            color: '#ffffff',
                                                                            fontWeight: 700,
                                                                            fontSize: '0.84rem',
                                                                            cursor: 'pointer',
                                                                            display: 'flex',
                                                                            alignItems: 'center',
                                                                            justifyContent: 'center',
                                                                            gap: '8px',
                                                                            boxShadow: '0 6px 16px rgba(190, 18, 60, 0.2)'
                                                                        }}
                                                                    >
                                                                        <FiCalendar size={14} />
                                                                        <span>Book Corporate Package</span>
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setDelegateCounts(prev => ({ ...prev, [cIdx]: clampedDelegates }));
                                                                            setProposalForm(prev => ({
                                                                                ...prev,
                                                                                pricingMode: 'corporate',
                                                                                corporatePackageIdx: cIdx,
                                                                                corporateGuests: clampedDelegates
                                                                            }));
                                                                            setShowProposalModal(true);
                                                                        }}
                                                                        style={{
                                                                            width: '100%',
                                                                            padding: '10px 16px',
                                                                            borderRadius: '9999px',
                                                                            border: '1.5px solid #cbd5e1',
                                                                            background: '#ffffff',
                                                                            color: '#334155',
                                                                            fontWeight: 700,
                                                                            fontSize: '0.78rem',
                                                                            cursor: 'pointer',
                                                                            display: 'flex',
                                                                            alignItems: 'center',
                                                                            justifyContent: 'center',
                                                                            gap: '8px'
                                                                        }}
                                                                    >
                                                                        <FiDownload size={13} />
                                                                        <span>Auto-Calculate PDF Quote</span>
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Feature 7: 360° Virtual Walkthrough & Architectural Layout Tab */}
                            {activeTab === 'virtualTour' && (
                                <div className="animate-fade-in-up">
                                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 pb-3 border-bottom">
                                        <div>
                                            <div className="d-flex align-items-center gap-2 mb-1.5">
                                                <span className="badge rounded-pill px-2.5 py-1 fw-bold text-white shadow-2xs" 
                                                      style={{ background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)', fontSize: '0.68rem', letterSpacing: '0.05em' }}>
                                                    🌐 VIRTUAL EXPERIENCE & BLUEPRINT
                                                </span>
                                            </div>
                                            <h4 className="fw-bold text-dark mb-1" style={{ letterSpacing: '-0.02em' }}>
                                                360° Walkthrough & Floor Plan
                                            </h4>
                                            <p className="text-muted small mb-0" style={{ maxWidth: '650px' }}>
                                                Immerse yourself inside the venue space with spherical 360° navigation and inspect architectural layout dimensions.
                                            </p>
                                        </div>

                                        {/* Sub-tab view toggle if both are present */}
                                        {hasVirtualTour && hasFloorPlan && (
                                            <div className="btn-group p-1 bg-light rounded-pill border">
                                                <button 
                                                    className={`btn btn-sm rounded-pill px-3.5 py-1.5 fw-bold transition-all ${virtualTourTab === 'tour' ? 'btn-dark text-white shadow-xs' : 'text-muted border-0 bg-transparent'}`}
                                                    style={{ fontSize: '0.78rem' }}
                                                    onClick={() => setVirtualTourTab('tour')}
                                                >
                                                    🌐 360° Tour
                                                </button>
                                                <button 
                                                    className={`btn btn-sm rounded-pill px-3.5 py-1.5 fw-bold transition-all ${virtualTourTab === 'floorplan' ? 'btn-dark text-white shadow-xs' : 'text-muted border-0 bg-transparent'}`}
                                                    style={{ fontSize: '0.78rem' }}
                                                    onClick={() => setVirtualTourTab('floorplan')}
                                                >
                                                    📐 Architectural Blueprint
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Main Viewer Display - Renders exactly one viewer based on active selection */}
                                    {hasVirtualTour && (!hasFloorPlan || virtualTourTab === 'tour') && (
                                        <div className="mb-4">
                                            <VirtualTour360Viewer 
                                                virtualTour={venue.virtualTour} 
                                                venueName={venue.mahalName} 
                                            />
                                        </div>
                                    )}

                                    {hasFloorPlan && (!hasVirtualTour || virtualTourTab === 'floorplan') && (
                                        <div className="mb-4">
                                            <FloorPlanViewer floorPlan={venue.floorPlan} venueName={venue.mahalName} />
                                        </div>
                                    )}
                                </div>
                            )}

                            {activeTab === 'availability' && (
                                <div className="animate-fade-in-up">
                                    <div className="mb-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
                                        <div className="d-flex align-items-center gap-3">
                                            <h5 className="fw-bold mb-0">Booking Calendar</h5>
                                            <div className="d-flex gap-2">
                                                <button onClick={() => changePeriod(-1)} className="btn btn-sm btn-light rounded-circle p-2 d-flex align-items-center shadow-sm border"><FiArrowLeft size={14} /></button>
                                                <button onClick={toggleViewMode} className="btn btn-sm btn-light px-3 rounded-pill fw-bold border shadow-sm">
                                                    {calendarView === 'calendar' && calendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                                                    {calendarView === 'month' && calendarDate.getFullYear()}
                                                    {calendarView === 'year' && `${yearRangeStart} - ${yearRangeStart + 11}`}
                                                </button>
                                                <button onClick={() => changePeriod(1)} className="btn btn-sm btn-light rounded-circle p-2 d-flex align-items-center shadow-sm border"><FaChevronRight size={14} /></button>
                                            </div>
                                        </div>
                                        <div className="d-flex gap-3">
                                            <div className="d-flex align-items-center gap-2 small fw-bold" style={{ fontSize: '0.75rem', color: '#888' }}><div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#e5e7eb' }}></div> Closed</div>
                                            <div className="d-flex align-items-center gap-2 small fw-bold" style={{ fontSize: '0.75rem', color: '#065f46' }}><div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#10b981' }}></div> Available</div>
                                            <div className="d-flex align-items-center gap-2 small fw-bold" style={{ fontSize: '0.75rem', color: '#92400e' }}><div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#f59e0b' }}></div> Partially Booked</div>
                                            <div className="d-flex align-items-center gap-2 small fw-bold" style={{ fontSize: '0.75rem', color: '#991b1b' }}><div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#dc3545' }}></div> Booked</div>
                                        </div>
                                    </div>

                                    <div className="calendar-container bg-light p-3 p-md-4 rounded-4 border position-relative overflow-hidden" style={{ minHeight: '380px' }}>
                                        {calendarView === 'calendar' && (
                                            <div className="animate-fade-in">
                                                <div className="calendar-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px' }}>
                                                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, idx) => (
                                                        <div key={`${day}-${idx}`} className="text-center small fw-bold text-muted pb-2" style={{ fontSize: '0.7rem' }}>{day}</div>
                                                    ))}

                                                    {(() => {
                                                        const firstDay = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), 1).getDay();
                                                        const daysInMonth = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 0).getDate();
                                                        const prevDays = Array.from({ length: firstDay });
                                                        const currentDays = Array.from({ length: daysInMonth }, (_, i) => i + 1);

                                                        return (
                                                            <>
                                                                {prevDays.map((_, i) => <div key={`empty-${i}`} />)}
                                                                {currentDays.map(day => {
                                                                    const dateObj = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), day);
                                                                    const { status } = getBookingStatus(dateObj);

                                                                    let bgColor = 'white';
                                                                    let textColor = '#666';
                                                                    let borderColor = 'rgba(0,0,0,0.05)';
                                                                    let cursorStyle = 'pointer';

                                                                    if (status === 'Closed') {
                                                                        bgColor = '#f9fafb';
                                                                        textColor = '#9ca3af';
                                                                        borderColor = '#e5e7eb';
                                                                        cursorStyle = 'not-allowed';
                                                                    } else if (status === 'Available') {
                                                                        bgColor = '#f0fdf4';
                                                                        textColor = '#16a34a';
                                                                        borderColor = '#10b981';
                                                                    } else if (status.includes('Free')) {
                                                                        bgColor = '#fffbeb';
                                                                        textColor = '#d97706';
                                                                        borderColor = '#f59e0b';
                                                                    } else if (status.includes('Booked')) {
                                                                        bgColor = '#fef2f2';
                                                                        textColor = '#dc3545';
                                                                        borderColor = '#dc3545';
                                                                    }

                                                                    return (
                                                                        <div
                                                                            key={day}
                                                                            className="calendar-day-box shadow-sm transition-all"
                                                                            onClick={() => handleDateClick(dateObj, status)}
                                                                            style={{
                                                                                aspectRatio: '1/1',
                                                                                background: bgColor,
                                                                                color: textColor,
                                                                                borderRadius: '12px',
                                                                                display: 'flex',
                                                                                flexDirection: 'column',
                                                                                alignItems: 'center',
                                                                                justifyContent: 'center',
                                                                                cursor: cursorStyle,
                                                                                border: `1px solid ${borderColor}`,
                                                                                boxShadow: bgColor !== 'white' && status !== 'Closed' ? '0 2px 8px rgba(0,0,0,0.02)' : 'none',
                                                                                position: 'relative',
                                                                                opacity: status === 'Closed' || status.includes('Booked') ? 0.6 : 1,
                                                                                textDecoration: status === 'Closed' || status.includes('Booked') ? 'line-through' : 'none'
                                                                            }}
                                                                        >
                                                                            <div className="fw-bold" style={{ fontSize: '0.75rem' }}>{day}</div>
                                                                            {status !== 'Available' && status !== 'Booked' && (
                                                                                <div style={{ position: 'absolute', bottom: '4px', width: '4px', height: '4px', borderRadius: '50%', background: textColor }}></div>
                                                                            )}
                                                                        </div>
                                                                    );
                                                                })}
                                                            </>
                                                        );
                                                    })()}
                                                </div>
                                            </div>
                                        )}

                                        {calendarView === 'month' && (
                                            <div className="animate-fade-in py-3">
                                                <div className="row g-3">
                                                    {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((month, idx) => (
                                                        <div key={month} className="col-4 col-md-3">
                                                            <div
                                                                onClick={() => { setCalendarDate(new Date(calendarDate.getFullYear(), idx, 1)); setCalendarView('calendar'); }}
                                                                className={`p-3 rounded-4 border text-center fw-bold transition-all hover-scale-sm cursor-pointer ${calendarDate.getMonth() === idx ? 'bg-danger text-white shadow-lg border-0' : 'bg-white shadow-sm'}`}
                                                            >
                                                                {month}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {calendarView === 'year' && (
                                            <div className="animate-fade-in py-3">
                                                <div className="row g-3">
                                                    {Array.from({ length: 12 }, (_, i) => yearRangeStart + i).map((year) => (
                                                        <div key={year} className="col-4 col-md-3">
                                                            <div
                                                                onClick={() => { setCalendarDate(new Date(year, calendarDate.getMonth(), 1)); setCalendarView('month'); }}
                                                                className={`p-3 rounded-4 border text-center fw-bold transition-all hover-scale-sm cursor-pointer ${calendarDate.getFullYear() === year ? 'bg-danger text-white shadow-lg border-0' : 'bg-white shadow-sm'}`}
                                                            >
                                                                {year}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="mt-4 p-3 p-md-4 rounded-4 border bg-white shadow-sm">
                                        <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
                                            <FiCalendar className="text-danger" /> Selection Summary
                                        </h6>
                                        <p className="text-muted small mb-3">Availability for {calendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} is displayed above.</p>
                                        <div className="row g-2">
                                            <div className="col-6">
                                                <div className="p-2 border rounded-3 text-center">
                                                    <div className="text-muted fw-bold" style={{ fontSize: '0.55rem' }}>MORNING</div>
                                                    <div className="fw-bold small">{format12Hour(venue.morningTimeFrom)} - {format12Hour(venue.morningTimeTo)}</div>
                                                </div>
                                            </div>
                                            <div className="col-6">
                                                <div className="p-2 border rounded-3 text-center">
                                                    <div className="text-muted fw-bold" style={{ fontSize: '0.55rem' }}>EVENING</div>
                                                    <div className="fw-bold small">{format12Hour(venue.eveningTimeFrom)} - {format12Hour(venue.eveningTimeTo)}</div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'reviews' && (
                                <div className="animate-fade-in-up">
                                    {/* Compact Multi-Aspect Rating Summary Card */}
                                    {reviewSummary && reviewSummary.totalReviews > 0 ? (
                                        <div 
                                            className="rounded-4 p-3.5 p-md-4 mb-3 border shadow-xs"
                                            style={{ 
                                                background: 'linear-gradient(135deg, #ffffff 0%, #fafbfc 100%)',
                                                borderColor: '#e2e8f0'
                                            }}
                                        >
                                            <div className="row g-3 g-md-4 align-items-center">
                                                {/* Left Column: Cohesive Score Block */}
                                                <div className="col-12 col-md-5 review-summary-left">
                                                    <div className="d-flex align-items-center gap-3">
                                                        <div 
                                                            className="rounded-4 p-2.5 d-flex flex-column align-items-center justify-content-center shadow-xs text-white text-center flex-shrink-0"
                                                            style={{ 
                                                                width: '92px',
                                                                height: '92px',
                                                                background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                                                                border: '1px solid #334155'
                                                            }}
                                                        >
                                                            <span className="h3 fw-bolder mb-0 lh-1 text-white" style={{ letterSpacing: '-0.02em' }}>
                                                                {reviewSummary.overallRating.toFixed(1)}
                                                            </span>
                                                            <div className="d-flex align-items-center gap-1 mt-2">
                                                                {[1, 2, 3, 4, 5].map(s => (
                                                                    <FiStar 
                                                                        key={s} 
                                                                        size={11} 
                                                                        fill={s <= Math.round(reviewSummary.overallRating) ? '#fbbf24' : 'none'} 
                                                                        color={s <= Math.round(reviewSummary.overallRating) ? '#fbbf24' : 'rgba(255,255,255,0.4)'} 
                                                                    />
                                                                ))}
                                                            </div>
                                                        </div>

                                                        <div style={{ minWidth: 0 }}>
                                                            <div className="d-flex align-items-center gap-1.5 mb-1.5 flex-wrap">
                                                                <span 
                                                                    className="badge rounded-pill px-2.5 py-1 fw-bold"
                                                                    style={{ 
                                                                        background: getRatingSentiment(reviewSummary.overallRating).bg,
                                                                        color: getRatingSentiment(reviewSummary.overallRating).text,
                                                                        fontSize: '0.68rem',
                                                                        border: `1px solid ${getRatingSentiment(reviewSummary.overallRating).border}`
                                                                    }}
                                                                >
                                                                    {getRatingSentiment(reviewSummary.overallRating).label}
                                                                </span>
                                                                {reviewSummary.verifiedCount > 0 && (
                                                                    <span className="badge rounded-pill px-2 py-1 fw-semibold d-inline-flex align-items-center gap-1" style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', fontSize: '0.65rem' }}>
                                                                        <FiCheckCircle size={10} /> {reviewSummary.verifiedCount} Verified
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="fw-bold text-dark" style={{ fontSize: '0.94rem' }}>
                                                                {reviewSummary.totalReviews >= 100 
                                                                    ? `${reviewSummary.totalReviews}+ Customer Reviews` 
                                                                    : `${reviewSummary.totalReviews} ${reviewSummary.totalReviews === 1 ? 'Customer Review' : 'Customer Reviews'}`}
                                                            </div>
                                                            <div className="text-muted" style={{ fontSize: '0.73rem' }}>
                                                                Overall guest satisfaction score
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Right Column: 5 Full-Width Linear Progress Bars (100% Aligned) */}
                                                <div className="col-12 col-md-7 review-summary-right">
                                                    <div className="d-flex flex-column gap-2">
                                                        {ASPECT_CONFIG.map(aspect => {
                                                            const score = reviewSummary.aspectAverages?.[aspect.key] || 0;
                                                            const pct = Math.round((score / 5) * 100);
                                                            
                                                            let barGradient = 'linear-gradient(90deg, #10b981 0%, #059669 100%)';
                                                            if (score < 2.5) barGradient = 'linear-gradient(90deg, #f87171 0%, #ef4444 100%)';
                                                            else if (score < 3.8) barGradient = 'linear-gradient(90deg, #f59e0b 0%, #d97706 100%)';
                                                            else if (score < 4.5) barGradient = 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)';

                                                            return (
                                                                <div key={aspect.key} className="d-flex align-items-center justify-content-between gap-3">
                                                                    <div className="d-flex align-items-center gap-2" style={{ minWidth: '155px' }}>
                                                                        <span 
                                                                            className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                                                                            style={{ width: '22px', height: '22px', background: aspect.iconBg, color: aspect.iconColor }}
                                                                        >
                                                                            {aspect.icon}
                                                                        </span>
                                                                        <span className="fw-semibold text-dark small text-truncate" style={{ fontSize: '0.78rem' }}>
                                                                            {aspect.label}
                                                                        </span>
                                                                    </div>
                                                                    <div className="progress flex-grow-1" style={{ height: '6px', backgroundColor: '#f1f5f9', borderRadius: '10px' }}>
                                                                        <div 
                                                                            className="progress-bar rounded-pill" 
                                                                            style={{ width: `${pct}%`, background: barGradient }}
                                                                        />
                                                                    </div>
                                                                    <span className="fw-bold text-dark small text-end" style={{ minWidth: '28px', fontSize: '0.78rem' }}>
                                                                        {score > 0 ? score.toFixed(1) : '—'}
                                                                    </span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="p-3 p-md-4 rounded-4 border bg-white shadow-xs text-center mb-4">
                                            <h6 className="fw-bold text-dark mb-1">No Reviews Yet</h6>
                                            <p className="text-muted small mb-0">Be the first to share your experience with this venue!</p>
                                        </div>
                                    )}

                                    {/* Customer Event Photo & Video Showcase Reel */}
                                    {customerMedia && customerMedia.length > 0 && (
                                        <div 
                                            className="rounded-4 p-3.5 p-md-4 mb-3 border shadow-xs"
                                            style={{ 
                                                background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                                                borderColor: '#334155',
                                                color: '#fff'
                                            }}
                                        >
                                            <div className="d-flex align-items-center justify-content-between mb-3">
                                                <div className="d-flex align-items-center gap-2">
                                                    <span className="badge rounded-circle p-2 bg-danger text-white d-inline-flex align-items-center justify-content-center">
                                                        <FiCamera size={14} />
                                                    </span>
                                                    <div>
                                                        <div className="fw-bold d-flex align-items-center gap-2" style={{ fontSize: '0.92rem' }}>
                                                            <span>Event Photos &amp; Highlights</span>
                                                            <span className="badge rounded-pill bg-white text-dark fw-bold px-2 py-0.5" style={{ fontSize: '0.68rem' }}>
                                                                {customerMedia.length} {customerMedia.length === 1 ? 'Item' : 'Items'}
                                                            </span>
                                                        </div>
                                                        <div className="text-white-50 small" style={{ fontSize: '0.72rem' }}>
                                                            Real celebrations and venue setups shared by past hosts and guests
                                                        </div>
                                                    </div>
                                                </div>
                                                <span className="text-white-50 small d-none d-md-inline" style={{ fontSize: '0.72rem' }}>
                                                    Click any item to preview
                                                </span>
                                            </div>

                                            {/* Horizontal Scroll Reel */}
                                            <div className="d-flex gap-2.5 overflow-auto pb-2 scrollbar-none" style={{ maxWidth: '100%' }}>
                                                {customerMedia.map((item, idx) => (
                                                    <div 
                                                        key={item.id || idx}
                                                        onClick={() => openMediaLightbox(customerMedia, idx)}
                                                        className="position-relative rounded-3 overflow-hidden flex-shrink-0 cursor-pointer hover-scale-sm transition-all"
                                                        style={{ 
                                                            width: '110px', 
                                                            height: '110px', 
                                                            border: '1.5px solid rgba(255,255,255,0.15)',
                                                            backgroundColor: '#000'
                                                        }}
                                                    >
                                                        {item.type === 'video' ? (
                                                            <div className="w-100 h-100 position-relative d-flex align-items-center justify-content-center bg-black">
                                                                <video 
                                                                    src={resolveMediaUrl(item.url)} 
                                                                    className="w-100 h-100 object-fit-cover opacity-75"
                                                                    preload="metadata"
                                                                />
                                                                <div 
                                                                    className="position-absolute rounded-circle d-flex align-items-center justify-content-center shadow-lg text-white"
                                                                    style={{ width: '32px', height: '32px', background: 'rgba(220, 38, 38, 0.85)', backdropFilter: 'blur(4px)' }}
                                                                >
                                                                    <FaPlay size={11} className="ms-0.5" />
                                                                </div>
                                                                <span 
                                                                    className="position-absolute bottom-0 start-0 m-1 px-1.5 py-0.5 rounded-1 fw-bold text-white bg-dark bg-opacity-75"
                                                                    style={{ fontSize: '0.6rem', letterSpacing: '0.04em' }}
                                                                >
                                                                    VIDEO
                                                                </span>
                                                            </div>
                                                        ) : (
                                                            <img 
                                                                src={resolveMediaUrl(item.url)} 
                                                                alt={item.caption || 'Event media'} 
                                                                className="w-100 h-100 object-fit-cover"
                                                                loading="lazy"
                                                            />
                                                        )}
                                                        <div 
                                                            className="position-absolute top-0 end-0 m-1 badge rounded-pill px-1.5 py-0.5 text-white fw-bold d-flex align-items-center gap-0.5"
                                                            style={{ background: 'rgba(0,0,0,0.65)', fontSize: '0.62rem' }}
                                                        >
                                                            <FiStar size={8} fill="#f59e0b" color="#f59e0b" />
                                                            <span>{(item.rating || 5).toFixed(1)}</span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Action & Filter Toolbar */}
                                    <div className="p-3 rounded-4 bg-white border shadow-2xs mb-3">
                                        {/* Row 1: Filter Pills */}
                                        <div className="d-flex flex-wrap align-items-center gap-2 pb-2 mb-2 border-bottom" style={{ borderColor: '#f1f5f9' }}>
                                            <span className="text-muted fw-bold text-uppercase me-1" style={{ fontSize: '0.66rem', letterSpacing: '0.06em' }}>
                                                Filter:
                                            </span>

                                            {/* All / Star Filters */}
                                            {['all', '5', '4', '3', '2', '1'].map(f => {
                                                const isActive = f === 'all'
                                                    ? (reviewRatingFilter === 'all' && reviewFilterType === 'all')
                                                    : reviewRatingFilter === f;
                                                return (
                                                    <button
                                                        key={f}
                                                        type="button"
                                                        onClick={() => {
                                                            setReviewRatingFilter(f);
                                                            if (f === 'all') {
                                                                setReviewFilterType('all');
                                                            }
                                                            setVisibleReviewsCount(5);
                                                        }}
                                                        className={`btn btn-sm rounded-pill fw-semibold transition-all ${
                                                            isActive
                                                                ? 'btn-dark text-white shadow-2xs'
                                                                : 'btn-light text-muted border-0'
                                                        }`}
                                                        style={{ fontSize: '0.72rem', padding: '5px 12px', whiteSpace: 'nowrap' }}
                                                    >
                                                        {f === 'all' ? 'All Stars' : `${f} ★`}
                                                    </button>
                                                );
                                            })}

                                            <div className="d-none d-sm-block border-start mx-1" style={{ height: '18px' }} />

                                            {/* Media Filter Pill */}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setReviewFilterType(reviewFilterType === 'media' ? 'all' : 'media');
                                                    setVisibleReviewsCount(5);
                                                }}
                                                className={`btn btn-sm rounded-pill fw-semibold d-inline-flex align-items-center gap-1.5 transition-all ${
                                                    reviewFilterType === 'media'
                                                        ? 'btn-danger text-white shadow-2xs'
                                                        : 'btn-light text-muted border-0'
                                                }`}
                                                style={{ fontSize: '0.72rem', padding: '5px 12px', whiteSpace: 'nowrap' }}
                                            >
                                                <FiCamera size={12} />
                                                <span>With Media ({reviewSummary?.mediaCount || customerMedia.length})</span>
                                            </button>

                                            {/* Verified Filter Pill */}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setReviewFilterType(reviewFilterType === 'verified' ? 'all' : 'verified');
                                                    setVisibleReviewsCount(5);
                                                }}
                                                className={`btn btn-sm rounded-pill fw-semibold d-inline-flex align-items-center gap-1.5 transition-all ${
                                                    reviewFilterType === 'verified'
                                                        ? 'btn-success text-white shadow-2xs'
                                                        : 'btn-light text-muted border-0'
                                                }`}
                                                style={{ fontSize: '0.72rem', padding: '5px 12px', whiteSpace: 'nowrap' }}
                                            >
                                                <FiCheckCircle size={12} />
                                                <span>Verified Hosts ({reviewSummary?.verifiedCount || reviews.filter(r => r.isVerifiedBooking).length})</span>
                                            </button>
                                        </div>

                                        {/* Row 2: Count Summary + Sort & Write Review */}
                                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-1">
                                            <div className="d-flex align-items-center gap-2">
                                                <span className="text-muted small fw-medium" style={{ fontSize: '0.76rem' }}>
                                                    Showing <strong className="text-dark">{filteredReviews.length}</strong> {filteredReviews.length === 1 ? 'review' : 'reviews'}
                                                </span>
                                                {(reviewRatingFilter !== 'all' || reviewFilterType !== 'all') && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-link btn-sm p-0 text-danger text-decoration-none fw-bold"
                                                        style={{ fontSize: '0.72rem' }}
                                                        onClick={() => {
                                                            setReviewRatingFilter('all');
                                                            setReviewFilterType('all');
                                                            setVisibleReviewsCount(5);
                                                        }}
                                                    >
                                                        Reset
                                                    </button>
                                                )}
                                            </div>

                                            <div className="d-flex align-items-center gap-2 ms-auto">
                                                <select
                                                    className="form-select form-select-sm rounded-pill border bg-light shadow-2xs"
                                                    style={{ fontSize: '0.74rem', width: 'auto', paddingLeft: '12px', paddingRight: '2rem', height: '34px', fontWeight: 600, color: '#334155' }}
                                                    value={reviewSort}
                                                    onChange={(e) => setReviewSort(e.target.value)}
                                                >
                                                    <option value="newest">Most Recent</option>
                                                    <option value="highest">Highest Rated</option>
                                                    <option value="lowest">Lowest Rated</option>
                                                    <option value="helpful">Most Helpful</option>
                                                </select>

                                                <button
                                                    type="button"
                                                    onClick={() => setShowReviewForm(!showReviewForm)}
                                                    className="btn btn-sm rounded-pill px-3 fw-bold d-inline-flex align-items-center gap-1.5 shadow-xs text-white"
                                                    style={{
                                                        background: 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)',
                                                        border: 'none',
                                                        fontSize: '0.75rem',
                                                        height: '34px',
                                                        whiteSpace: 'nowrap'
                                                    }}
                                                >
                                                    <FiEdit3 size={12} />
                                                    <span>{showReviewForm ? 'Cancel' : 'Write Review'}</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Collapsible / Expandable Review Submission Form */}
                                    {showReviewForm && (
                                        <div className="animate-fade-in mb-4">
                                            {user ? (
                                                <div 
                                                    className="rounded-4 bg-white border shadow-sm p-3.5 p-md-4"
                                                    style={{ 
                                                        borderColor: '#e2e8f0',
                                                        borderTop: '4px solid #be123c',
                                                        borderRadius: '1.25rem',
                                                        boxShadow: '0 8px 30px -6px rgba(0,0,0,0.06)'
                                                    }}
                                                >
                                                        {/* Verified Host Detected VIP Banner */}
                                                        {userEligibility.isVerified ? (
                                                            <div 
                                                                className="d-flex align-items-start gap-3 p-3 rounded-4 mb-3.5 border shadow-2xs"
                                                                style={{ 
                                                                    background: 'linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)', 
                                                                    borderColor: '#a7f3d0' 
                                                                }}
                                                            >
                                                                <div 
                                                                    className="rounded-circle d-flex align-items-center justify-content-center text-white shadow-xs flex-shrink-0"
                                                                    style={{ width: '34px', height: '34px', background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)' }}
                                                                >
                                                                    <FiCheckCircle size={18} />
                                                                </div>
                                                                <div className="flex-grow-1">
                                                                    <div className="d-flex align-items-center flex-wrap gap-2">
                                                                        <span className="fw-bolder text-success" style={{ fontSize: '0.86rem' }}>
                                                                            ✓ Verified Host Privileges Active
                                                                        </span>
                                                                        <span 
                                                                            className="badge rounded-pill fw-bold"
                                                                            style={{ background: '#d1fae5', color: '#047857', fontSize: '0.65rem', border: '1px solid #6ee7b7' }}
                                                                        >
                                                                            Official Verified Reservation
                                                                        </span>
                                                                    </div>
                                                                    <div className="text-muted small mt-1" style={{ fontSize: '0.75rem', lineHeight: '1.5' }}>
                                                                        We confirmed your reservation for <strong>{userEligibility.booking?.eventType || 'Celebration'}</strong> ({userEligibility.booking?.date ? new Date(userEligibility.booking.date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : 'Verified Date'}). Your review will carry the prestigious <strong>Verified Event Host</strong> badge.
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <div 
                                                                className="d-flex align-items-center gap-3 p-3 rounded-4 mb-3.5 border"
                                                                style={{ background: '#f8fafc', borderColor: '#e2e8f0' }}
                                                            >
                                                                <div
                                                                    className="rounded-circle bg-primary bg-opacity-10 text-primary d-inline-flex align-items-center justify-content-center flex-shrink-0"
                                                                    style={{ width: '34px', height: '34px' }}
                                                                >
                                                                    <FiShield size={16} />
                                                                </div>
                                                                <div className="text-muted small" style={{ fontSize: '0.76rem', lineHeight: '1.5' }}>
                                                                    <strong className="text-dark">Authentic Community Reviews:</strong> Share your candid experience. If you booked through Mehfil One, your booking is automatically cross-referenced and verified.
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Header & Live Overall Sentiment Badge */}
                                                        <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 mb-3.5 pb-3 border-bottom">
                                                            <div>
                                                                <h5 className="fw-bolder mb-1 text-dark" style={{ letterSpacing: '-0.01em' }}>
                                                                    Rate Your Venue Experience
                                                                </h5>
                                                                <p className="text-muted small mb-0" style={{ fontSize: '0.76rem' }}>
                                                                    Multi-aspect scores & real photos guide future families to their dream venue.
                                                                </p>
                                                            </div>
                                                            <div 
                                                                className="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill shadow-2xs flex-shrink-0"
                                                                style={{ 
                                                                    background: getRatingSentiment(newReview.rating).bg,
                                                                    border: `1.5px solid ${getRatingSentiment(newReview.rating).border}`
                                                                }}
                                                            >
                                                                <div className="d-flex align-items-center gap-0.5">
                                                                    {[1, 2, 3, 4, 5].map(s => (
                                                                        <FiStar 
                                                                            key={s} 
                                                                            size={12} 
                                                                            fill={s <= Math.round(newReview.rating) ? '#f59e0b' : 'none'} 
                                                                            color={s <= Math.round(newReview.rating) ? '#f59e0b' : '#cbd5e1'} 
                                                                        />
                                                                    ))}
                                                                </div>
                                                                <span className="fw-bold small" style={{ color: getRatingSentiment(newReview.rating).text, fontSize: '0.78rem' }}>
                                                                    {newReview.rating.toFixed(1)} • {getRatingSentiment(newReview.rating).label}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <form onSubmit={handleAddReview}>
                                                            {/* Celebration Type Selection - Symmetrical 3x2 Grid with Vector SVG Icons */}
                                                            <div className="mb-3.5">
                                                                <label className="form-label fw-bold small text-dark mb-2 d-flex align-items-center gap-1.5" style={{ fontSize: '0.78rem' }}>
                                                                    <FaCrown className="text-warning" size={13} />
                                                                    <span>Select Celebration Type *</span>
                                                                </label>
                                                                <div className="row row-cols-2 row-cols-md-3 g-2">
                                                                    {[
                                                                        { label: 'Wedding / Reception', icon: <FaRing size={13} />, color: '#e11d48' },
                                                                        { label: 'Engagement Ceremony', icon: <FaGlassCheers size={13} />, color: '#d97706' },
                                                                        { label: 'Birthday Celebration', icon: <FaBirthdayCake size={13} />, color: '#8b5cf6' },
                                                                        { label: 'Corporate Conference', icon: <FaBriefcase size={13} />, color: '#2563eb' },
                                                                        { label: 'Family Gathering', icon: <FaUsers size={13} />, color: '#059669' },
                                                                        { label: 'Cultural / Religious', icon: <FaLandmark size={13} />, color: '#b45309' }
                                                                    ].map(cat => {
                                                                        const isSelected = newReview.eventType === cat.label;
                                                                        return (
                                                                            <div key={cat.label} className="col">
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => setNewReview({ ...newReview, eventType: cat.label })}
                                                                                    className={`w-100 btn btn-sm rounded-3 py-2 px-2.5 fw-semibold d-inline-flex align-items-center justify-content-center gap-2 transition-all ${
                                                                                        isSelected 
                                                                                            ? 'btn-danger text-white shadow-2xs' 
                                                                                            : 'btn-light text-dark border bg-white hover-bg-light'
                                                                                    }`}
                                                                                    style={{ 
                                                                                        fontSize: '0.76rem',
                                                                                        borderColor: isSelected ? '#be123c' : '#e2e8f0',
                                                                                        background: isSelected ? 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)' : '#fff'
                                                                                    }}
                                                                                >
                                                                                    <span className="d-inline-flex align-items-center flex-shrink-0" style={{ color: isSelected ? '#fff' : cat.color }}>
                                                                                        {cat.icon}
                                                                                    </span>
                                                                                    <span className="fw-semibold text-nowrap">{cat.label}</span>
                                                                                </button>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>

                                                            {/* 5-Aspect Interactive Star Rating Cards (3x2 Balanced Grid) */}
                                                            <div className="mb-3.5">
                                                                <div className="d-flex align-items-center justify-content-between mb-2">
                                                                    <label className="form-label fw-bold small text-dark mb-0" style={{ fontSize: '0.78rem' }}>
                                                                        Multi-Aspect Quality Breakdown (Tap stars to rate)
                                                                    </label>
                                                                    <span className="text-muted small" style={{ fontSize: '0.7rem' }}>
                                                                        1 = Poor, 5 = Exceptional
                                                                    </span>
                                                                </div>

                                                                <div className="row g-2.5">
                                                                    {ASPECT_CONFIG.map(aspect => {
                                                                        const currentScore = newReview.aspects?.[aspect.key] || 5;
                                                                        return (
                                                                            <div key={aspect.key} className="col-12 col-md-6">
                                                                                <div 
                                                                                    className="aspect-rating-card h-100 p-2.5 p-sm-3 rounded-4 bg-white border transition-all d-flex flex-column justify-content-between"
                                                                                    style={{ borderColor: '#e2e8f0', minHeight: '82px' }}
                                                                                >
                                                                                    {/* Top row: Icon + Title + Score */}
                                                                                    <div className="d-flex align-items-center justify-content-between mb-1.5">
                                                                                        <div className="d-flex align-items-center gap-2">
                                                                                            <span 
                                                                                                className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                                                                                                style={{ width: '28px', height: '28px', background: aspect.iconBg, color: aspect.iconColor }}
                                                                                            >
                                                                                                {aspect.icon}
                                                                                            </span>
                                                                                            <span className="fw-bold text-dark small" style={{ fontSize: '0.82rem' }}>
                                                                                                {aspect.label}
                                                                                            </span>
                                                                                        </div>
                                                                                        <span className="badge rounded-pill bg-light text-dark fw-bold px-2 py-0.5 border" style={{ fontSize: '0.72rem' }}>
                                                                                            {currentScore}.0 ★
                                                                                        </span>
                                                                                    </div>

                                                                                    {/* Bottom row: Subtitle + Stars */}
                                                                                    <div className="d-flex align-items-center justify-content-between gap-2 pt-2 mt-1 border-top border-light">
                                                                                        <span className="text-muted small" style={{ fontSize: '0.69rem', flex: 1, minWidth: 0, lineHeight: 1.3 }}>
                                                                                            {aspect.desc}
                                                                                        </span>
                                                                                        <div className="d-flex align-items-center gap-1">
                                                                                            {[1, 2, 3, 4, 5].map(star => (
                                                                                                <button
                                                                                                    key={star}
                                                                                                    type="button"
                                                                                                    className="star-rating-btn btn btn-link p-0 text-decoration-none border-0 transition-all cursor-pointer"
                                                                                                    style={{ lineHeight: 1 }}
                                                                                                    onClick={() => setAspectRating(aspect.key, star)}
                                                                                                    title={`Rate ${star} / 5`}
                                                                                                >
                                                                                                    <FiStar
                                                                                                        size={18}
                                                                                                        fill={star <= currentScore ? '#f59e0b' : 'none'}
                                                                                                        color={star <= currentScore ? '#f59e0b' : '#cbd5e1'}
                                                                                                    />
                                                                                                </button>
                                                                                            ))}
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    })}

                                                                    {/* 6th Slot: Live Overall Rating Summary Block */}
                                                                    <div className="col-12 col-md-6">
                                                                        <div 
                                                                            className="h-100 p-2.5 p-sm-3 rounded-4 border d-flex flex-column justify-content-between"
                                                                            style={{ 
                                                                                background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', 
                                                                                borderColor: '#334155',
                                                                                color: '#fff',
                                                                                minHeight: '82px'
                                                                            }}
                                                                        >
                                                                            <div className="d-flex align-items-center justify-content-between mb-1.5">
                                                                                <div className="d-flex align-items-center gap-2">
                                                                                    <span className="rounded-circle p-1 bg-white bg-opacity-10 text-warning d-inline-flex">
                                                                                        <FiAward size={14} />
                                                                                    </span>
                                                                                    <span className="fw-bold small text-white" style={{ fontSize: '0.82rem' }}>
                                                                                        Overall Calculated Rating
                                                                                    </span>
                                                                                </div>
                                                                                <span 
                                                                                    className="badge rounded-pill fw-bold"
                                                                                    style={{ 
                                                                                        background: getRatingSentiment(newReview.rating).bg, 
                                                                                        color: getRatingSentiment(newReview.rating).text,
                                                                                        fontSize: '0.72rem' 
                                                                                    }}
                                                                                >
                                                                                    {getRatingSentiment(newReview.rating).label}
                                                                                </span>
                                                                            </div>

                                                                            <div className="d-flex align-items-center justify-content-between pt-2 mt-1 border-top border-secondary border-opacity-25">
                                                                                <span className="text-white-50 small" style={{ fontSize: '0.7rem' }}>
                                                                                    Mean score of 5 aspects above
                                                                                </span>
                                                                                <div className="d-flex align-items-center gap-2">
                                                                                    <span className="h5 fw-bolder mb-0 text-white lh-1">
                                                                                        {newReview.rating.toFixed(1)}
                                                                                    </span>
                                                                                    <div className="d-flex align-items-center gap-1">
                                                                                        {[1, 2, 3, 4, 5].map(s => (
                                                                                            <FiStar 
                                                                                                key={s} 
                                                                                                size={13} 
                                                                                                fill={s <= Math.round(newReview.rating) ? '#fbbf24' : 'none'} 
                                                                                                color={s <= Math.round(newReview.rating) ? '#fbbf24' : 'rgba(255,255,255,0.3)'} 
                                                                                            />
                                                                                        ))}
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Written Feedback Textarea */}
                                                            <div className="mb-3.5">
                                                                <div className="d-flex align-items-center justify-content-between mb-1.5">
                                                                    <label className="form-label fw-bold small text-dark mb-0 d-flex align-items-center gap-1.5" style={{ fontSize: '0.78rem' }}>
                                                                        <FiEdit3 className="text-danger" />
                                                                        <span>Detailed Written Feedback *</span>
                                                                    </label>
                                                                    <span className="text-muted" style={{ fontSize: '0.68rem' }}>
                                                                        {newReview.comment.length} characters
                                                                    </span>
                                                                </div>
                                                                <textarea
                                                                    className="form-control p-3 shadow-2xs"
                                                                    rows="3"
                                                                    placeholder="Share specific details: hall layout, AC cooling performance, catering taste, staff coordination, parking ease, and venue manager support..."
                                                                    value={newReview.comment}
                                                                    onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                                                                    style={{ 
                                                                        borderRadius: '0.85rem', 
                                                                        fontSize: '0.84rem', 
                                                                        border: '1.5px solid #e2e8f0', 
                                                                        background: '#fafbfc',
                                                                        lineHeight: '1.6'
                                                                    }}
                                                                    required
                                                                ></textarea>
                                                            </div>

                                                            {/* Visual Uploads Area (Clean 50/50 Dual Dropzones) */}
                                                            <div className="mb-3.5">
                                                                <div className="d-flex align-items-center justify-content-between mb-2">
                                                                    <label className="form-label fw-bold small text-dark mb-0 d-flex align-items-center gap-1.5" style={{ fontSize: '0.78rem' }}>
                                                                        <FiCamera className="text-danger" size={14} />
                                                                        <span>Event Visuals Upload (Optional)</span>
                                                                    </label>
                                                                    <span className="badge rounded-pill bg-light text-muted border px-2 py-0.5" style={{ fontSize: '0.68rem' }}>
                                                                        {(newReview.photos?.length || 0) + (newReview.video ? 1 : 0)} / 7 Total Added
                                                                    </span>
                                                                </div>

                                                                <div className="row g-2.5">
                                                                    {/* Photo Upload Box (col-12 col-md-6) */}
                                                                    <div className="col-12 col-md-6">
                                                                        <div className="p-3 rounded-4 bg-white border h-100 d-flex flex-column justify-content-between" style={{ borderColor: '#e2e8f0' }}>
                                                                            <div className="d-flex align-items-center justify-content-between mb-2">
                                                                                <span className="fw-bold text-dark small d-flex align-items-center gap-1.5" style={{ fontSize: '0.78rem' }}>
                                                                                    <FiImage className="text-primary" /> Event Photos
                                                                                </span>
                                                                                <span className="badge rounded-pill bg-light text-muted fw-semibold" style={{ fontSize: '0.68rem' }}>
                                                                                    {newReview.photos?.length || 0} / 6
                                                                                </span>
                                                                            </div>

                                                                            {/* Photo Previews */}
                                                                            {newReview.photoPreviews && newReview.photoPreviews.length > 0 && (
                                                                                <div className="d-flex flex-wrap gap-2 mb-2">
                                                                                    {newReview.photoPreviews.map((preview, pIdx) => (
                                                                                        <div 
                                                                                            key={pIdx} 
                                                                                            className="position-relative rounded-3 overflow-hidden border shadow-xs"
                                                                                            style={{ width: '64px', height: '64px' }}
                                                                                        >
                                                                                            <img src={preview} alt="preview" className="w-100 h-100 object-fit-cover" />
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() => handleRemovePhoto(pIdx)}
                                                                                                className="btn btn-sm btn-danger rounded-circle p-0 position-absolute top-0 end-0 m-1 d-flex align-items-center justify-content-center shadow-xs"
                                                                                                style={{ width: '18px', height: '18px', zIndex: 2 }}
                                                                                                title="Remove photo"
                                                                                            >
                                                                                                <FaTimes size={9} />
                                                                                            </button>
                                                                                        </div>
                                                                                    ))}
                                                                                </div>
                                                                            )}

                                                                            {(newReview.photos?.length || 0) < 6 ? (
                                                                                <label 
                                                                                    className="upload-dropzone d-flex flex-column align-items-center justify-content-center p-3 rounded-3 cursor-pointer text-center flex-grow-1"
                                                                                    style={{ background: '#f8fafc', minHeight: '85px' }}
                                                                                >
                                                                                    <div 
                                                                                        className="rounded-circle d-flex align-items-center justify-content-center text-primary mb-1 shadow-2xs"
                                                                                        style={{ width: '32px', height: '32px', background: '#eff6ff' }}
                                                                                    >
                                                                                        <FiUploadCloud size={16} />
                                                                                    </div>
                                                                                    <span className="fw-bold text-dark small" style={{ fontSize: '0.76rem' }}>
                                                                                        + Click to Add Photos
                                                                                    </span>
                                                                                    <span className="text-muted" style={{ fontSize: '0.66rem', marginTop: '2px' }}>
                                                                                        JPG, PNG, WebP • Up to {6 - (newReview.photos?.length || 0)} more
                                                                                    </span>
                                                                                    <input 
                                                                                        type="file" 
                                                                                        accept="image/*" 
                                                                                        multiple 
                                                                                        className="d-none" 
                                                                                        onChange={handlePhotoSelect}
                                                                                    />
                                                                                </label>
                                                                            ) : (
                                                                                <div className="p-2.5 rounded-3 bg-light text-center text-success small fw-semibold" style={{ fontSize: '0.74rem' }}>
                                                                                    ✓ Maximum 6 photos added
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </div>

                                                                    {/* Video Upload Box (col-12 col-md-6) */}
                                                                    <div className="col-12 col-md-6">
                                                                        <div className="p-3 rounded-4 bg-white border h-100 d-flex flex-column justify-content-between" style={{ borderColor: '#e2e8f0' }}>
                                                                            <div className="d-flex align-items-center justify-content-between mb-2">
                                                                                <span className="fw-bold text-dark small d-flex align-items-center gap-1.5" style={{ fontSize: '0.78rem' }}>
                                                                                    <FiVideo className="text-danger" /> Video Highlight
                                                                                </span>
                                                                                <span className="badge rounded-pill bg-light text-muted fw-semibold" style={{ fontSize: '0.68rem' }}>
                                                                                    Max 35MB
                                                                                </span>
                                                                            </div>

                                                                            {newReview.videoPreview ? (
                                                                                <div className="position-relative rounded-3 overflow-hidden border bg-black shadow-xs flex-grow-1 d-flex align-items-center justify-content-center" style={{ minHeight: '85px' }}>
                                                                                    <video 
                                                                                        src={newReview.videoPreview} 
                                                                                        className="w-100 h-100 object-fit-cover"
                                                                                        controls
                                                                                        style={{ maxHeight: '95px' }}
                                                                                    />
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={handleRemoveVideo}
                                                                                        className="btn btn-sm btn-danger rounded-circle p-0 position-absolute top-0 end-0 m-1.5 d-flex align-items-center justify-content-center shadow-xs"
                                                                                        style={{ width: '22px', height: '22px', zIndex: 3 }}
                                                                                        title="Remove video"
                                                                                    >
                                                                                        <FaTimes size={10} />
                                                                                    </button>
                                                                                </div>
                                                                            ) : (
                                                                                <label 
                                                                                    className="upload-dropzone d-flex flex-column align-items-center justify-content-center p-3 rounded-3 cursor-pointer text-center flex-grow-1"
                                                                                    style={{ background: '#f8fafc', minHeight: '85px' }}
                                                                                >
                                                                                    <div 
                                                                                        className="rounded-circle d-flex align-items-center justify-content-center text-danger mb-1 shadow-2xs"
                                                                                        style={{ width: '32px', height: '32px', background: '#fff1f2' }}
                                                                                    >
                                                                                        <FiVideo size={16} />
                                                                                    </div>
                                                                                    <span className="fw-bold text-dark small" style={{ fontSize: '0.76rem' }}>
                                                                                        + Click to Add Video
                                                                                    </span>
                                                                                    <span className="text-muted" style={{ fontSize: '0.66rem', marginTop: '2px' }}>
                                                                                        MP4, WebM • 10-30s event clip
                                                                                    </span>
                                                                                    <input 
                                                                                        type="file" 
                                                                                        accept="video/mp4,video/webm,video/*" 
                                                                                        className="d-none" 
                                                                                        onChange={handleVideoSelect}
                                                                                    />
                                                                                </label>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Submit Button & Bottom Assurance */}
                                                            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2.5 pt-2 border-top border-light">
                                                                <div className="text-muted d-flex align-items-center gap-1.5" style={{ fontSize: '0.74rem' }}>
                                                                    <FiShield size={14} className="text-success" />
                                                                    <span>Verified & 100% genuine feedback guarantee</span>
                                                                </div>
                                                                <button 
                                                                    type="submit" 
                                                                    className="btn btn-sm px-4 py-2.5 rounded-pill fw-bold text-white shadow-xs d-inline-flex align-items-center gap-2 transition-all hover-scale-sm"
                                                                    disabled={reviewLoading}
                                                                    style={{ 
                                                                        background: 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)', 
                                                                        border: 'none', 
                                                                        fontSize: '0.82rem',
                                                                        boxShadow: '0 4px 14px rgba(190, 18, 60, 0.35)'
                                                                    }}
                                                                >
                                                                    <FiSend size={13} />
                                                                    <span>{reviewLoading ? 'Submitting Review...' : 'Post Verified Review'}</span>
                                                                </button>
                                                            </div>
                                                        </form>
                                                    </div>
                                            ) : (
                                                <div className="p-4 rounded-4 border bg-white shadow-xs text-center">
                                                    <div className="rounded-circle p-2.5 bg-danger bg-opacity-10 text-danger d-inline-flex mb-2">
                                                        <FiEdit3 size={20} />
                                                    </div>
                                                    <h6 className="text-dark fw-bold mb-1">Sign in to Submit a Verified Review</h6>
                                                    <p className="text-muted small mb-3">Rate multi-aspect qualities and upload event photos & video clips.</p>
                                                    <button 
                                                        onClick={() => navigate('/user/login', { state: { from: location.pathname } })} 
                                                        className="btn btn-sm btn-danger rounded-pill px-4 py-2 fw-bold text-white"
                                                        style={{ background: 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)', border: 'none' }}
                                                    >
                                                        Sign In Now
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Individual Review Cards with Pagination */}
                                    <div className="d-flex flex-column gap-3">
                                        {filteredReviews.length === 0 ? (
                                            <div className="p-4 rounded-4 border bg-light text-center text-muted small">
                                                No reviews match the selected filter. Try choosing "All Stars".
                                            </div>
                                        ) : (
                                            filteredReviews.slice(0, visibleReviewsCount).map(review => {
                                                const asp = review.aspects || {};
                                                const currentUserId = user ? (user.id || user._id).toString() : null;
                                                const hasUserVotedHelpful = currentUserId && (review.helpfulVotes || []).some(v => (v._id || v).toString() === currentUserId);
                                                
                                                // Combine media items for this review
                                                const reviewMedia = [
                                                    ...(review.videos || []).map(v => ({ 
                                                        type: 'video', 
                                                        url: v.url, 
                                                        duration: v.duration,
                                                        userName: review.userName, 
                                                        rating: review.rating, 
                                                        eventType: review.eventType,
                                                        isVerifiedBooking: review.isVerifiedBooking,
                                                        createdAt: review.createdAt 
                                                    })),
                                                    ...(review.photos || []).map(p => ({ 
                                                        type: 'photo', 
                                                        url: p.url, 
                                                        caption: p.caption,
                                                        userName: review.userName, 
                                                        rating: review.rating, 
                                                        eventType: review.eventType,
                                                        isVerifiedBooking: review.isVerifiedBooking,
                                                        createdAt: review.createdAt 
                                                    }))
                                                ];

                                                return (
                                                    <div 
                                                        key={review._id} 
                                                        className="p-3.5 p-md-4 rounded-4 border bg-white shadow-xs transition-all hover-shadow-sm mb-1"
                                                        style={{ borderColor: '#eef2f6', borderRadius: '1.25rem' }}
                                                    >
                                                        {/* Top Header: User Profile, Verified Badge & Rating Stars */}
                                                        <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                                                            <div className="d-flex align-items-center gap-3">
                                                                <div 
                                                                    className="rounded-circle text-white fw-bold d-flex align-items-center justify-content-center shadow-xs flex-shrink-0" 
                                                                    style={{ 
                                                                        width: '42px', 
                                                                        height: '42px', 
                                                                        fontSize: '0.92rem',
                                                                        background: review.isVerifiedBooking 
                                                                            ? 'linear-gradient(135deg, #059669 0%, #047857 100%)' 
                                                                            : 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                                                                        letterSpacing: '0.02em',
                                                                        boxShadow: review.isVerifiedBooking ? '0 4px 12px rgba(5, 150, 105, 0.25)' : 'none'
                                                                    }}
                                                                >
                                                                    {review.userName.charAt(0).toUpperCase()}
                                                                </div>
                                                                <div>
                                                                    <div className="d-flex align-items-center flex-wrap gap-1.5">
                                                                        <span className="fw-bold text-dark" style={{ fontSize: '0.92rem' }}>
                                                                            {review.userName}
                                                                        </span>
                                                                        {review.isVerifiedBooking ? (
                                                                            <span 
                                                                                className="badge rounded-pill d-inline-flex align-items-center gap-1 fw-bold px-2.5 py-1"
                                                                                style={{ 
                                                                                    background: '#ecfdf5', 
                                                                                    color: '#047857', 
                                                                                    fontSize: '0.65rem',
                                                                                    border: '1px solid #a7f3d0'
                                                                                }}
                                                                            >
                                                                                <FiCheckCircle size={10} className="text-success" /> 
                                                                                <span>Verified Host</span>
                                                                            </span>
                                                                        ) : (
                                                                            <span 
                                                                                className="badge rounded-pill fw-semibold px-2.5 py-1"
                                                                                style={{ background: '#f8fafc', color: '#475569', fontSize: '0.65rem', border: '1px solid #e2e8f0' }}
                                                                            >
                                                                                Guest Review
                                                                            </span>
                                                                        )}
                                                                        {review.eventType && (
                                                                            <span 
                                                                                className="badge rounded-pill fw-semibold px-2.5 py-1"
                                                                                style={{ background: '#fff1f2', color: '#be123c', border: '1px solid #fecdd3', fontSize: '0.64rem' }}
                                                                            >
                                                                                {review.eventType}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <div className="text-muted d-flex align-items-center gap-1.5" style={{ fontSize: '0.7rem', marginTop: '2px' }}>
                                                                        <span>{new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                                                        {review.eventDate && (
                                                                            <>
                                                                                <span>•</span>
                                                                                <span>Event: {new Date(review.eventDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</span>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Rating Score & Gold Stars */}
                                                            <div 
                                                                className="d-flex align-items-center gap-1.5 px-3 py-1.5 rounded-pill shadow-2xs flex-shrink-0"
                                                                style={{ 
                                                                    background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)', 
                                                                    border: '1px solid #fde68a' 
                                                                }}
                                                            >
                                                                <div className="d-flex align-items-center gap-0.5">
                                                                    {[1, 2, 3, 4, 5].map(s => (
                                                                        <FiStar 
                                                                            key={s} 
                                                                            size={11} 
                                                                            fill={s <= Math.round(review.rating || 5) ? '#f59e0b' : 'none'} 
                                                                            color={s <= Math.round(review.rating || 5) ? '#f59e0b' : '#cbd5e1'} 
                                                                        />
                                                                    ))}
                                                                </div>
                                                                <span className="fw-bolder text-dark ms-0.5" style={{ fontSize: '0.82rem' }}>
                                                                    {(review.rating || 5).toFixed(1)}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* The Customer Feedback Text */}
                                                        <div className="mb-3 px-1">
                                                            <div className="d-flex align-items-start gap-2">
                                                                <FaQuoteLeft className="text-danger flex-shrink-0 mt-1" size={13} style={{ opacity: 0.35 }} />
                                                                <p className="text-dark mb-0 fw-medium" style={{ fontSize: '0.92rem', color: '#1e293b', lineHeight: '1.65' }}>
                                                                    {review.comment}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        {/* Review Photos & Videos Grid */}
                                                        {reviewMedia.length > 0 && (
                                                            <div className="d-flex flex-wrap gap-2 mb-3 px-1">
                                                                {reviewMedia.slice(0, 4).map((item, mIdx) => {
                                                                    const isLastThumbnail = mIdx === 3 && reviewMedia.length > 4;
                                                                    const overflowCount = reviewMedia.length - 3;
                                                                    return (
                                                                        <div 
                                                                            key={mIdx}
                                                                            onClick={() => openMediaLightbox(reviewMedia, mIdx)}
                                                                            className="position-relative rounded-3 overflow-hidden border shadow-2xs cursor-pointer hover-scale-sm transition-all"
                                                                            style={{ width: '84px', height: '84px', backgroundColor: '#000' }}
                                                                        >
                                                                            {item.type === 'video' ? (
                                                                                <div className="w-100 h-100 position-relative d-flex align-items-center justify-content-center bg-black">
                                                                                    <video 
                                                                                        src={resolveMediaUrl(item.url)} 
                                                                                        className="w-100 h-100 object-fit-cover opacity-75"
                                                                                        preload="metadata"
                                                                                    />
                                                                                    <div 
                                                                                        className="position-absolute rounded-circle d-flex align-items-center justify-content-center shadow-lg text-white"
                                                                                        style={{ width: '26px', height: '26px', background: 'rgba(220, 38, 38, 0.9)' }}
                                                                                    >
                                                                                        <FaPlay size={9} className="ms-0.5" />
                                                                                    </div>
                                                                                </div>
                                                                            ) : (
                                                                                <img 
                                                                                    src={resolveMediaUrl(item.url)} 
                                                                                    alt={item.caption || 'Event capture'} 
                                                                                    className="w-100 h-100 object-fit-cover"
                                                                                    loading="lazy"
                                                                                />
                                                                            )}

                                                                            {isLastThumbnail && (
                                                                                <div 
                                                                                    className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center fw-bold text-white"
                                                                                    style={{ background: 'rgba(0,0,0,0.65)', fontSize: '0.82rem' }}
                                                                                >
                                                                                    +{overflowCount}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}

                                                        {/* Luxury 5-Aspect Appraisal Scorecard */}
                                                        <div 
                                                            className="p-2.5 p-sm-3 rounded-4 mb-3 border"
                                                            style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)', borderColor: '#e2e8f0' }}
                                                        >
                                                            <div className="row g-2 text-center align-items-center">
                                                                {[
                                                                    { label: 'Ambience', val: asp.ambience || review.rating || 5, icon: <FaBuilding size={11} className="text-primary" />, bg: '#eff6ff' },
                                                                    { label: 'Food Quality', val: asp.foodQuality || review.rating || 5, icon: <FaUtensils size={11} className="text-warning" />, bg: '#fffbeb' },
                                                                    { label: 'Cleanliness', val: asp.cleanliness || review.rating || 5, icon: <FiCheckCircle size={11} className="text-success" />, bg: '#ecfdf5' },
                                                                    { label: 'Hospitality', val: asp.staffBehavior || review.rating || 5, icon: <FiSmile size={11} style={{ color: '#7c3aed' }} />, bg: '#f5f3ff' },
                                                                    { label: 'Value', val: asp.valueForMoney || review.rating || 5, icon: <FaRupeeSign size={10} className="text-danger" />, bg: '#fff1f2' }
                                                                ].map((item, idx) => (
                                                                    <div key={idx} className="col">
                                                                        <div className="p-2 rounded-3 bg-white border shadow-2xs d-flex flex-column align-items-center justify-content-center h-100" style={{ minHeight: '52px', borderColor: '#eef2f6' }}>
                                                                            <div className="d-flex align-items-center gap-1 mb-1">
                                                                                <span className="p-1 rounded-circle d-inline-flex" style={{ background: item.bg }}>
                                                                                    {item.icon}
                                                                                </span>
                                                                                <span className="fw-bolder text-dark small" style={{ fontSize: '0.8rem' }}>{item.val}.0</span>
                                                                                <FiStar size={9} fill="#f59e0b" color="#f59e0b" />
                                                                            </div>
                                                                            <span className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.62rem', letterSpacing: '0.04em' }}>{item.label}</span>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        {/* Bottom Action Row: Helpful Upvote & Trust Badge */}
                                                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 pt-1 px-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleHelpfulVote(review._id)}
                                                                className={`btn btn-sm rounded-pill px-3 py-1.5 d-inline-flex align-items-center gap-1.5 transition-all ${
                                                                    hasUserVotedHelpful 
                                                                        ? 'btn-danger text-white shadow-2xs' 
                                                                        : 'btn-light text-muted border shadow-2xs hover-bg-light'
                                                                }`}
                                                                style={{ fontSize: '0.74rem' }}
                                                                title={hasUserVotedHelpful ? 'Click to remove helpful vote' : 'Mark this review as helpful'}
                                                            >
                                                                <FiThumbsUp size={12} fill={hasUserVotedHelpful ? 'currentColor' : 'none'} />
                                                                <span>Helpful</span>
                                                                {(review.helpfulCount || 0) > 0 && (
                                                                    <span className="badge rounded-pill bg-white text-danger fw-bold ms-1" style={{ fontSize: '0.65rem' }}>
                                                                        {review.helpfulCount}
                                                                    </span>
                                                                )}
                                                            </button>

                                                            <div className="d-flex align-items-center gap-2">
                                                                {review.photos && review.photos.length > 0 && (
                                                                    <span className="badge rounded-pill bg-light text-muted border px-2 py-1 small d-inline-flex align-items-center gap-1" style={{ fontSize: '0.68rem' }}>
                                                                        <FiCamera size={11} className="text-primary" /> {review.photos.length} {review.photos.length === 1 ? 'photo' : 'photos'}
                                                                        {review.videos && review.videos.length > 0 && ` + ${review.videos.length} video`}
                                                                    </span>
                                                                )}
                                                                <span className="text-muted small d-inline-flex align-items-center gap-1" style={{ fontSize: '0.72rem' }}>
                                                                    <FiShield size={12} className="text-success" />
                                                                    <span>Verified Guest</span>
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}

                                        {/* Load More Reviews Button */}
                                        {filteredReviews.length > visibleReviewsCount && (
                                            <div className="text-center pt-2">
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-dark rounded-pill px-4 py-2 fw-bold shadow-2xs"
                                                    style={{ fontSize: '0.78rem' }}
                                                    onClick={() => setVisibleReviewsCount(prev => prev + 5)}
                                                >
                                                    Load More Reviews (Showing {Math.min(visibleReviewsCount, filteredReviews.length)} of {filteredReviews.length})
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Sidebar Area - Stacked on Mobile */}
                    <div className="col-lg-4" style={{ minWidth: 0, maxWidth: '100%' }}>
                        <div className="sticky-top" style={{ top: '140px' }}>
                            <div className="card border-0 rounded-4 overflow-hidden mb-4 d-none d-lg-block shadow-sm" style={{ border: '1.5px solid #e2e8f0', boxShadow: '0 10px 30px -5px rgba(0,0,0,0.06)' }}>
                                <div className="p-4 text-white" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #4c0519 100%)' }}>
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <div className="small text-uppercase tracking-widest fw-bold d-flex align-items-center gap-1" style={{ fontSize: '0.62rem', color: '#fbcfe8' }}>
                                            <FaCrown size={10} className="text-warning" /> Luxury Reservation
                                        </div>
                                        <div className="badge rounded-pill px-2 py-1 fw-bold text-white shadow-2xs" style={{ background: 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)', fontSize: '0.6rem' }}>
                                            DIRECT OFFER
                                        </div>
                                    </div>
                                    <h4 className="fw-bolder mb-0 text-white" style={{ letterSpacing: '-0.02em' }}>Reservation Options</h4>
                                </div>
                                <div className="p-4">
                                    <div className="mb-4">
                                        <div className="d-flex align-items-center justify-content-between mb-2.5">
                                            <span className="text-muted small fw-bold text-uppercase" style={{ fontSize: '0.68rem', letterSpacing: '0.05em' }}>
                                                Available Time Slots
                                            </span>
                                            <span className="text-muted small" style={{ fontSize: '0.68rem' }}>
                                                Standard Rates
                                            </span>
                                        </div>

                                        {/* Morning Slot */}
                                        <div className="p-3 rounded-4 mb-2 d-flex justify-content-between align-items-center transition-all bg-white border" style={{ borderColor: '#e2e8f0' }}>
                                            <div className="d-flex align-items-center gap-2.5">
                                                <div className="p-2 rounded-3 text-primary" style={{ background: '#eff6ff' }}><FiClock size={16} /></div>
                                                <div>
                                                    <div className="fw-bold small text-dark" style={{ fontSize: '0.84rem' }}>Morning Slot</div>
                                                    <div className="text-muted" style={{ fontSize: '0.68rem' }}>{format12Hour(venue.morningTimeFrom)} - {format12Hour(venue.morningTimeTo)}</div>
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <div className="fw-bold text-dark" style={{ fontSize: '0.92rem' }}><FaRupeeSign size={11} /> {(venue.morningPrice || venue.fullDayPrice / 2).toLocaleString('en-IN')}</div>
                                            </div>
                                        </div>

                                        {/* Evening Slot */}
                                        <div className="p-3 rounded-4 mb-2 d-flex justify-content-between align-items-center transition-all bg-white border" style={{ borderColor: '#e2e8f0' }}>
                                            <div className="d-flex align-items-center gap-2.5">
                                                <div className="p-2 rounded-3 text-warning" style={{ background: '#fffbeb' }}><FiClock size={16} /></div>
                                                <div>
                                                    <div className="fw-bold small text-dark" style={{ fontSize: '0.84rem' }}>Evening Slot</div>
                                                    <div className="text-muted" style={{ fontSize: '0.68rem' }}>{format12Hour(venue.eveningTimeFrom)} - {format12Hour(venue.eveningTimeTo)}</div>
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <div className="fw-bold text-dark" style={{ fontSize: '0.92rem' }}><FaRupeeSign size={11} /> {(venue.eveningPrice || venue.fullDayPrice / 2).toLocaleString('en-IN')}</div>
                                            </div>
                                        </div>

                                        {/* Full Day Booking - Cohesive Luxury Highlight Card */}
                                        <div className="p-3 rounded-4 d-flex justify-content-between align-items-center transition-all position-relative" style={{ background: 'linear-gradient(135deg, #fff1f2 0%, #ffffff 100%)', border: '1.5px solid #fda4af', boxShadow: '0 4px 14px rgba(244, 63, 94, 0.08)' }}>
                                            <div className="d-flex align-items-center gap-2.5">
                                                <div className="p-2 rounded-3 text-danger" style={{ background: '#ffe4e6' }}><FiCalendar size={16} /></div>
                                                <div>
                                                    <div className="d-flex align-items-center gap-1.5">
                                                        <span className="fw-bold small text-dark" style={{ fontSize: '0.84rem' }}>Full Day Booking</span>
                                                        <span className="badge rounded-pill fw-bold" style={{ background: '#fef3c7', color: '#92400e', fontSize: '0.58rem', border: '1px solid #fde68a' }}>MOST POPULAR</span>
                                                    </div>
                                                    <div className="text-muted" style={{ fontSize: '0.68rem' }}>Complete Exclusive Hall Access</div>
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <div className="fw-bold text-danger" style={{ fontSize: '0.95rem' }}><FaRupeeSign size={11} /> {venue.fullDayPrice?.toLocaleString('en-IN')}</div>
                                            </div>
                                        </div>
                                    </div>
                                    {/* Premium Best Price Guarantee Trust Card */}
                                    {venue.bestPriceGuarantee !== false && (
                                        <div 
                                            className="rounded-4 p-3 mb-3 border shadow-xs" 
                                            style={{ 
                                                background: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 50%, #ecfdf5 100%)', 
                                                borderColor: '#a7f3d0' 
                                            }}
                                        >
                                            <div className="d-flex align-items-center justify-content-between mb-2">
                                                <div className="d-flex align-items-center gap-2">
                                                    <div 
                                                        className="rounded-circle d-flex align-items-center justify-content-center text-white shadow-xs flex-shrink-0"
                                                        style={{ 
                                                            width: '32px', 
                                                            height: '32px', 
                                                            background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)' 
                                                        }}
                                                    >
                                                        <FiShield size={16} />
                                                    </div>
                                                    <div>
                                                        <div className="fw-bold text-dark lh-1" style={{ fontSize: '0.86rem', letterSpacing: '-0.01em' }}>
                                                            Best Price Guarantee
                                                        </div>
                                                        <div className="text-muted" style={{ fontSize: '0.68rem', marginTop: '2px' }}>
                                                            Direct Venue Pricing
                                                        </div>
                                                    </div>
                                                </div>
                                                <span 
                                                    className="badge rounded-pill px-2.5 py-1 fw-bold"
                                                    style={{ 
                                                        background: 'rgba(16, 185, 129, 0.12)', 
                                                        color: '#047857', 
                                                        fontSize: '0.62rem',
                                                        letterSpacing: '0.04em',
                                                        border: '1px solid rgba(16, 185, 129, 0.25)'
                                                    }}
                                                >
                                                    100% DIRECT
                                                </span>
                                            </div>

                                            <div className="text-muted lh-sm mb-2" style={{ fontSize: '0.74rem' }}>
                                                Direct venue-contracted rates. No third-party agent markups or hidden platform convenience fees.
                                            </div>

                                            <div className="d-flex align-items-center gap-3 pt-2 border-top" style={{ borderColor: 'rgba(16, 185, 129, 0.2)' }}>
                                                <div className="d-flex align-items-center gap-1 text-success" style={{ fontSize: '0.68rem', fontWeight: 600 }}>
                                                    <FiCheckCircle size={12} /> Direct Venue Rates
                                                </div>
                                                <div className="d-flex align-items-center gap-1 text-success" style={{ fontSize: '0.68rem', fontWeight: 600 }}>
                                                    <FiCheckCircle size={12} /> Zero Hidden Fees
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Clean Price Variation Note */}
                                    <div 
                                        className="rounded-3 px-3 py-2 mb-4 d-flex align-items-center gap-2"
                                        style={{ background: '#f8fafc', border: '1px solid #f1f5f9' }}
                                    >
                                        <FiInfo size={13} className="text-muted flex-shrink-0" />
                                        <div className="text-muted" style={{ fontSize: '0.72rem', lineHeight: '1.3' }}>
                                            Price may vary based on guest count and special requirements. Taxes applicable as per norms.
                                        </div>
                                    </div>

                                    <div className="d-flex flex-column gap-3">
                                        <div className="d-flex gap-2">
                                            <button
                                                className="btn flex-fill rounded-pill py-3 fw-bold d-flex align-items-center justify-content-center gap-2 shadow-lg transform-active text-white"
                                                style={{ background: 'linear-gradient(135deg, #dc3545 0%, #a21a24 100%)', border: 'none', fontSize: '0.85rem' }}
                                                onClick={() => {
                                                    setActiveTab('availability');
                                                    window.scrollTo({ 
                                                        top: document.querySelector('.tab-content')?.offsetTop - 120 || 500, 
                                                        behavior: 'smooth' 
                                                    });
                                                }}
                                            >
                                                <FiCalendar size={16} /> Book Now
                                            </button>

                                            <button
                                                className="btn btn-dark flex-fill rounded-pill py-3 fw-bold d-flex align-items-center justify-content-center gap-2 shadow-lg transform-active"
                                                style={{ background: 'linear-gradient(135deg, #111, #333)', border: 'none', fontSize: '0.85rem' }}
                                                onClick={() => {
                                                    if(!user) {
                                                        setShowLoginPrompt(true);
                                                        return;
                                                    }
                                                    navigate(`/user/profile?tab=messages&contactVendor=${venue.vendorId?._id}&autoMessage=${encodeURIComponent(`Hi, I am interested in booking "${venue.mahalName}". Could you please share more details regarding availability, pricing, and services?`)}`);
                                                }}
                                            >
                                                <FiMessageCircle size={16} /> Contact
                                            </button>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setShowTourModal(true)}
                                            style={{
                                                width: '100%',
                                                padding: '13px 18px',
                                                borderRadius: '9999px',
                                                border: '1.5px solid #fecdd3',
                                                background: 'linear-gradient(135deg, #fff1f2 0%, #ffffff 100%)',
                                                color: '#be123c',
                                                fontSize: '0.86rem',
                                                fontWeight: 700,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px',
                                                cursor: 'pointer',
                                                boxShadow: '0 4px 12px rgba(190, 18, 60, 0.08)',
                                                transition: 'all 0.2s ease'
                                            }}
                                        >
                                            <FiVideo size={16} />
                                            <span>Book a Venue Tour</span>
                                            <span
                                                style={{
                                                    fontSize: '0.62rem',
                                                    padding: '2px 8px',
                                                    borderRadius: '9999px',
                                                    background: '#be123c',
                                                    color: '#ffffff',
                                                    fontWeight: 700,
                                                    letterSpacing: '0.03em'
                                                }}
                                            >
                                                FREE
                                            </span>
                                        </button>
                                        <button
                                            className="btn btn-outline-dark w-100 rounded-pill py-3 fw-bold d-flex align-items-center justify-content-center gap-2"
                                            style={{ fontSize: '0.85rem' }}
                                            onClick={() => setShowProposalModal(true)}
                                        >
                                            <FiMail size={16} /> Generate PDF Proposal
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 rounded-4 border bg-white shadow-sm">
                                <h6 className="fw-bold mb-1">Quick Support</h6>
                                {(venue.vendorId?.fullName || venue.vendorId?.businessName || venue.ownerName) && (
                                    <div className="text-muted small mb-3">
                                        {venue.vendorId?.businessName || venue.vendorId?.fullName || venue.ownerName}
                                    </div>
                                )}
                                <div className="d-flex flex-column gap-3">
                                    {(() => {
                                        const vendorPhone = venue.vendorId?.phone || venue.mobile;
                                        const vendorEmail = venue.vendorId?.email || venue.email;
                                        return (
                                            <>
                                                <div className="d-flex align-items-center gap-3">
                                                    <div className="p-2 bg-light rounded-3 text-danger"><FiPhone size={16} /></div>
                                                    <div>
                                                        <div className="text-muted" style={{ fontSize: '0.65rem' }}>Call Vendor</div>
                                                        {vendorPhone ? (
                                                            <a href={`tel:${vendorPhone}`} className="fw-bold small text-dark text-decoration-none">
                                                                {vendorPhone}
                                                            </a>
                                                        ) : (
                                                            <div className="fw-bold small text-muted">Not provided</div>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="d-flex align-items-center gap-3">
                                                    <div className="p-2 bg-light rounded-3 text-danger"><FiMail size={16} /></div>
                                                    <div style={{ minWidth: 0 }}>
                                                        <div className="text-muted" style={{ fontSize: '0.65rem' }}>Email Vendor</div>
                                                        {vendorEmail ? (
                                                            <a href={`mailto:${vendorEmail}`} className="fw-bold small text-dark text-decoration-none text-break">
                                                                {vendorEmail}
                                                            </a>
                                                        ) : (
                                                            <div className="fw-bold small text-muted">Not provided</div>
                                                        )}
                                                    </div>
                                                </div>
                                            </>
                                        );
                                    })()}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <Footer />

            {/* Premium Booking Modal */}
            {showBookingModal && (
                <div className="modal-overlay d-flex align-items-end align-items-md-center justify-content-center p-0 p-md-3" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(15px)', zIndex: 9999 }}>
                    <div className="booking-modal-card bg-white w-100 rounded-t-4 rounded-md-4 animate-slide-up shadow-2xl" style={{ maxWidth: '1000px', maxHeight: '95vh', overflowY: 'auto', overflowX: 'hidden' }}>
                        <div className="p-4 text-white d-flex justify-content-between align-items-center sticky-top" style={{ background: 'linear-gradient(135deg, #111, #440a0e)', zIndex: 10 }}>
                            <div>
                                <h5 className="fw-bold mb-0">Secure Your Slot</h5>
                                <div className="small text-white-50">{selectedDate?.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
                            </div>
                            <button onClick={() => setShowBookingModal(false)} className="btn btn-link text-white p-0 text-decoration-none h4 mb-0">&times;</button>
                        </div>
                        <div className="p-4">
                            <OnlineBookingForm
                                venue={venue}
                                selectedDate={selectedDate}
                                bookings={bookings}
                                selectedPackage={selectedPackage}
                                onClose={() => {
                                    setShowBookingModal(false);
                                    setSelectedPackage(null);
                                }}
                                onSuccess={() => {
                                    setShowBookingModal(false);
                                    setSelectedPackage(null);
                                    fetchBookings();
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Login Prompt Modal */}
            {showLoginPrompt && (
                <div className="modal-overlay d-flex align-items-center justify-content-center p-3" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(15px)', zIndex: 9999 }}>
                    <div className="bg-white p-4 p-md-5 rounded-4 text-center animate-fade-in shadow-2xl" style={{ maxWidth: '420px', width: '100%' }}>
                        <div className="p-4 bg-danger-soft rounded-circle d-inline-block mb-4 text-danger">
                            <FiUsers size={40} />
                        </div>
                        <h4 className="fw-bold mb-3">Members Only</h4>
                        <p className="text-muted mb-4 small">Please login or create an account to secure this venue for your special event.</p>
                        <div className="d-flex flex-column gap-2">
                            <button onClick={() => navigate('/user/login', { state: { from: location.pathname } })} className="btn btn-danger rounded-pill py-3 fw-bold shadow-sm">Sign In to Book</button>
                            <button onClick={() => navigate('/user/register')} className="btn btn-light rounded-pill py-3 fw-bold border">Create Free Account</button>
                            <button onClick={() => setShowLoginPrompt(false)} className="btn btn-link text-muted text-decoration-none mt-2 small">Close</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Image Fullscreen Modal */}
            {selectedImage && (
                <div
                    className="modal-overlay d-flex align-items-center justify-content-center p-3 animate-fade-in"
                    style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.9)', backdropFilter: 'blur(5px)', zIndex: 10000 }}
                    onClick={() => setSelectedImage(null)}
                >
                    <div className="position-relative d-flex justify-content-center align-items-center" style={{ width: '100%', height: '100%' }}>
                        <button
                            className="btn btn-dark rounded-circle position-absolute d-flex align-items-center justify-content-center shadow-lg"
                            style={{ top: '20px', right: '20px', zIndex: 10001, width: '40px', height: '40px', border: '1px solid rgba(255,255,255,0.2)' }}
                            onClick={() => setSelectedImage(null)}
                        >
                            <span className="fw-bold" style={{ fontSize: '1.2rem', lineHeight: 1 }}>&times;</span>
                        </button>
                        <img
                            src={selectedImage}
                            alt="Fullscreen showcase"
                            style={{ maxWidth: '100%', maxHeight: '90vh', objectFit: 'contain', borderRadius: '8px' }}
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>
                </div>
            )}

            {/* Customer Photo & Video Fullscreen Lightbox Modal */}
            {mediaLightbox.isOpen && mediaLightbox.items.length > 0 && (() => {
                const currentItem = mediaLightbox.items[mediaLightbox.currentIndex] || mediaLightbox.items[0];
                const isVideo = currentItem.type === 'video' || (currentItem.url && currentItem.url.match(/\.(mp4|webm|mov|ogg)$/i));

                return (
                    <div
                        className="modal-overlay d-flex align-items-center justify-content-center p-2 p-md-4 animate-fade-in"
                        style={{ 
                            position: 'fixed', 
                            top: 0, 
                            left: 0, 
                            width: '100%', 
                            height: '100%', 
                            background: 'rgba(5, 7, 15, 0.96)', 
                            backdropFilter: 'blur(12px)', 
                            zIndex: 10005 
                        }}
                        onClick={closeMediaLightbox}
                    >
                        {/* Top Header Bar */}
                        <div 
                            className="position-absolute top-0 start-0 w-100 d-flex align-items-center justify-content-between p-3 px-md-4"
                            style={{ zIndex: 10006, background: 'linear-gradient(to bottom, rgba(0,0,0,0.85), transparent)' }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="d-flex align-items-center gap-2.5 text-white">
                                <div 
                                    className="rounded-circle text-white fw-bold d-flex align-items-center justify-content-center shadow-xs"
                                    style={{ width: '36px', height: '36px', fontSize: '0.85rem', background: 'linear-gradient(135deg, #059669 0%, #047857 100%)' }}
                                >
                                    {(currentItem.userName || 'G').charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="fw-bold small">{currentItem.userName || 'Customer Capture'}</span>
                                        {currentItem.isVerifiedBooking && (
                                            <span 
                                                className="badge rounded-pill fw-semibold"
                                                style={{ background: '#ecfdf5', color: '#047857', fontSize: '0.62rem', border: '1px solid #6ee7b7' }}
                                            >
                                                ✓ Verified Host
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-white-50" style={{ fontSize: '0.68rem' }}>
                                        {currentItem.eventType ? `${currentItem.eventType} • ` : ''}
                                        {currentItem.createdAt ? new Date(currentItem.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : ''}
                                    </div>
                                </div>
                            </div>

                            <div className="d-flex align-items-center gap-3">
                                <span className="badge rounded-pill px-2.5 py-1 bg-white bg-opacity-10 text-white font-monospace" style={{ fontSize: '0.72rem' }}>
                                    {mediaLightbox.currentIndex + 1} / {mediaLightbox.items.length}
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-dark rounded-circle d-flex align-items-center justify-content-center shadow-lg"
                                    style={{ width: '38px', height: '38px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)' }}
                                    onClick={closeMediaLightbox}
                                >
                                    <FaTimes size={16} className="text-white" />
                                </button>
                            </div>
                        </div>

                        {/* Navigation Buttons */}
                        {mediaLightbox.items.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    className="btn btn-dark rounded-circle position-absolute d-flex align-items-center justify-content-center shadow-lg transition-all hover-scale"
                                    style={{ 
                                        left: '20px', 
                                        top: '50%', 
                                        transform: 'translateY(-50%)', 
                                        zIndex: 10006, 
                                        width: '46px', 
                                        height: '46px', 
                                        background: 'rgba(255,255,255,0.15)', 
                                        backdropFilter: 'blur(8px)',
                                        border: '1px solid rgba(255,255,255,0.25)' 
                                    }}
                                    onClick={(e) => { e.stopPropagation(); prevMediaItem(); }}
                                >
                                    <FaChevronLeft size={16} className="text-white" />
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-dark rounded-circle position-absolute d-flex align-items-center justify-content-center shadow-lg transition-all hover-scale"
                                    style={{ 
                                        right: '20px', 
                                        top: '50%', 
                                        transform: 'translateY(-50%)', 
                                        zIndex: 10006, 
                                        width: '46px', 
                                        height: '46px', 
                                        background: 'rgba(255,255,255,0.15)', 
                                        backdropFilter: 'blur(8px)',
                                        border: '1px solid rgba(255,255,255,0.25)' 
                                    }}
                                    onClick={(e) => { e.stopPropagation(); nextMediaItem(); }}
                                >
                                    <FaChevronRight size={16} className="text-white" />
                                </button>
                            </>
                        )}

                        {/* Centered Media Content */}
                        <div 
                            className="position-relative d-flex flex-column align-items-center justify-content-center"
                            style={{ maxWidth: '92vw', maxHeight: '82vh' }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            {isVideo ? (
                                <video
                                    key={currentItem.url}
                                    src={resolveMediaUrl(currentItem.url)}
                                    controls
                                    autoPlay
                                    playsInline
                                    className="rounded-4 shadow-2xl"
                                    style={{ maxWidth: '100%', maxHeight: '76vh', objectFit: 'contain', backgroundColor: '#000' }}
                                />
                            ) : (
                                <img
                                    src={resolveMediaUrl(currentItem.url)}
                                    alt={currentItem.caption || 'Event showcase'}
                                    className="rounded-4 shadow-2xl"
                                    style={{ maxWidth: '100%', maxHeight: '76vh', objectFit: 'contain' }}
                                />
                            )}

                            {currentItem.caption && (
                                <div className="mt-2 text-center text-white-50 small px-3 py-1 rounded-pill bg-black bg-opacity-50">
                                    {currentItem.caption}
                                </div>
                            )}
                        </div>
                    </div>
                );
            })()}

            {/* Book a Venue Tour Modal */}
            <BookTourModal
                isOpen={showTourModal}
                onClose={() => setShowTourModal(false)}
                venue={venue}
                user={user}
                onRequireLogin={() => setShowLoginPrompt(true)}
                onSuccess={() => showToast('Venue tour request submitted! Check Profile > Venue Tours for updates.', 'success')}
            />

            {/* Proposal Modal */}
            {showProposalModal && (
                <div className="modal-overlay d-flex align-items-center justify-content-center p-3" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', zIndex: 9999 }}>
                    <div className="bg-white rounded-4 shadow-lg p-4 animate-slide-up" style={{ width: '100%', maxWidth: '500px' }}>
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h5 className="fw-bold mb-0 text-danger">Generate Instant Proposal</h5>
                            <button className="btn btn-link text-dark p-0" onClick={() => setShowProposalModal(false)}><FaTimes size={20}/></button>
                        </div>

                        {(venue.corporateDayPackages || []).length > 0 && (
                            <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                                {[
                                    { id: 'standard', label: 'Standard Hall Rent' },
                                    { id: 'corporate', label: 'Corporate Per-Delegate' }
                                ].map(mode => {
                                    const active = proposalForm.pricingMode === mode.id;
                                    return (
                                        <button
                                            key={mode.id}
                                            type="button"
                                            onClick={() => setProposalForm(prev => {
                                                if (mode.id === 'corporate' && (prev.corporateGuests === '' || prev.corporateGuests === undefined)) {
                                                    const activePkg = (venue.corporateDayPackages || [])[Number(prev.corporatePackageIdx) || 0];
                                                    return {
                                                        ...prev,
                                                        pricingMode: mode.id,
                                                        corporateGuests: activePkg?.minDelegates || 20
                                                    };
                                                }
                                                return {
                                                    ...prev,
                                                    pricingMode: mode.id
                                                };
                                            })}
                                            style={{
                                                flex: 1,
                                                padding: '9px 12px',
                                                borderRadius: '10px',
                                                border: active ? '1.5px solid #be123c' : '1.5px solid #e2e8f0',
                                                background: active ? '#fff1f2' : '#ffffff',
                                                color: active ? '#be123c' : '#475569',
                                                fontWeight: 700,
                                                fontSize: '0.78rem',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            {mode.label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {proposalForm.pricingMode === 'corporate' && (venue.corporateDayPackages || []).length > 0 ? (
                            <>
                                <div style={{ marginBottom: '12px' }}>
                                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px' }}>
                                        Select Corporate Day Package *
                                    </label>
                                    <select
                                        value={proposalForm.corporatePackageIdx}
                                        onChange={(e) => {
                                            const idx = Number(e.target.value);
                                            const pkg = venue.corporateDayPackages[idx];
                                            const nextMin = Number(pkg?.minDelegates) || 15;
                                            const nextMax = Math.max(nextMin, Number(pkg?.maxDelegates) || 200);
                                            setProposalForm(prev => {
                                                const preferred = delegateCounts[idx] !== undefined
                                                    ? Number(delegateCounts[idx])
                                                    : Number(prev.corporateGuests || nextMin);
                                                const clamped = Math.min(nextMax, Math.max(nextMin, Number.isNaN(preferred) ? nextMin : preferred));
                                                return {
                                                    ...prev,
                                                    corporatePackageIdx: idx,
                                                    corporateGuests: clamped
                                                };
                                            });
                                        }}
                                        style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #e2e8f0' }}
                                    >
                                        {(venue.corporateDayPackages || []).map((cp, idx) => (
                                            <option key={idx} value={idx}>
                                                {cp.packageName} ({cp.durationType}) — ₹{Number(cp.pricePerDelegate).toLocaleString('en-IN')}/delegate
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {(() => {
                                    const cp = (venue.corporateDayPackages || [])[Number(proposalForm.corporatePackageIdx) || 0];
                                    const minD = Number(cp?.minDelegates) || 15;
                                    const maxD = Math.max(minD, Number(cp?.maxDelegates) || 200);
                                    const rawGuests = proposalForm.corporateGuests;
                                    const numericGuests = rawGuests === '' || rawGuests === undefined ? minD : Number(rawGuests);
                                    const dCount = Math.min(maxD, Math.max(minD, Number.isNaN(numericGuests) ? minD : numericGuests));
                                    const sub = dCount * (Number(cp?.pricePerDelegate) || 0);
                                    return (
                                        <>
                                            <div style={{ marginBottom: '14px' }}>
                                                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px' }}>
                                                    Number of Delegates ({minD}–{maxD}) *
                                                </label>
                                                <input
                                                    type="number"
                                                    min={minD}
                                                    max={maxD}
                                                    value={rawGuests !== undefined ? rawGuests : minD}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        if (val === '') {
                                                            setProposalForm({ ...proposalForm, corporateGuests: '' });
                                                            return;
                                                        }
                                                        const parsed = parseInt(val, 10);
                                                        if (Number.isNaN(parsed)) return;
                                                        setProposalForm({ ...proposalForm, corporateGuests: parsed > maxD ? maxD : Math.max(0, parsed) });
                                                    }}
                                                    onBlur={() => setProposalForm(prev => ({ ...prev, corporateGuests: dCount }))}
                                                    placeholder={`e.g. ${minD}`}
                                                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #e2e8f0', boxSizing: 'border-box' }}
                                                />
                                            </div>
                                            <div style={{ padding: '12px', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0', marginBottom: '16px', fontSize: '0.82rem' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                                    <span style={{ color: '#64748b' }}>Subtotal ({dCount} × ₹{cp?.pricePerDelegate || 0}):</span>
                                                    <strong>₹{sub.toLocaleString('en-IN')}</strong>
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <span style={{ color: '#64748b' }}>Est. Total (incl. 18% GST):</span>
                                                    <strong style={{ color: '#be123c' }}>₹{Math.round(sub * 1.18).toLocaleString('en-IN')}</strong>
                                                </div>
                                            </div>
                                        </>
                                    );
                                })()}
                            </>
                        ) : (
                            <>
                                <div className="mb-3">
                                    <label className="form-label small fw-bold">Number of Guests *</label>
                                    <input type="number" className="form-control" value={proposalForm.guests} onChange={(e) => setProposalForm({...proposalForm, guests: e.target.value})} placeholder="e.g. 500" />
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-bold">Event Shift</label>
                                    <select className="form-select" value={proposalForm.shift} onChange={(e) => setProposalForm({...proposalForm, shift: e.target.value})}>
                                        <option value="Morning">Morning ({format12Hour(venue.morningTimeFrom)} - {format12Hour(venue.morningTimeTo)})</option>
                                        <option value="Evening">Evening ({format12Hour(venue.eveningTimeFrom)} - {format12Hour(venue.eveningTimeTo)})</option>
                                        <option value="Full Day">Full Day</option>
                                    </select>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-bold">AC Preference</label>
                                    <select className="form-select" value={proposalForm.ac} onChange={(e) => setProposalForm({...proposalForm, ac: e.target.value})}>
                                        <option value="Non-AC">Non-AC</option>
                                        {venue.facilities?.ac && <option value="AC">AC (Extra charges may apply)</option>}
                                    </select>
                                </div>

                                {venue.catering?.available && (
                                    <div className="mb-4">
                                        <label className="form-label small fw-bold">Food Preference</label>
                                        <select className="form-select" value={proposalForm.food} onChange={(e) => setProposalForm({...proposalForm, food: e.target.value})}>
                                            <option value="None">No Catering required</option>
                                            <option value={venue.catering.type}>{venue.catering.type} Catering</option>
                                        </select>
                                    </div>
                                )}
                            </>
                        )}

                        <button className="btn btn-danger w-100 py-3 rounded-pill fw-bold shadow-sm" onClick={handleGenerateProposal}>
                            Download PDF Proposal
                        </button>
                    </div>
                </div>
            )}

            <style>{`
                html, body {
                    overflow-x: hidden !important;
                    max-width: 100vw !important;
                    width: 100% !important;
                    -webkit-overflow-scrolling: touch;
                }
                .venue-details-page {
                    overflow-x: clip;
                    width: 100%;
                    max-width: 100vw;
                }
                /* Scoped half-step spacing utilities so Bootstrap 5 matches intended spacing */
                .venue-details-page .gap-0\\.5 { gap: 0.2rem !important; }
                .venue-details-page .gap-1\\.5 { gap: 0.45rem !important; }
                .venue-details-page .gap-2\\.5 { gap: 0.7rem !important; }
                .venue-details-page .g-2\\.5 { --bs-gutter-x: 0.75rem; --bs-gutter-y: 0.75rem; }
                .venue-details-page .p-1\\.5 { padding: 0.4rem !important; }
                .venue-details-page .p-2\\.5 { padding: 0.75rem !important; }
                .venue-details-page .p-3\\.5 { padding: 1.25rem !important; }
                .venue-details-page .px-2\\.5 { padding-left: 0.7rem !important; padding-right: 0.7rem !important; }
                .venue-details-page .px-3\\.5 { padding-left: 1rem !important; padding-right: 1rem !important; }
                .venue-details-page .py-0\\.5 { padding-top: 0.25rem !important; padding-bottom: 0.25rem !important; }
                .venue-details-page .py-1\\.5 { padding-top: 0.45rem !important; padding-bottom: 0.45rem !important; }
                .venue-details-page .py-2\\.5 { padding-top: 0.65rem !important; padding-bottom: 0.65rem !important; }
                .venue-details-page .m-1\\.5 { margin: 0.4rem !important; }
                .venue-details-page .mt-1\\.5 { margin-top: 0.4rem !important; }
                .venue-details-page .mb-0\\.5 { margin-bottom: 0.2rem !important; }
                .venue-details-page .mb-1\\.5 { margin-bottom: 0.45rem !important; }
                .venue-details-page .mb-2\\.5 { margin-bottom: 0.75rem !important; }
                .venue-details-page .mb-3\\.5 { margin-bottom: 1.25rem !important; }
                .venue-details-page .ms-0\\.5 { margin-left: 0.25rem !important; }
                .venue-details-page .shadow-2xs { box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05) !important; }
                .venue-details-page .shadow-xs { box-shadow: 0 2px 6px rgba(15, 23, 42, 0.06) !important; }
                @media (min-width: 768px) {
                    .review-summary-left { padding-right: 1.25rem; }
                    .review-summary-right { padding-left: 1.5rem; border-left: 1px solid #edf2f7; }
                }
                @media (max-width: 767px) {
                    .review-summary-left { padding-bottom: 1rem; border-bottom: 1px solid #edf2f7; }
                    .review-summary-right { padding-top: 0.75rem; }
                }
                .venue-tab-link:hover {
                    color: #0f172a !important;
                }
                .venue-tab-link:hover .tab-title {
                    color: #0f172a !important;
                }
                .venue-tab-link:hover .d-inline-flex {
                    color: #be123c !important;
                }
                .venue-hero-section {
                    height: 60vh;
                    min-height: 400px;
                }
                .venue-title { font-size: 2rem; line-height: 1.2; }
                @media (min-width: 768px) {
                    .venue-hero-section { height: 60vh; }
                    .venue-title { font-size: 3.5rem; }
                    .rounded-t-4 { border-top-left-radius: 24px !important; border-top-right-radius: 24px !important; }
                }
                @media (max-width: 767px) {
                    .venue-hero-section { height: 65vh; min-height: 450px; }
                    .venue-title { font-size: 2.2rem; }
                    .rounded-t-4 { border-top-left-radius: 32px !important; border-top-right-radius: 32px !important; }
                    .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0, 0, 0.2, 1); }
                    .booking-modal-card { border-radius: 32px 32px 0 0 !important; }
                }
                @keyframes slideUp {
                    from { transform: translateY(100%); }
                    to { transform: translateY(0); }
                }
                .bg-danger-soft { background: rgba(220, 53, 69, 0.08); }
                .alert-danger-soft { background: rgba(220, 53, 69, 0.05); color: #dc3545; }
                .shadow-2xl { box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5); }
                .hide-scrollbar::-webkit-scrollbar { display: none; }
                .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                .animate-fade-in { animation: fadeIn 0.6s ease-out forwards; }
                .animate-fade-in-up { animation: fadeInUp 0.8s cubic-bezier(0.19, 1, 0.22, 1) forwards; opacity: 0; }
                .delay-100 { animation-delay: 0.1s; }
                .delay-200 { animation-delay: 0.2s; }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                .shadow-premium { box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1); }
                .hover-scale:hover { transform: scale(1.05); }
                .cursor-pointer { cursor: pointer; }
                .transform-active:active { transform: scale(0.98); }
                .border-transparent { border: 2px solid transparent; }
                .hover-scale-sm:hover { transform: scale(1.02); }
                .hover-opacity-100 { opacity: 1 !important; }
                .opacity-0 { opacity: 0; }
                .transition-all { transition: all 0.3s ease; }
                .group:hover .hover-opacity-100 { opacity: 1 !important; }
                .star-rating-btn {
                    transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1);
                }
                .star-rating-btn:hover {
                    transform: scale(1.28);
                    filter: drop-shadow(0 2px 8px rgba(245, 158, 11, 0.45));
                }
                .aspect-rating-card {
                    transition: all 0.22s ease;
                }
                .aspect-rating-card:hover {
                    border-color: #cbd5e1 !important;
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04) !important;
                }
                .upload-dropzone {
                    transition: all 0.22s ease;
                    border: 1.5px dashed #cbd5e1;
                }
                .upload-dropzone:hover {
                    border-color: #be123c !important;
                    background-color: #fff8f8 !important;
                    transform: translateY(-1px);
                }
                @media (max-width: 575px) {
                    .aspect-rating-card {
                        padding: 12px !important;
                    }
                    .star-rating-btn svg {
                        width: 19px !important;
                        height: 19px !important;
                    }
                }
            `}</style>
            <Toast toast={toast} />
        </div>
    );
};

export default VenueDetailsPage;
