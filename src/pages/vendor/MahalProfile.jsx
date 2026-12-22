import React, { useState, useRef, useEffect } from 'react';
import MahalView from './MahalView';
import axios from 'axios';
import { API_URL } from '../../utils/function';
import { SUBSCRIPTION_PLANS } from '../../utils/constants';
import { FaBuilding, FaMapMarkerAlt, FaUsers, FaSave, FaImage, FaTrash, FaPlusCircle, FaEdit, FaArrowLeft, FaRupeeSign, FaFilePdf, FaCamera, FaClock, FaCheckCircle, FaExclamationCircle, FaEye, FaEllipsisV, FaTags, FaSnowflake, FaMusic, FaParking, FaChevronCircleUp, FaTint, FaBroom, FaLayerGroup, FaVideo, FaBed, FaUtensils, FaStore, FaPaintBrush, FaCrown, FaCompass, FaRulerCombined, FaCube } from 'react-icons/fa';
import { FiCheck, FiUploadCloud, FiExternalLink, FiGlobe } from 'react-icons/fi';
import '../../styles/superadmin/Dashboard.css';


const MahalProfile = () => {
    const premiumPlan = SUBSCRIPTION_PLANS.find(p => p.name === 'Premium');
    const premiumPrice = premiumPlan ? premiumPlan.price : 24999;

    // View State: 'list' | 'form'
    const [view, setView] = useState('list');
    const [halls, setHalls] = useState([]);
    const [currentHall, setCurrentHall] = useState(null);
    const [loading, setLoading] = useState(false);
    const [imageLoading, setImageLoading] = useState(false);
    const [isViewMode, setIsViewMode] = useState(false);

    // Toast State
    const [toast, setToast] = useState({ show: false, message: '', type: '' });

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: '' }), 3000);
    };

    // Delete Modal State
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [mahalToDelete, setMahalToDelete] = useState(null);

    // Premium Upgrade Modal State
    const [showPremiumModal, setShowPremiumModal] = useState(false);
    
    // Payment Modal State
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [isProcessingPayment, setIsProcessingPayment] = useState(false);

    // References for file inputs
    const coverImageRef = useRef(null);
    const galleryImagesRef = useRef(null);
    const decorationImagesRef = useRef(null);
    const menuImagesRef = useRef(null);
    const panoramaImageRef = useRef(null);
    const floorPlanImageRef = useRef(null);

    // Vendor Data for Auto-fill
    const [vendorData, setVendorData] = useState(null);

    useEffect(() => {
        fetchMahals();
        fetchVendorDetails();
    }, []);

    const fetchMahals = async () => {
        try {
            const storedUser = localStorage.getItem('vendor_user');
            if (storedUser) {
                const user = JSON.parse(storedUser);
                const userId = user.id || user._id;
                const response = await axios.get(`${API_URL}/mahals?vendorId=${userId}`);
                setHalls(response.data.mahals);
            }
        } catch (error) {
            console.error("Error fetching mahals", error);
        }
    };

    const fetchVendorDetails = async () => {
        try {
            const storedUser = localStorage.getItem('vendor_user');
            if (storedUser) {
                const user = JSON.parse(storedUser);
                const userId = user.id || user._id;
                const response = await axios.get(`${API_URL}/vendors/${userId}`);
                setVendorData(response.data);
            }
        } catch (error) {
            console.error("Error fetching vendor details", error);
        }
    };

    // Initial State Structure
    const initialHallState = {
        id: null,
        // 1. Basic Details
        mahalName: '',
        mahalType: '',
        ownerName: '',
        mobile: '',
        altMobile: '',
        email: '',
        whatsapp: '',
        description: '',

        // 2. Address & Location
        doorNo: '',
        street: '',
        city: '',
        district: '',
        state: '',
        pincode: '',
        mapUrl: '',
        landmark: '',

        // 3. Hall Capacity
        seatingCapacity: '',
        diningCapacity: '',
        parkingCapacity: '',
        totalRooms: '',
        brideRoom: false,
        groomRoom: false,

        // 3B. Corporate Seating Arrangement Breakdown
        seatingArrangements: {
            theater: '',
            uShape: '',
            boardroom: '',
            classroom: '',
            banquet: ''
        },

        // 4. Pricing / Rent
        // rentType removed as per request
        morningPrice: '',
        eveningPrice: '',
        fullDayPrice: '',
        extraHourPrice: '',
        advanceAmount: '',
        refundPolicy: '',
        discountMin: 0,
        discountMax: '',
        applyGst: false,
        bestPriceGuarantee: true,

        // 5. Availability / Booking
        availableDays: 'All Days', // Default
        morningTimeFrom: '06:00',  // Default AM
        morningTimeTo: '13:00',
        eveningTimeFrom: '16:00',  // Default PM
        eveningTimeTo: '22:00',

        // 6. Facilities / Amenities
        ac: false,
        acPrice: '',
        generator: false,
        generatorPrice: '',
        powerSupply: '',
        parking: false,
        parkingPrice: '',
        lift: false,
        liftPrice: '',
        drinkingWater: false,
        drinkingWaterPrice: '',
        cleaning: false,
        cleaningPrice: '',
        soundSystem: false,
        soundSystemPrice: '',
        stage: false,
        stagePrice: '',
        cctv: false,
        cctvPrice: '',
        rooms: false,
        roomsPrice: '',

        // 6. Corporate Amenities
        wifi: false,
        projector: false,
        videoConferencing: false,
        whiteboard: false,

        // 7. Images / Media (Mixing Valid URLs and File objects for upload)
        coverImage: null,
        galleryImages: [],
        videoUrl: '',
        brochureUrl: null,

        // 7b. 360° Virtual Walkthrough & Architectural Floor Plan
        virtualTour: {
            enabled: false,
            tourType: 'embed',
            embedUrl: '',
            panoramaImage: null
        },
        floorPlan: {
            available: false,
            image: null,
            totalSqFt: '',
            stageDimensions: '',
            diningSqFt: '',
            ceilingHeight: ''
        },

        // 8. Decoration Module (Array of items)
        decoration: {
            available: false,
            items: [] // {type: '', startPrice: '', maxPrice: '', description: '', images: [] }
        },

        // 9. Stalls Module
        stalls: {
            available: false,
            count: '',
            type: '',
            price: '',
            electricity: false,
            water: false,
            notes: ''
        },

        // 10. Utensils Module
        utensils: {
            available: false,
            included: '',
            price: '',
            plates: '',
            glasses: '',
            spoons: '',
            bowls: '',
            cleaning: false,
            notes: ''
        },

        // 11. Food / Catering
        catering: {
            available: false,
            type: '',
            startPrice: '',
            maxPrice: '',
            servingItems: '',
            menuImages: [],
            notes: ''
        },

        // 12. All-Inclusive Event Packages
        eventPackages: [],

        // 12B. Corporate Per-Delegate Day Packages
        corporateDayPackages: [],

        // 13. Terms
        terms: '',

    };

    const handleAddClick = () => {
        if (!vendorData?.upiId || vendorData.upiId.trim() === '') {
            showToast('Please add your UPI ID in your profile before creating a Mahal.', 'error');
            return;
        }

        const planName = vendorData?.plan || 'Standard';
        const userPlan = SUBSCRIPTION_PLANS.find(p => p.name === planName) || SUBSCRIPTION_PLANS[0];
        const mahalLimit = userPlan.limits?.mahals || 2;

        if (mahalLimit !== -1 && halls.length >= mahalLimit) {
            setShowPremiumModal(true);
            return;
        }

        // Auto-fill vendor data
        const autoFilledState = {
            ...initialHallState,
            ownerName: vendorData?.fullName || '',
            mobile: vendorData?.phone || '',
            email: vendorData?.email || '',
        };
        setCurrentHall(autoFilledState);
        setIsViewMode(false);
        setView('form');
    };

    const prepareHallForEditOrView = (hall) => {
        // Ensure complex fields are initialized if missing
        const completeHall = {
            ...initialHallState,
            ...hall,
            // Ensure nested objects exist to prevent crashes
            decoration: hall.decoration || initialHallState.decoration,
            stalls: hall.stalls || initialHallState.stalls,
            // Utensils: Flatten 'items' if it comes from backend nested structure
            utensils: {
                ...initialHallState.utensils,
                ...(hall.utensils || {}),
                ...(hall.utensils?.items || {}) // Flatten items (plates, glasses, etc)
            },
            catering: hall.catering || initialHallState.catering,
            facilities: hall.facilities || {},
            applyGst: hall.applyGst || false,
            bestPriceGuarantee: hall.bestPriceGuarantee !== undefined ? hall.bestPriceGuarantee : true
        };

        // Flatten facilities for frontend toggles if they come as object
        if (hall.facilities) {
            completeHall.ac = hall.facilities.ac;
            completeHall.acPrice = hall.facilities.acPrice || '';
            completeHall.generator = hall.facilities.generator;
            completeHall.generatorPrice = hall.facilities.generatorPrice || '';
            completeHall.parking = hall.facilities.parking;
            completeHall.parkingPrice = hall.facilities.parkingPrice || '';
            completeHall.lift = hall.facilities.lift;
            completeHall.liftPrice = hall.facilities.liftPrice || '';
            completeHall.drinkingWater = hall.facilities.drinkingWater;
            completeHall.drinkingWaterPrice = hall.facilities.drinkingWaterPrice || '';
            completeHall.cleaning = hall.facilities.cleaning;
            completeHall.cleaningPrice = hall.facilities.cleaningPrice || '';
            completeHall.soundSystem = hall.facilities.soundSystem;
            completeHall.soundSystemPrice = hall.facilities.soundSystemPrice || '';
            completeHall.stage = hall.facilities.stage;
            completeHall.stagePrice = hall.facilities.stagePrice || '';
            completeHall.cctv = hall.facilities.cctv;
            completeHall.cctvPrice = hall.facilities.cctvPrice || '';
            completeHall.rooms = hall.facilities.rooms;
            completeHall.roomsPrice = hall.facilities.roomsPrice || '';
        }

        if (hall.corporateAmenities) {
            completeHall.wifi = hall.corporateAmenities.wifi;
            completeHall.projector = hall.corporateAmenities.projector;
            completeHall.videoConferencing = hall.corporateAmenities.videoConferencing;
            completeHall.whiteboard = hall.corporateAmenities.whiteboard;
        }

        completeHall.eventPackages = (hall.eventPackages || []).map(pkg => ({
            ...pkg,
            inclusionsText: Array.isArray(pkg.inclusions) ? pkg.inclusions.join('\n') : (pkg.inclusionsText || '')
        }));

        completeHall.corporateDayPackages = (hall.corporateDayPackages || []).map(pkg => ({
            ...pkg,
            inclusionsText: Array.isArray(pkg.inclusions) ? pkg.inclusions.join('\n') : (pkg.inclusionsText || '')
        }));

        completeHall.seatingArrangements = {
            theater: hall.seatingArrangements?.theater || '',
            uShape: hall.seatingArrangements?.uShape || '',
            boardroom: hall.seatingArrangements?.boardroom || '',
            classroom: hall.seatingArrangements?.classroom || '',
            banquet: hall.seatingArrangements?.banquet || ''
        };

        completeHall.virtualTour = {
            enabled: hall.virtualTour?.enabled || false,
            tourType: hall.virtualTour?.tourType || 'embed',
            embedUrl: hall.virtualTour?.embedUrl || '',
            panoramaImage: hall.virtualTour?.panoramaImage || null
        };

        completeHall.floorPlan = {
            available: hall.floorPlan?.available || false,
            image: hall.floorPlan?.image || null,
            totalSqFt: hall.floorPlan?.totalSqFt || '',
            stageDimensions: hall.floorPlan?.stageDimensions || '',
            diningSqFt: hall.floorPlan?.diningSqFt || '',
            ceilingHeight: hall.floorPlan?.ceilingHeight || ''
        };

        // Ensure string fields are never null to prevent React uncontrolled input warnings
        Object.keys(completeHall).forEach(key => {
            if (completeHall[key] === null && key !== 'coverImage' && key !== 'brochureUrl') {
                completeHall[key] = '';
            }
        });

        return completeHall;
    };

    const handleEditClick = (hall) => {
        const completeHall = prepareHallForEditOrView(hall);
        setCurrentHall(completeHall);
        setIsViewMode(false);
        setView('form');
    };

    const handleViewClick = (hall) => {
        const completeHall = prepareHallForEditOrView(hall);
        setCurrentHall(completeHall);
        setIsViewMode(true);
        setView('form');
    };

    const handleDeleteClick = (hall) => {
        setMahalToDelete({ id: hall._id, name: hall.mahalName });
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        if (!mahalToDelete) return;
        try {
            await axios.delete(`${API_URL}/mahals/${mahalToDelete.id}`);
            setHalls(prev => prev.filter(h => h._id !== mahalToDelete.id));
            showToast('Mahal deleted successfully', 'success');
            setShowDeleteModal(false);
            setMahalToDelete(null);
        } catch (error) {
            console.error("Error deleting mahal", error);
            showToast(error.response?.data?.msg || 'Error deleting mahal', 'error');
            setShowDeleteModal(false);
        }
    };

    const handleCancel = () => {
        setView('list');
        setCurrentHall(null);
    };

    const handleFormChange = (e, section = null) => {
        const { name, value, type, checked } = e.target;
        const val = type === 'checkbox' ? checked : value;

        if (name === 'ownerName') {
            const textValue = value.replace(/[^a-zA-Z\s]/g, '');
            if (section) {
                setCurrentHall(prev => ({ ...prev, [section]: { ...prev[section], [name]: textValue } }));
            } else {
                setCurrentHall(prev => ({ ...prev, [name]: textValue }));
            }
            return;
        }

        if (name === 'pincode') {
            const numericValue = value.replace(/\D/g, '').slice(0, 8);
            if (section) {
                setCurrentHall(prev => ({ ...prev, [section]: { ...prev[section], [name]: numericValue } }));
            } else {
                setCurrentHall(prev => ({ ...prev, [name]: numericValue }));
            }
            return;
        }

        // Mobile Validation: Allow only digits and max 10 chars
        if (['mobile', 'altMobile', 'whatsapp'].includes(name)) {
            const numericValue = value.replace(/\D/g, '').slice(0, 10);
            
            // For updates, we pass the cleaned numericValue
            if (section) {
                setCurrentHall(prev => ({
                    ...prev,
                    [section]: { ...prev[section], [name]: numericValue }
                }));
            } else {
                setCurrentHall(prev => ({ ...prev, [name]: numericValue }));
            }
            return;
        }

        // City, State, District Validation: Prevent numbers
        if (['city', 'state', 'district'].includes(name)) {
            const textValue = value.replace(/[0-9]/g, ''); // Remove numbers
            if (section) {
                setCurrentHall(prev => ({
                    ...prev,
                    [section]: { ...prev[section], [name]: textValue }
                }));
            } else {
                setCurrentHall(prev => ({ ...prev, [name]: textValue }));
            }
            return;
        }

        if (section) {
            setCurrentHall(prev => ({
                ...prev,
                [section]: {
                    ...prev[section],
                    [name]: val
                }
            }));
        } else {
            setCurrentHall(prev => ({ ...prev, [name]: val }));
        }
    };

    // Dynamic Decoration Handlers
    const addDecorationItem = () => {
        setCurrentHall(prev => ({
            ...prev,
            decoration: {
                ...prev.decoration,
                items: [...prev.decoration.items, { type: '', startPrice: '', maxPrice: '', description: '', images: [] }]
            }
        }));
    };

    const removeDecorationItem = (index) => {
        const newItems = currentHall.decoration.items.filter((_, i) => i !== index);
        setCurrentHall(prev => ({
            ...prev,
            decoration: {
                ...prev.decoration,
                items: newItems
            }
        }));
    };

    const handleDecorationChange = (index, e) => {
        const { name, value } = e.target;
        const newItems = [...currentHall.decoration.items];
        newItems[index] = { ...newItems[index], [name]: value };
        setCurrentHall(prev => ({
            ...prev,
            decoration: {
                ...prev.decoration,
                items: newItems
            }
        }));
    };

    const addEventPackage = () => {
        setCurrentHall(prev => ({
            ...prev,
            eventPackages: [
                ...(prev.eventPackages || []),
                {
                    packageName: '',
                    tier: 'Gold',
                    eventType: 'Wedding & Reception',
                    price: '',
                    originalPrice: '',
                    guestCount: 300,
                    badge: 'Most Popular',
                    description: '',
                    inclusionsText: 'Full-Day AC Grand Hall Access\nDeluxe Multi-Course Buffet Catering\nFloral Stage & Mandap Decoration\nProfessional DJ Sound & Wireless Mics\n2 AC Bride & Groom Suites\nPost-Event Cleaning & Dedicated Supervisor'
                }
            ]
        }));
    };

    const removeEventPackage = (index) => {
        setCurrentHall(prev => ({
            ...prev,
            eventPackages: (prev.eventPackages || []).filter((_, i) => i !== index)
        }));
    };

    const handleEventPackageChange = (index, field, value) => {
        const updated = [...(currentHall.eventPackages || [])];
        updated[index] = { ...updated[index], [field]: value };
        setCurrentHall(prev => ({
            ...prev,
            eventPackages: updated
        }));
    };

    const addCorporateDayPackage = () => {
        const existing = currentHall.corporateDayPackages || [];
        const hasFullDay = existing.some(p => (p.durationType || 'Full-Day') === 'Full-Day');
        const hasHalfDay = existing.some(p => p.durationType === 'Half-Day');

        if (hasFullDay && hasHalfDay) {
            showToast('Only one Half-Day (4 Hours) and one Full-Day (8 Hours) package can be added.', 'error');
            return;
        }

        const nextDurationType = !hasFullDay ? 'Full-Day' : 'Half-Day';
        const isHalfDay = nextDurationType === 'Half-Day';

        setCurrentHall(prev => ({
            ...prev,
            corporateDayPackages: [
                ...(prev.corporateDayPackages || []),
                {
                    packageName: isHalfDay ? 'Executive Half-Day Workshop' : 'Executive Full-Day Offsite',
                    durationType: nextDurationType,
                    durationHours: isHalfDay ? 4 : 8,
                    pricePerDelegate: isHalfDay ? 899 : 1499,
                    minDelegates: 20,
                    maxDelegates: 150,
                    weekdaysOnly: false,
                    description: 'Complete corporate conference & offsite package per attendee.',
                    inclusionsText: isHalfDay
                        ? 'High-Speed Business Wi-Fi\nProjector / LED Wall & Wireless Mics\nWelcome Tea / Coffee & Cookies\nMid-Session Refreshments\nNotepads, Pens & Bottled Water'
                        : 'High-Speed Business Wi-Fi\nProjector / LED Wall & Wireless Mics\nWelcome Tea / Coffee & Cookies\nExecutive Buffet Lunch\nEvening Hi-Tea & Snacks\nNotepads, Pens & Bottled Water'
                }
            ]
        }));
    };

    const removeCorporateDayPackage = (index) => {
        setCurrentHall(prev => ({
            ...prev,
            corporateDayPackages: (prev.corporateDayPackages || []).filter((_, i) => i !== index)
        }));
    };

    const handleCorporateDayPackageChange = (index, field, value) => {
        const updated = [...(currentHall.corporateDayPackages || [])];
        if (field === 'durationType') {
            const duplicateExists = updated.some(
                (pkg, i) => i !== index && (pkg.durationType || 'Full-Day') === value
            );
            if (duplicateExists) {
                showToast(`A ${value} corporate package already exists. You can only have one Half-Day and one Full-Day package.`, 'error');
                return;
            }
        }

        updated[index] = { ...updated[index], [field]: value };
        if (field === 'durationType') {
            updated[index].durationHours = value === 'Half-Day' ? 4 : 8;
        }
        setCurrentHall(prev => ({
            ...prev,
            corporateDayPackages: updated
        }));
    };


    // File Handlers
    // Note: We store the ACTUAL File object for upload, and a URL for preview.
    // To distinguish, we might check if 'file' property exists or if it's string.

    const handleFileChange = async (e, field, section = null) => {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            if (field === 'galleryImages') {
                const planName = vendorData?.plan || 'Standard';
                const userPlan = SUBSCRIPTION_PLANS.find(p => p.name === planName) || SUBSCRIPTION_PLANS[0];
                const galleryLimit = userPlan.limits?.galleryPhotos || 5;

                const currentCount = currentHall.galleryImages ? currentHall.galleryImages.length : 0;
                if (galleryLimit !== -1 && (currentCount + files.length) > galleryLimit) {
                    showToast(`Your current plan limits you to ${galleryLimit} gallery photos.`, 'error');
                    e.target.value = null;
                    return;
                }
            }

            setImageLoading(true);
            
            const processedFiles = [];
            
            await Promise.all(files.map(file => {
                return new Promise((resolve) => {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                        const fileObj = Object.assign(file, { preview: reader.result });
                        processedFiles.push(fileObj);
                        resolve();
                    };
                    reader.readAsDataURL(file);
                });
            }));

            if (section) {
                if (Array.isArray(currentHall[section][field])) {
                    setCurrentHall(prev => ({
                        ...prev,
                        [section]: {
                            ...prev[section],
                            [field]: [...prev[section][field], ...processedFiles]
                        }
                    }));
                } else {
                    setCurrentHall(prev => ({
                        ...prev,
                        [section]: {
                            ...prev[section],
                            [field]: processedFiles[0]
                        }
                    }));
                }
            } else {
                if (Array.isArray(currentHall[field])) {
                    setCurrentHall(prev => ({ ...prev, [field]: [...prev[field], ...processedFiles] }));
                } else {
                    setCurrentHall(prev => ({ ...prev, [field]: processedFiles[0] }));
                }
            }
            
            // Reset input value so same files can be selected again if needed
            e.target.value = null;
            setImageLoading(false);
        }
    };

    const removeImage = (index, field, section = null) => {
        if (section) {
            const newImages = currentHall[section][field].filter((_, i) => i !== index);
            setCurrentHall(prev => ({
                ...prev,
                [section]: {
                    ...prev[section],
                    [field]: newImages
                }
            }));
        } else {
            const newImages = currentHall[field].filter((_, i) => i !== index);
            setCurrentHall(prev => ({ ...prev, [field]: newImages }));
        }
    };

    // Decoration Image logic (Simplified: Add to specific item)
    // NOTE: For true nesting in FormData, logic is complex. 
    // Simplified: We won't support per-item image upload in this iteration OR we just assume broad upload.
    // User asked "if user have all types means then how thw price make it as separately add for Type" -> solved by array.
    // Images per type: Let's skip per-type image upload for now to keep FormData simple or add them as specific fields if needed.
    // Actually, backend has `decoration.items[].images`. Frontend needs to support it. 
    // Implementing nested file upload is tricky with FormData. 
    // WORKAROUND: We will omit image uploading for INDIVIDUAL decoration items for now to prevent bugs, or handle it simply. 
    // Let's leave the 'images' field in data structure but maybe hide upload button there or implement robustly later.

    const handleSave = async (e) => {
        e.preventDefault();
        setLoading(true);

        const storedUser = localStorage.getItem('vendor_user');
        if (!storedUser) {
            showToast('Please login first', 'error');
            return;
        }
        const user = JSON.parse(storedUser);
        const userId = user.id || user._id;
        // ...

        // Required Fields Manual Validation
        const requiredFields = [
            { key: 'mahalName', label: 'Mahal Name' },
            { key: 'mahalType', label: 'Mahal Type' },
            { key: 'mobile', label: 'Mobile Number' },
            { key: 'description', label: 'Description' },
            { key: 'doorNo', label: 'Door No' },
            { key: 'street', label: 'Street' },
            { key: 'city', label: 'City' },
            { key: 'district', label: 'District' },
            { key: 'state', label: 'State' },
            { key: 'pincode', label: 'Pincode' },
            { key: 'mapUrl', label: 'Google Map Link' },
            { key: 'seatingCapacity', label: 'Seating Capacity' },
            { key: 'diningCapacity', label: 'Dining Capacity' },
            { key: 'fullDayPrice', label: 'Full Day Price' },
            { key: 'advanceAmount', label: 'Advance Amount' },
            { key: 'terms', label: 'Terms & Conditions' }
        ];

        for (const field of requiredFields) {
            if (!currentHall[field.key]) {
                showToast(`Please fill the required field: ${field.label}`, 'error');
                setLoading(false);
                return; // Stop execution
            }
        }

        // Image Validation
        if (!currentHall.coverImage) {
            showToast('Please upload a Main Cover Image.', 'error');
            setLoading(false);
            return;
        }

        if (!currentHall.galleryImages || currentHall.galleryImages.length < 3) {
            showToast('Please upload at least 3 Gallery Images.', 'error');
            setLoading(false);
            return;
        }

        // Validation for Mobile length before saving (Double check)
        if (currentHall.mobile && currentHall.mobile.length !== 10) {
            showToast('Mobile number must be exactly 10 digits', 'error');
            setLoading(false);
            return;
        }

        const corpPackages = currentHall.corporateDayPackages || [];
        const corpDurations = corpPackages.map(pkg => pkg.durationType || 'Full-Day');
        if (new Set(corpDurations).size !== corpDurations.length) {
            showToast('Only one Half-Day (4 Hours) and one Full-Day (8 Hours) corporate package is allowed.', 'error');
            setLoading(false);
            return;
        }

        const formData = new FormData();
        formData.append('vendorId', userId);

        // Append all text fields
        Object.keys(currentHall).forEach(key => {
            if ([
                'galleryImages', 'coverImage', 'brochureUrl', 'decoration', 'stalls', 
                'utensils', 'catering', 'facilities', 'corporateAmenities', 'eventPackages', 'corporateDayPackages', 'seatingArrangements',
                'virtualTour', 'floorPlan', 'terms', 'vendorId', '_id', '__v', 'createdAt', 'updatedAt'
            ].includes(key)) return;
            if (currentHall[key] !== null && currentHall[key] !== undefined) {
                formData.append(key, currentHall[key]);
            }
        });

        // Facilities Boolean Map
        const facilities = {
            ac: currentHall.ac,
            acPrice: currentHall.acPrice || 0,
            generator: currentHall.generator,
            generatorPrice: currentHall.generatorPrice || 0,
            parking: currentHall.parking,
            parkingPrice: currentHall.parkingPrice || 0,
            lift: currentHall.lift,
            liftPrice: currentHall.liftPrice || 0,
            drinkingWater: currentHall.drinkingWater,
            drinkingWaterPrice: currentHall.drinkingWaterPrice || 0,
            cleaning: currentHall.cleaning,
            cleaningPrice: currentHall.cleaningPrice || 0,
            soundSystem: currentHall.soundSystem,
            soundSystemPrice: currentHall.soundSystemPrice || 0,
            stage: currentHall.stage,
            stagePrice: currentHall.stagePrice || 0,
            cctv: currentHall.cctv,
            rooms: currentHall.rooms,
            roomsPrice: currentHall.roomsPrice || 0,
            cctvPrice: currentHall.cctvPrice || 0
        };
        formData.append('facilities', JSON.stringify(facilities));

        const corporateAmenities = {
            wifi: currentHall.wifi,
            projector: currentHall.projector,
            videoConferencing: currentHall.videoConferencing,
            whiteboard: currentHall.whiteboard
        };
        formData.append('corporateAmenities', JSON.stringify(corporateAmenities));

        // Nested JSON modules
        // Clean up File objects from JSON before stringifying (they don't serialize well)

        const cleanDecoration = {
            ...currentHall.decoration,
            items: currentHall.decoration.items.map(i => ({ ...i, images: [] })) // Remove images from JSON, we handle via files? No, mixed mode usually fails.
        };
        // Strategy: Send JSON for structure. Send Files handling separately.
        // Format Utensils (Nest items back to schema structure)
        const formattedUtensils = {
            available: currentHall.utensils.available,
            included: currentHall.utensils.included,
            price: currentHall.utensils.price,
            cleaning: currentHall.utensils.cleaning,
            notes: currentHall.utensils.notes,
            items: {
                plates: currentHall.utensils.plates,
                glasses: currentHall.utensils.glasses,
                spoons: currentHall.utensils.spoons,
                bowls: currentHall.utensils.bowls
            }
        };

        formData.append('stalls', JSON.stringify(currentHall.stalls));
        formData.append('utensils', JSON.stringify(formattedUtensils));
        formData.append('catering', JSON.stringify({ ...currentHall.catering, menuImages: [] })); // Clean images references
        formData.append('decoration', JSON.stringify(cleanDecoration));

        const formattedEventPackages = (currentHall.eventPackages || []).map(pkg => ({
            ...pkg,
            price: Number(pkg.price) || 0,
            originalPrice: Number(pkg.originalPrice) || (Number(pkg.price) ? Math.round(Number(pkg.price) * 1.25) : 0),
            guestCount: Number(pkg.guestCount) || 300,
            inclusions: typeof pkg.inclusionsText === 'string'
                ? pkg.inclusionsText.split('\n').map(s => s.trim()).filter(Boolean)
                : (pkg.inclusions || [])
        }));
        formData.append('eventPackages', JSON.stringify(formattedEventPackages));

        const formattedCorporateDayPackages = (currentHall.corporateDayPackages || []).map(pkg => ({
            ...pkg,
            durationHours: Number(pkg.durationHours) || (pkg.durationType === 'Half-Day' ? 4 : 8),
            pricePerDelegate: Number(pkg.pricePerDelegate) || 0,
            minDelegates: Number(pkg.minDelegates) || 15,
            maxDelegates: Number(pkg.maxDelegates) || 200,
            weekdaysOnly: Boolean(pkg.weekdaysOnly),
            inclusions: typeof pkg.inclusionsText === 'string'
                ? pkg.inclusionsText.split('\n').map(s => s.trim()).filter(Boolean)
                : (pkg.inclusions || [])
        }));
        formData.append('corporateDayPackages', JSON.stringify(formattedCorporateDayPackages));

        const cleanSeatingArrangements = {
            theater: Number(currentHall.seatingArrangements?.theater) || 0,
            uShape: Number(currentHall.seatingArrangements?.uShape) || 0,
            boardroom: Number(currentHall.seatingArrangements?.boardroom) || 0,
            classroom: Number(currentHall.seatingArrangements?.classroom) || 0,
            banquet: Number(currentHall.seatingArrangements?.banquet) || 0
        };
        formData.append('seatingArrangements', JSON.stringify(cleanSeatingArrangements));

        // Virtual Tour & Floor Plan
        const vtType = currentHall.virtualTour?.tourType || 'embed';
        const cleanVirtualTour = {
            enabled: Boolean(currentHall.virtualTour?.enabled),
            tourType: vtType,
            embedUrl: currentHall.virtualTour?.embedUrl || '',
            panoramaImage: vtType === 'embed'
                ? ''
                : (typeof currentHall.virtualTour?.panoramaImage === 'string' ? currentHall.virtualTour.panoramaImage : '')
        };
        formData.append('virtualTour', JSON.stringify(cleanVirtualTour));

        const cleanFloorPlan = {
            available: Boolean(currentHall.floorPlan?.available),
            image: typeof currentHall.floorPlan?.image === 'string' ? currentHall.floorPlan.image : '',
            totalSqFt: Number(currentHall.floorPlan?.totalSqFt) || 0,
            stageDimensions: currentHall.floorPlan?.stageDimensions || '',
            diningSqFt: Number(currentHall.floorPlan?.diningSqFt) || 0,
            ceilingHeight: currentHall.floorPlan?.ceilingHeight || ''
        };
        formData.append('floorPlan', JSON.stringify(cleanFloorPlan));

        formData.append('terms', currentHall.terms);

        // Append Files
        if (currentHall.coverImage && currentHall.coverImage.preview) {
            formData.append('coverImage', currentHall.coverImage);
        }

        if (currentHall.virtualTour?.panoramaImage && currentHall.virtualTour.panoramaImage.preview) {
            formData.append('panoramaImage', currentHall.virtualTour.panoramaImage);
        }

        if (currentHall.floorPlan?.image && currentHall.floorPlan.image.preview) {
            formData.append('floorPlanImage', currentHall.floorPlan.image);
        }

        if (currentHall.brochureUrl && currentHall.brochureUrl.preview) {
            formData.append('brochure', currentHall.brochureUrl);
        }

        currentHall.galleryImages.forEach(file => {
            if (file.preview) formData.append('galleryImages', file);
            else {
                // It's an existing URL string. Determine how to handle "kept" images. 
                // Backend needs to know which existing images to keep. 
                // We can append 'existingGalleryImages' array.
                formData.append('existingGalleryImages', file);
            }
        });

        currentHall.catering.menuImages.forEach(file => {
            if (file.preview) formData.append('menuImages', file);
            else {
                formData.append('existingMenuImages', file);
            }
        });

        // TODO: Decoration Images per item handling is omitted for simplicity in FormData.

        try {
            if (currentHall._id) {
                // Update
                await axios.put(`${API_URL}/mahals/${currentHall._id}`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            } else {
                // Create
                await axios.post(`${API_URL}/mahals`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            }
            showToast('Mahal Saved Successfully!', 'success');
            fetchMahals();
            setView('list');
        } catch (error) {
            console.error("Save Error", error);
            showToast('Failed to save: ' + (error.response?.data?.msg || error.message), 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleUpgradePlan = async () => {
        setIsProcessingPayment(true);
        try {
            const storedUser = localStorage.getItem('vendor_user');
            if (!storedUser) {
                showToast('Please login first', 'error');
                setIsProcessingPayment(false);
                return;
            }
            const user = JSON.parse(storedUser);
            const userId = user.id || user._id;

            // 1. Fetch Razorpay Key
            const keyRes = await axios.get(`${API_URL}/payment/key`);
            const razorpayKey = keyRes.data.key;

            // 2. Create Order from backend
            const orderRes = await axios.post(`${API_URL}/payment/create-order`, {
                amount: premiumPrice, // Amount in INR
                currency: 'INR',
                receipt: `premium_upgrade_${userId}`
            });

            const order = orderRes.data;

            // 3. Open Razorpay Checkout
            const options = {
                key: razorpayKey, 
                amount: order.amount,
                currency: order.currency,
                name: "Mehfil One",
                description: "Premium Plan Upgrade",
                order_id: order.id,
                handler: async function (response) {
                    try {
                        // 3. Verify Payment
                        await axios.post(`${API_URL}/payment/verify`, {
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature
                        });

                        // 4. Upgrade Vendor Plan and Save Payment Record
                        await axios.put(`${API_URL}/vendors/${userId}/upgrade`, {
                            paymentId: response.razorpay_payment_id,
                            orderId: response.razorpay_order_id,
                            amount: premiumPrice
                        });
                        showToast('Successfully upgraded to Premium Plan!', 'success');
                        fetchVendorDetails(); // Refresh vendor data
                        setShowPaymentModal(false);
                    } catch (err) {
                        console.error('Verification Error', err);
                        showToast('Payment verification failed. If money was deducted, contact support.', 'error');
                    }
                },
                prefill: {
                    name: user.fullName || 'Vendor',
                    email: user.email || '',
                    contact: user.phone || ''
                },
                theme: {
                    color: "#C8102E" // Application Primary Red Theme
                }
            };

            const rzp = new window.Razorpay(options);
            rzp.on('payment.failed', function (response){
                showToast('Payment failed: ' + response.error.description, 'error');
            });
            rzp.open();
            
        } catch (error) {
            console.error("Upgrade Error", error);
            showToast('Failed to initiate payment', 'error');
        } finally {
            setIsProcessingPayment(false);
        }
    };

    // Toast Animation Styles
    const toastStyles = `
            @keyframes slideInTop {
                from {transform: translateY(-100%); opacity: 0; }
            to {transform: translateY(0); opacity: 1; }
        }
            .custom-toast {
                animation: slideInTop 0.3s ease-out;
            z-index: 9999;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
        }
            `;

    // Helpers
    const getPreview = (file) => {
        if (!file) return null;
        if (file.preview) return file.preview; // It's a File object with preview
        if (typeof file === 'string') {
            // It's a server path (e.g., 'uploads/mahal/...')
            return `${API_URL.replace('/api', '')}/${file}`;
        }
        return null;
    };

    const inputStyle = {
        padding: '12px 16px',
        borderRadius: '12px',
        backgroundColor: '#fff',
        border: '1.5px solid #e2e8f0',
        fontSize: '0.95rem',
        fontWeight: '500',
        color: '#1e293b',
        boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
        transition: 'all 0.2s ease-in-out',
    };

    const sectionTitleStyle = {
        fontSize: '1.2rem',
        fontWeight: 'bold',
        color: '#1e293b',
        borderBottom: '2px solid #e2e8f0',
        paddingBottom: '10px',
        marginBottom: '20px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px'
    };

    return (
        <div className="container-fluid">
            {/* Inject Toast Styles */}
            <style>{toastStyles}</style>

            {/* Toast Notification */}
            {toast.show && (
                <div className={`custom-toast position-fixed top-0 start-50 translate-middle-x mt-4 p-3 rounded-3 d-flex align-items-center gap-3 bg-white border-${toast.type === 'error' ? 'danger' : 'success'} border-start border-5`} style={{ minWidth: '300px' }}>
                    <div className={`text-${toast.type === 'error' ? 'danger' : 'success'}`}>
                        {toast.type === 'error' ? <FaExclamationCircle size={20} /> : <FaCheckCircle size={20} />}
                    </div>
                    <div>
                        <h6 className="mb-0 fw-bold">{toast.type === 'error' ? 'Error' : 'Success'}</h6>
                        <small className="text-secondary">{toast.message}</small>
                    </div>
                </div>
            )}

            {view === 'list' && (
                <>
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h2 className="fw-bold text-dark m-0 border-start border-5 border-danger ps-3">My Mahals</h2>
                        <button className="btn btn-danger rounded-pill px-4 fw-bold shadow-sm" onClick={handleAddClick}>
                            <FaPlusCircle className="me-2" /> Add New Mahal
                        </button>
                    </div>

                    <div className="row g-4">
                        {halls.length === 0 ? (
                            <div className="col-12 text-center py-5">
                                <div className="text-muted mb-3">
                                    <FaBuilding size={50} className="opacity-25" />
                                </div>
                                <h4 className="text-secondary fw-bold">No Mahals Found</h4>
                                <p className="text-muted">You haven't added any mahals yet. Click the "Add New Mahal" button to get started.</p>
                            </div>
                        ) : (
                            halls.map(hall => (
                                <div key={hall._id} className="col-lg-4 col-md-6">
                                    <div className="card h-100 border-0 shadow-sm rounded-4 overflow-hidden">
                                        <div className="position-relative" style={{ height: '200px' }}>
                                            {hall.coverImage ? (
                                                <img src={`${API_URL.replace('/api', '')}/${hall.coverImage}`} alt={hall.mahalName} className="w-100 h-100 object-fit-cover" />
                                            ) : (
                                                <div className="w-100 h-100 bg-light d-flex align-items-center justify-content-center text-muted">
                                                    <FaImage size={40} />
                                                </div>
                                            )}
                                            {/* Status Badge */}
                                            <div className="position-absolute top-0 end-0 m-3">
                                                <span className="badge bg-white text-dark shadow-sm px-3 py-2 rounded-pill fw-bold" style={{ fontSize: '0.75rem' }}>
                                                    {hall.city}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="card-body">
                                            <h5 className="card-title fw-bold text-dark mb-1">{hall.mahalName}</h5>
                                            <p className="card-text text-muted small mb-3"><FaMapMarkerAlt className="me-1 text-danger" /> {hall.district}, {hall.state}</p>

                                            <div className="d-flex align-items-center justify-content-between mt-4">
                                                <div className="d-flex align-items-center text-secondary small">
                                                    <FaUsers className="me-2 text-danger" />
                                                    <span>{hall.seatingCapacity} Seats</span>
                                                </div>

                                                {/* Action Menu (Dot Center) */}
                                                <div className="dropdown">
                                                    <button className="btn btn-light rounded-circle shadow-sm d-flex align-items-center justify-content-center" type="button" data-bs-toggle="dropdown" aria-expanded="false" style={{ width: '40px', height: '40px' }}>
                                                        <FaEllipsisV className="text-secondary" />
                                                    </button>
                                                    <ul className="dropdown-menu dropdown-menu-end border-0 shadow rounded-4 p-2">
                                                        <li><button className="dropdown-item rounded-3 py-2 small fw-bold mb-1" onClick={() => handleViewClick(hall)}><FaEye className="me-2 text-info" /> View Details</button></li>
                                                        <li><button className="dropdown-item rounded-3 py-2 small fw-bold mb-1" onClick={() => handleEditClick(hall)}><FaEdit className="me-2 text-warning" /> Edit Profile</button></li>
                                                        <li><hr className="dropdown-divider my-1" /></li>
                                                        <li><button className="dropdown-item rounded-3 py-2 small fw-bold text-danger" onClick={() => handleDeleteClick(hall)}><FaTrash className="me-2" /> Delete Mahal</button></li>
                                                    </ul>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </>
            )}

            {view === 'form' && currentHall && (
                <div className="container-fluid py-4">
                    <button type="button" className="btn btn-outline-danger mb-4 rounded-pill px-4 fw-bold" onClick={handleCancel}>
                        <FaArrowLeft className="me-2" /> Back to My Mahals
                    </button>

                    {isViewMode ? (
                        <MahalView
                            currentHall={currentHall}
                            onEdit={() => setIsViewMode(false)}
                        />
                    ) : (
                        /* Edit / Add Form */
                        <div className="card border-0 shadow-lg rounded-4 overflow-hidden">
                            <div className="card-header bg-white p-4 border-bottom-0">
                                <h3 className="fw-bold m-0 text-danger">{currentHall._id ? 'Edit Mahal' : 'Add New Mahal'}</h3>
                            </div>
                            <div className="card-body p-4 bg-light">
                                <form className="row g-4 justify-content-center" onSubmit={handleSave}> {/* Removed e.preventDefault to use handleSave directly, but added handleSave onSubmit */}
                                    {/* 1. Basic Details */}
                                    <div className="col-12 col-xl-10 mx-auto">

                                        <div className="card border-0 shadow-sm rounded-4 p-4">
                                            <h4 style={sectionTitleStyle}>1. Basic Details</h4>
                                            <div className="row g-3">
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold small text-secondary">Mahal Name <span className="text-danger">*</span></label>
                                                    <input type="text" className="form-control" style={inputStyle} name="mahalName" value={currentHall.mahalName} onChange={handleFormChange} required />
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold small text-secondary">Mahal Type <span className="text-danger">*</span></label>
                                                    <select className="form-select" style={inputStyle} name="mahalType" value={currentHall.mahalType} onChange={handleFormChange} required>
                                                        <option value="">Select Type</option>
                                                        <option value="Wedding Hall">Wedding Hall</option>
                                                        <option value="Convention Center">Convention Center</option>
                                                        <option value="Mini Hall">Mini Hall</option>
                                                        <option value="Banquet Hall">Banquet Hall</option>
                                                        <option value="Party Hall">Party Hall</option>
                                                        <option value="Resort">Resort</option>
                                                        <option value="Hotel">Hotel</option>
                                                        <option value="Open Lawn">Open Lawn</option>
                                                        <option value="Conference Hall">Conference Hall</option>
                                                        <option value="Auditorium">Auditorium</option>
                                                    </select>
                                                </div>
                                                <div className="col-md-4">
                                                    <label className="form-label fw-bold small text-secondary">Owner / Vendor Name <span className="text-danger">*</span></label>
                                                    <input type="text" className="form-control" style={inputStyle} name="ownerName" value={currentHall.ownerName} onChange={handleFormChange} required readOnly />
                                                </div>
                                                <div className="col-md-4">
                                                    <label className="form-label fw-bold small text-secondary">Mobile Number <span className="text-danger">*</span></label>
                                                    <input type="tel" className="form-control" style={inputStyle} name="mobile" value={currentHall.mobile} onChange={handleFormChange} required readOnly />
                                                </div>
                                                <div className="col-md-4">
                                                    <label className="form-label fw-bold small text-secondary">Alternate Mobile</label>
                                                    <input type="tel" className="form-control" style={inputStyle} name="altMobile" value={currentHall.altMobile} onChange={handleFormChange} />
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold small text-secondary">Email ID</label>
                                                    <input type="email" className="form-control" style={inputStyle} name="email" value={currentHall.email} onChange={handleFormChange} readOnly />
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold small text-secondary">WhatsApp Number</label>
                                                    <input type="tel" className="form-control" style={inputStyle} name="whatsapp" value={currentHall.whatsapp} onChange={handleFormChange} />
                                                </div>
                                                <div className="col-12">
                                                    <label className="form-label fw-bold small text-secondary">Description / About Mahal <span className="text-danger">*</span></label>
                                                    <textarea className="form-control" style={inputStyle} rows="3" name="description" value={currentHall.description} onChange={handleFormChange} required></textarea>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* ... (Address Section - No Change needed mostly, remove Lat/Lng if mistakenly re-added) */}
                                    <div className="col-12 col-xl-10 mx-auto">
                                        <div className="card border-0 shadow-sm rounded-4 p-4">
                                            <h4 style={sectionTitleStyle}>2. Address & Location</h4>
                                            <div className="row g-3">
                                                {/* Address Fields */}
                                                <div className="col-md-6"><label className="form-label fw-bold small text-secondary">Door No / Building Name <span className="text-danger">*</span></label><input type="text" className="form-control" style={inputStyle} name="doorNo" value={currentHall.doorNo} onChange={handleFormChange} required /></div>
                                                <div className="col-md-6"><label className="form-label fw-bold small text-secondary">Street / Area <span className="text-danger">*</span></label><input type="text" className="form-control" style={inputStyle} name="street" value={currentHall.street} onChange={handleFormChange} required /></div>
                                                <div className="col-md-4"><label className="form-label fw-bold small text-secondary">City <span className="text-danger">*</span></label><input type="text" className="form-control" style={inputStyle} name="city" value={currentHall.city} onChange={handleFormChange} required /></div>
                                                <div className="col-md-4"><label className="form-label fw-bold small text-secondary">District <span className="text-danger">*</span></label><input type="text" className="form-control" style={inputStyle} name="district" value={currentHall.district} onChange={handleFormChange} required /></div>
                                                <div className="col-md-4"><label className="form-label fw-bold small text-secondary">State <span className="text-danger">*</span></label><input type="text" className="form-control" style={inputStyle} name="state" value={currentHall.state} onChange={handleFormChange} required /></div>
                                                <div className="col-md-4"><label className="form-label fw-bold small text-secondary">Pincode <span className="text-danger">*</span></label><input type="text" className="form-control" style={inputStyle} name="pincode" value={currentHall.pincode} onChange={handleFormChange} required /></div>
                                                <div className="col-md-8"><label className="form-label fw-bold small text-secondary">Google Map Location / Map Link <span className="text-danger">*</span></label><input type="url" className="form-control" style={inputStyle} name="mapUrl" value={currentHall.mapUrl} onChange={handleFormChange} required /></div>
                                                <div className="col-md-12"><label className="form-label fw-bold small text-secondary">Landmark</label><input type="text" className="form-control" style={inputStyle} name="landmark" value={currentHall.landmark} onChange={handleFormChange} /></div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* ... Hall Capacity (Same) */}
                                    <div className="col-12 col-xl-10">
                                        <div className="card border-0 shadow-sm rounded-4 p-4">
                                            <h4 style={sectionTitleStyle}>3. Hall Capacity</h4>
                                            <div className="row g-3">
                                                <div className="col-md-3"><label className="form-label fw-bold small text-secondary">Seating Capacity <span className="text-danger">*</span></label><input type="number" className="form-control" style={inputStyle} name="seatingCapacity" value={currentHall.seatingCapacity} onChange={handleFormChange} required /></div>
                                                <div className="col-md-3"><label className="form-label fw-bold small text-secondary">Dining Capacity <span className="text-danger">*</span></label><input type="number" className="form-control" style={inputStyle} name="diningCapacity" value={currentHall.diningCapacity} onChange={handleFormChange} required /></div>
                                                <div className="col-md-3"><label className="form-label fw-bold small text-secondary">Parking Capacity</label><input type="number" className="form-control" style={inputStyle} name="parkingCapacity" value={currentHall.parkingCapacity} onChange={handleFormChange} /></div>
                                                <div className="col-md-3"><label className="form-label fw-bold small text-secondary">Total Rooms</label><input type="number" className="form-control" style={inputStyle} name="totalRooms" value={currentHall.totalRooms} onChange={handleFormChange} /></div>
                                                <div className="col-md-6 d-flex align-items-center gap-3 mt-4">
                                                    {/* Toggles */}
                                                    <div className="form-check form-switch"><input className="form-check-input" type="checkbox" role="switch" id="brideRoom" name="brideRoom" checked={currentHall.brideRoom} onChange={handleFormChange} /><label className="form-check-label fw-bold small" htmlFor="brideRoom">Bride Room Available</label></div>
                                                    <div className="form-check form-switch"><input className="form-check-input" type="checkbox" role="switch" id="groomRoom" name="groomRoom" checked={currentHall.groomRoom} onChange={handleFormChange} /><label className="form-check-label fw-bold small" htmlFor="groomRoom">Groom Room Available</label></div>
                                                </div>
                                            </div>

                                            {/* 3B. Corporate Seating Arrangement Breakdown (Pure Inline CSS) */}
                                            <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1.5px solid #f1f5f9' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
                                                    <div>
                                                        <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                                                            3B. Corporate Seating Arrangement Breakdown
                                                        </div>
                                                        <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px' }}>
                                                            Enter maximum guest capacity for each layout setup (leave blank or 0 if not offered).
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const base = Number(currentHall.seatingCapacity) || 0;
                                                            if (base <= 0) {
                                                                showToast('Please enter total Seating Capacity above first.', 'error');
                                                                return;
                                                            }
                                                            setCurrentHall(prev => ({
                                                                ...prev,
                                                                seatingArrangements: {
                                                                    theater: base,
                                                                    banquet: Math.max(10, Math.round(base * 0.65)),
                                                                    classroom: Math.max(10, Math.round(base * 0.5)),
                                                                    uShape: Math.max(8, Math.round(base * 0.2)),
                                                                    boardroom: Math.max(6, Math.min(60, Math.round(base * 0.12)))
                                                                }
                                                            }));
                                                        }}
                                                        style={{
                                                            padding: '8px 16px',
                                                            borderRadius: '9999px',
                                                            border: '1.5px solid #cbd5e1',
                                                            background: '#f8fafc',
                                                            color: '#0f172a',
                                                            fontSize: '0.76rem',
                                                            fontWeight: 700,
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        Auto-Estimate from Total Seating
                                                    </button>
                                                </div>

                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
                                                    {[
                                                        { key: 'theater', label: 'Theater', hint: 'Rows facing stage' },
                                                        { key: 'banquet', label: 'Banquet', hint: 'Round dining tables' },
                                                        { key: 'classroom', label: 'Classroom', hint: 'Desks & chairs' },
                                                        { key: 'uShape', label: 'U-Shape', hint: 'Interactive U table' },
                                                        { key: 'boardroom', label: 'Boardroom', hint: 'Single conference table' }
                                                    ].map(item => (
                                                        <div
                                                            key={item.key}
                                                            style={{
                                                                padding: '12px 14px',
                                                                borderRadius: '14px',
                                                                background: '#f8fafc',
                                                                border: '1.5px solid #e2e8f0'
                                                            }}
                                                        >
                                                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#0f172a', marginBottom: '2px' }}>
                                                                {item.label}
                                                            </label>
                                                            <div style={{ fontSize: '0.68rem', color: '#64748b', marginBottom: '8px' }}>
                                                                {item.hint}
                                                            </div>
                                                            <input
                                                                type="number"
                                                                min="0"
                                                                placeholder="e.g. 200"
                                                                value={currentHall.seatingArrangements?.[item.key] ?? ''}
                                                                onChange={(e) => setCurrentHall(prev => ({
                                                                    ...prev,
                                                                    seatingArrangements: {
                                                                        ...(prev.seatingArrangements || {}),
                                                                        [item.key]: e.target.value
                                                                    }
                                                                }))}
                                                                style={{
                                                                    width: '100%',
                                                                    padding: '8px 10px',
                                                                    borderRadius: '10px',
                                                                    border: '1.5px solid #cbd5e1',
                                                                    background: '#ffffff',
                                                                    fontSize: '0.86rem',
                                                                    fontWeight: 700,
                                                                    color: '#0f172a',
                                                                    boxSizing: 'border-box',
                                                                    outline: 'none'
                                                                }}
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 4. Pricing / Rent (Removed Rent Type) */}
                                    <div className="col-12 col-xl-10">
                                        <div className="card border-0 shadow-sm rounded-4 p-4">
                                            <h4 style={sectionTitleStyle}>4. Pricing / Rent</h4>
                                            <div className="row g-3">
                                                {/* Rent Type Removed */}
                                                <div className="col-md-3"><label className="form-label fw-bold small text-secondary">Morning Slot Price</label><input type="number" className="form-control" style={inputStyle} name="morningPrice" value={currentHall.morningPrice} onChange={handleFormChange} /></div>
                                                <div className="col-md-3"><label className="form-label fw-bold small text-secondary">Evening Slot Price</label><input type="number" className="form-control" style={inputStyle} name="eveningPrice" value={currentHall.eveningPrice} onChange={handleFormChange} /></div>
                                                <div className="col-md-3"><label className="form-label fw-bold small text-secondary">Full Day Price <span className="text-danger">*</span></label><input type="number" className="form-control" style={inputStyle} name="fullDayPrice" value={currentHall.fullDayPrice} onChange={handleFormChange} required /></div>
                                                <div className="col-md-3"><label className="form-label fw-bold small text-secondary">Extra Hour Charges</label><input type="number" className="form-control" style={inputStyle} name="extraHourPrice" value={currentHall.extraHourPrice} onChange={handleFormChange} /></div>
                                                <div className="col-md-6"><label className="form-label fw-bold small text-secondary">Advance Amount <span className="text-danger">*</span></label><input type="number" className="form-control" style={inputStyle} name="advanceAmount" value={currentHall.advanceAmount} onChange={handleFormChange} required /></div>
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold small text-secondary d-flex align-items-center gap-2">
                                                        Max Discount
                                                        <span style={{ fontSize: '0.6rem', fontWeight: 700, background: '#fff3f4', color: '#e63946', border: '1px solid rgba(230,57,70,0.25)', borderRadius: 6, padding: '1px 7px', letterSpacing: '0.5px' }}>0 – 100%</span>
                                                    </label>
                                                    <div style={{ border: '1.5px solid #e9ecef', borderRadius: 14, padding: '14px 16px', background: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', transition: 'border-color 0.2s' }}
                                                        onFocusCapture={e => e.currentTarget.style.borderColor = '#e63946'}
                                                        onBlurCapture={e => e.currentTarget.style.borderColor = '#e9ecef'}
                                                    >
                                                        <div style={{ fontSize: '0.58rem', fontWeight: 700, color: '#e63946', letterSpacing: '1.2px', textTransform: 'uppercase', marginBottom: 6 }}>Max Discount % (0% – User Choice)</div>
                                                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                                                            <input
                                                                type="number"
                                                                name="discountMax"
                                                                className="hide-spinners"
                                                                min="0"
                                                                max="100"
                                                                value={currentHall.discountMax ?? ''}
                                                                onChange={e => {
                                                                    const raw = e.target.value;
                                                                    if (raw === '') {
                                                                        setCurrentHall(prev => ({ ...prev, discountMin: 0, discountMax: '' }));
                                                                        return;
                                                                    }
                                                                    const v = Math.min(100, Math.max(0, Number(raw)));
                                                                    setCurrentHall(prev => ({ ...prev, discountMin: 0, discountMax: v }));
                                                                }}
                                                                placeholder="0"
                                                                style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', fontSize: '2rem', fontWeight: 800, color: '#1a1a2e', lineHeight: 1, padding: 0 }}
                                                            />
                                                            <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#94a3b8' }}>%</span>
                                                        </div>
                                                    </div>
                                                    {/* Unique Discount Indicator */}
                                                    {currentHall.discountMax !== '' && Number(currentHall.discountMax) > 0 && (
                                                        <div style={{ marginTop: 14 }}>
                                                            <div style={{
                                                                background: 'linear-gradient(135deg, rgba(230,57,70,0.06) 0%, rgba(99,102,241,0.06) 100%)',
                                                                border: '1.5px dashed rgba(230,57,70,0.3)',
                                                                borderRadius: '12px',
                                                                padding: '10px 14px',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'space-between',
                                                                position: 'relative',
                                                                overflow: 'hidden'
                                                            }}>
                                                                {/* Decorative ambient blobs */}
                                                                <div style={{ position: 'absolute', right: -15, top: -15, width: 60, height: 60, background: 'rgba(99,102,241,0.08)', borderRadius: '50%' }}></div>
                                                                <div style={{ position: 'absolute', left: '30%', bottom: -20, width: 50, height: 50, background: 'rgba(230,57,70,0.08)', borderRadius: '50%' }}></div>

                                                                <div style={{ display: 'flex', alignItems: 'center', gap: 12, zIndex: 1 }}>
                                                                    <div style={{ background: '#fff', borderRadius: '8px', width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(230,57,70,0.15)' }}>
                                                                        <FaTags style={{ color: '#e63946', fontSize: '1rem' }} />
                                                                    </div>
                                                                    <div>
                                                                        <div style={{ fontSize: '0.62rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 2 }}>Active Offer</div>
                                                                        <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#1a1a2e', lineHeight: 1 }}>
                                                                            Up to <span style={{ color: '#e63946' }}>{currentHall.discountMax || 0}%</span> Off
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                <div style={{ zIndex: 1, textAlign: 'right', borderLeft: '1.5px dashed rgba(230,57,70,0.2)', paddingLeft: 14 }}>
                                                                    <div style={{ fontSize: '0.6rem', color: '#94a3b8', fontWeight: 700, letterSpacing: '0.5px' }}>APPLIES TO</div>
                                                                    <div style={{ fontSize: '0.75rem', fontWeight: 800, background: 'linear-gradient(90deg, #e63946, #6366f1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginTop: 2 }}>
                                                                        All Bookings
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="col-md-6 d-flex align-items-center mt-4">
                                                    <div className="form-check form-switch p-3 border rounded-3 w-100 bg-white shadow-sm d-flex justify-content-between align-items-center">
                                                        <label className="form-check-label fw-bold small text-dark m-0" htmlFor="applyGst">
                                                            Apply 18% GST on Bookings
                                                        </label>
                                                        <input 
                                                            className="form-check-input ms-3" 
                                                            style={{ width: '2.5em', height: '1.25em' }} 
                                                            type="checkbox" 
                                                            role="switch" 
                                                            id="applyGst" 
                                                            name="applyGst" 
                                                            checked={currentHall.applyGst} 
                                                            onChange={handleFormChange} 
                                                        />
                                                    </div>
                                                </div>
                                                <div className="col-md-6 d-flex align-items-center mt-4">
                                                    <div className="form-check form-switch p-3 border rounded-3 w-100 bg-white shadow-sm d-flex justify-content-between align-items-center">
                                                        <div>
                                                            <label className="form-check-label fw-bold small text-dark m-0 d-block" htmlFor="bestPriceGuarantee">
                                                                🛡️ Best Price Guarantee Badge
                                                            </label>
                                                            <span className="text-muted" style={{ fontSize: '11px' }}>Verified direct pricing assurance badge</span>
                                                        </div>
                                                        <input 
                                                            className="form-check-input ms-3" 
                                                            style={{ width: '2.5em', height: '1.25em' }} 
                                                            type="checkbox" 
                                                            role="switch" 
                                                            id="bestPriceGuarantee" 
                                                            name="bestPriceGuarantee" 
                                                            checked={currentHall.bestPriceGuarantee} 
                                                            onChange={handleFormChange} 
                                                        />
                                                    </div>
                                                </div>
                                                <div className="col-12"><label className="form-label fw-bold small text-secondary">Refund Policy</label><textarea className="form-control" style={inputStyle} rows="2" name="refundPolicy" value={currentHall.refundPolicy} onChange={handleFormChange}></textarea></div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 5, 6, 7 (Avail, Facilities, Images) - Essentially same, mostly minor props passed */}
                                    {/* ... (Skipping full re-paste of static sections unless changed) ... */}
                                    {/* For brevity, I will include the critical updated modules below */}

                                    {/* 5. Availability (With Clock Icons) */}
                                    <div className="col-12 col-xl-10">
                                        <div className="card border-0 shadow-sm rounded-4 p-4">
                                            <h4 style={sectionTitleStyle}>5. Availability / Booking</h4>
                                            <div className="row g-3">
                                                <div className="col-md-12">
                                                    <label className="form-label fw-bold small text-secondary">Available Days</label>
                                                    <select className="form-select" style={inputStyle} name="availableDays" value={currentHall.availableDays} onChange={handleFormChange}>
                                                        <option value="All Days">All Days</option>
                                                        <option value="Weekends">Weekends Only</option>
                                                        <option value="Custom">Custom</option>
                                                    </select>
                                                </div>
                                                <div className="col-md-3">
                                                    <label className="form-label fw-bold small text-secondary">Morning Time From (AM)</label>
                                                    <div className="input-group">
                                                        <span className="input-group-text bg-light border-end-0"><FaClock className="text-muted" /></span>
                                                        <input type="time" className="form-control border-start-0 ps-0" style={{ ...inputStyle, borderLeft: 'none', borderRadius: '0 10px 10px 0' }} name="morningTimeFrom" value={currentHall.morningTimeFrom} onChange={handleFormChange} />
                                                    </div>
                                                </div>
                                                <div className="col-md-3">
                                                    <label className="form-label fw-bold small text-secondary">Morning Time To</label>
                                                    <div className="input-group">
                                                        <span className="input-group-text bg-light border-end-0"><FaClock className="text-muted" /></span>
                                                        <input type="time" className="form-control border-start-0 ps-0" style={{ ...inputStyle, borderLeft: 'none', borderRadius: '0 10px 10px 0' }} name="morningTimeTo" value={currentHall.morningTimeTo} onChange={handleFormChange} />
                                                    </div>
                                                </div>
                                                <div className="col-md-3">
                                                    <label className="form-label fw-bold small text-secondary">Evening Time From (PM)</label>
                                                    <div className="input-group">
                                                        <span className="input-group-text bg-light border-end-0"><FaClock className="text-muted" /></span>
                                                        <input type="time" className="form-control border-start-0 ps-0" style={{ ...inputStyle, borderLeft: 'none', borderRadius: '0 10px 10px 0' }} name="eveningTimeFrom" value={currentHall.eveningTimeFrom} onChange={handleFormChange} />
                                                    </div>
                                                </div>
                                                <div className="col-md-3">
                                                    <label className="form-label fw-bold small text-secondary">Evening Time To</label>
                                                    <div className="input-group">
                                                        <span className="input-group-text bg-light border-end-0"><FaClock className="text-muted" /></span>
                                                        <input type="time" className="form-control border-start-0 ps-0" style={{ ...inputStyle, borderLeft: 'none', borderRadius: '0 10px 10px 0' }} name="eveningTimeTo" value={currentHall.eveningTimeTo} onChange={handleFormChange} />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 6. Facilities (Refactored for Precise Pricing) */}
                                    <div className="col-12 col-xl-10">
                                        <div className="card border-0 shadow-sm rounded-4 p-4">
                                            <h4 style={sectionTitleStyle}>6. Facilities / Amenities</h4>
                                            <div className="row g-4">
                                                {/* Specialized AC Selection */}
                                                <div className="col-12">
                                                    <div className="p-3 rounded-4 border bg-light d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                                                        <div className="d-flex align-items-center gap-3">
                                                            <div className="bg-white p-3 rounded-circle shadow-sm">
                                                                <FaSnowflake className={currentHall.ac ? 'text-primary' : 'text-muted'} size={20} />
                                                            </div>
                                                            <div>
                                                                <h6 className="fw-bold mb-1">Air Conditioning (AC)</h6>
                                                                <p className="small text-muted mb-0">Specify if your venue provides cooling facilities</p>
                                                            </div>
                                                        </div>
                                                        <div className="d-flex align-items-center gap-3">
                                                            <div className="form-check form-switch mb-0">
                                                                <input 
                                                                    className="form-check-input" 
                                                                    type="checkbox" 
                                                                    role="switch" 
                                                                    id="ac" 
                                                                    name="ac" 
                                                                    checked={currentHall.ac} 
                                                                    onChange={handleFormChange} 
                                                                />
                                                                <label className="form-check-label fw-bold small" htmlFor="ac">
                                                                    {currentHall.ac ? 'AC Available' : 'Non-AC Only'}
                                                                </label>
                                                            </div>
                                                            {currentHall.ac && (
                                                                <div className="input-group" style={{ width: '180px' }}>
                                                                    <span className="input-group-text bg-white border-end-0 small fw-bold">₹</span>
                                                                    <input 
                                                                        type="number" 
                                                                        className="form-control border-start-0 ps-0" 
                                                                        style={inputStyle} 
                                                                        placeholder="Extra Price" 
                                                                        name="acPrice" 
                                                                        value={currentHall.acPrice} 
                                                                        onChange={handleFormChange} 
                                                                    />
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Specialized Generator Selection */}
                                                <div className="col-12">
                                                    <div className="p-3 rounded-4 border bg-light d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                                                        <div className="d-flex align-items-center gap-3">
                                                            <div className="bg-white p-3 rounded-circle shadow-sm">
                                                                <FaExclamationCircle className={currentHall.generator ? 'text-warning' : 'text-muted'} size={20} />
                                                            </div>
                                                            <div>
                                                                <h6 className="fw-bold mb-1">Power Backup (Generator)</h6>
                                                                <p className="small text-muted mb-0">Does your venue have a dedicated power backup?</p>
                                                            </div>
                                                        </div>
                                                        <div className="d-flex align-items-center gap-3">
                                                            <div className="form-check form-switch mb-0">
                                                                <input 
                                                                    className="form-check-input" 
                                                                    type="checkbox" 
                                                                    role="switch" 
                                                                    id="generator" 
                                                                    name="generator" 
                                                                    checked={currentHall.generator} 
                                                                    onChange={handleFormChange} 
                                                                />
                                                                <label className="form-check-label fw-bold small" htmlFor="generator">
                                                                    {currentHall.generator ? 'Generator Available' : 'No Backup'}
                                                                </label>
                                                            </div>
                                                            {currentHall.generator && (
                                                                <div className="input-group" style={{ width: '180px' }}>
                                                                    <span className="input-group-text bg-white border-end-0 small fw-bold">₹</span>
                                                                    <input 
                                                                        type="number" 
                                                                        className="form-control border-start-0 ps-0" 
                                                                        style={inputStyle} 
                                                                        placeholder="Fuel/Service Fee" 
                                                                        name="generatorPrice" 
                                                                        value={currentHall.generatorPrice} 
                                                                        onChange={handleFormChange} 
                                                                    />
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Specialized Sound System Selection */}
                                                <div className="col-12">
                                                    <div className="p-3 rounded-4 border bg-light d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                                                        <div className="d-flex align-items-center gap-3">
                                                            <div className="bg-white p-3 rounded-circle shadow-sm">
                                                                <FaMusic className={currentHall.soundSystem ? 'text-danger' : 'text-muted'} size={20} />
                                                            </div>
                                                            <div>
                                                                <h6 className="fw-bold mb-1">Audio / Sound System</h6>
                                                                <p className="small text-muted mb-0">Professional audio equipment for your events</p>
                                                            </div>
                                                        </div>
                                                        <div className="d-flex align-items-center gap-3">
                                                            <div className="form-check form-switch mb-0">
                                                                <input 
                                                                    className="form-check-input" 
                                                                    type="checkbox" 
                                                                    role="switch" 
                                                                    id="soundSystem" 
                                                                    name="soundSystem" 
                                                                    checked={currentHall.soundSystem} 
                                                                    onChange={handleFormChange} 
                                                                />
                                                                <label className="form-check-label fw-bold small" htmlFor="soundSystem">
                                                                    {currentHall.soundSystem ? 'System Available' : 'No Audio'}
                                                                </label>
                                                            </div>
                                                            {currentHall.soundSystem && (
                                                                <div className="input-group" style={{ width: '180px' }}>
                                                                    <span className="input-group-text bg-white border-end-0 small fw-bold">₹</span>
                                                                    <input 
                                                                        type="number" 
                                                                        className="form-control border-start-0 ps-0" 
                                                                        style={inputStyle} 
                                                                        placeholder="Rental Fee" 
                                                                        name="soundSystemPrice" 
                                                                        value={currentHall.soundSystemPrice} 
                                                                        onChange={handleFormChange} 
                                                                    />
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Iterative Facilities Selection (Pattern: Toggle + Price) */}
                                                <div className="col-12">
                                                    <div className="row g-3">
                                                        {[
                                                            { key: 'parking', label: 'Parking Space', icon: <FaParking />, desc: 'Dedicated parking for guests' },
                                                            { key: 'lift', label: 'Lift / Elevator', icon: <FaChevronCircleUp />, desc: 'Ease of access for multi-story' },
                                                            { key: 'drinkingWater', label: 'Drinking Water', icon: <FaTint />, desc: 'Purified water supply' },
                                                            { key: 'cleaning', label: 'Cleaning Service', icon: <FaBroom />, desc: 'Pre & Post event maintenance' },
                                                            { key: 'stage', label: 'Event Stage', icon: <FaLayerGroup />, desc: 'Fixed or portable stage' },
                                                            { key: 'cctv', label: 'CCTV Security', icon: <FaVideo />, desc: '24/7 Surveillance' },
                                                            { key: 'rooms', label: 'Guest Rooms', icon: <FaBed />, desc: 'Overnight stay for guests' }
                                                        ].map(facility => (
                                                            <div className="col-md-6" key={facility.key}>
                                                                <div className="p-3 rounded-4 border bg-light d-flex flex-column flex-xl-row justify-content-between align-items-xl-center gap-3">
                                                                    <div className="d-flex align-items-center gap-3">
                                                                        <div className="bg-white p-2 rounded-3 shadow-sm text-secondary">
                                                                            {React.cloneElement(facility.icon, { size: 18, className: currentHall[facility.key] ? 'text-primary' : 'text-muted' })}
                                                                        </div>
                                                                        <div>
                                                                            <h6 className="fw-bold mb-0 small">{facility.label}</h6>
                                                                            <p className="text-muted mb-0" style={{ fontSize: '0.65rem' }}>{facility.desc}</p>
                                                                        </div>
                                                                    </div>
                                                                    <div className="d-flex align-items-center gap-2">
                                                                        <div className="form-check form-switch mb-0">
                                                                            <input className="form-check-input" type="checkbox" role="switch" id={facility.key} name={facility.key} checked={currentHall[facility.key]} onChange={handleFormChange} />
                                                                        </div>
                                                                        {currentHall[facility.key] && facility.key !== 'cctv' && (
                                                                            <div className="input-group input-group-sm" style={{ width: '120px' }}>
                                                                                <span className="input-group-text bg-white border-end-0 fw-bold">₹</span>
                                                                                <input type="number" className="form-control border-start-0 ps-0" style={inputStyle} placeholder="Fee" name={`${facility.key}Price`} value={currentHall[`${facility.key}Price`]} onChange={handleFormChange} />
                                                                            </div>
                                                                        )}
                                                                        {currentHall[facility.key] && facility.key === 'cctv' && (
                                                                            <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1" style={{ fontSize: '0.65rem' }}>Complimentary</span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold small text-secondary">Power Supply Details</label>
                                                    <input type="text" className="form-control" style={inputStyle} name="powerSupply" value={currentHall.powerSupply} onChange={handleFormChange} placeholder="e.g. 3-Phase, 50KW" />
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold small text-secondary">Rest Rooms Count</label>
                                                    <input type="number" className="form-control" style={inputStyle} name="restRooms" value={currentHall.restRooms} onChange={handleFormChange} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 6a. Corporate Amenities */}
                                    <div className="col-12 col-xl-10">
                                        <div className="card border-0 shadow-sm rounded-4 p-4">
                                            <h4 style={sectionTitleStyle}>6a. Corporate Amenities</h4>
                                            <div className="row g-3">
                                                {[
                                                    { key: 'wifi', label: 'High-Speed Wi-Fi', desc: 'Dedicated bandwidth for meetings' },
                                                    { key: 'projector', label: 'Projector & LED Walls', desc: 'Visual aids and displays' },
                                                    { key: 'videoConferencing', label: 'Video Conferencing', desc: 'Hybrid meeting support' },
                                                    { key: 'whiteboard', label: 'Whiteboards & Flipcharts', desc: 'Interactive session tools' }
                                                ].map(amenity => (
                                                    <div className="col-md-6" key={amenity.key}>
                                                        <div className="p-3 rounded-4 border bg-light d-flex flex-column flex-xl-row justify-content-between align-items-xl-center gap-3">
                                                            <div className="d-flex align-items-center gap-3">
                                                                <div>
                                                                    <h6 className="fw-bold mb-0 small">{amenity.label}</h6>
                                                                    <p className="text-muted mb-0" style={{ fontSize: '0.65rem' }}>{amenity.desc}</p>
                                                                </div>
                                                            </div>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="form-check form-switch mb-0">
                                                                    <input className="form-check-input" type="checkbox" role="switch" id={amenity.key} name={amenity.key} checked={currentHall[amenity.key]} onChange={handleFormChange} />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* 7. Images / Media (Mixing Valid URLs and File objects for upload) */}
                                    <div className="col-12 col-xl-10"><div className="card border-0 shadow-sm rounded-4 p-4 position-relative">
                                        {imageLoading && (
                                            <div className="position-absolute top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center rounded-4" style={{ backgroundColor: 'rgba(255,255,255,0.8)', zIndex: 10 }}>
                                                <div className="spinner-border text-danger" role="status">
                                                    <span className="visually-hidden">Loading images...</span>
                                                </div>
                                            </div>
                                        )}
                                        <h4 style={sectionTitleStyle}>7. Images / Media</h4><div className="row g-4"><div className="col-md-4"><label className="form-label fw-bold small text-secondary mb-2">Main Cover Image <span className="text-danger">*</span></label><div className="position-relative rounded-3 bg-light border d-flex align-items-center justify-content-center" style={{ height: '200px', cursor: 'pointer' }} onClick={() => coverImageRef.current.click()}>{currentHall.coverImage ? (<img src={getPreview(currentHall.coverImage)} alt="Cover" className="w-100 h-100 object-fit-cover rounded-3" />) : (<div className="text-center text-muted"><FaCamera size={24} /><p className="small mb-0 mt-2">Upload Cover</p></div>)}</div><input type="file" ref={coverImageRef} accept="image/*" className="d-none" onChange={(e) => handleFileChange(e, 'coverImage')} /></div><div className="col-md-8"><div className="d-flex justify-content-between align-items-center mb-2"><label className="form-label fw-bold small text-secondary mb-0">Gallery Images (min 3) <span className="text-danger">*</span></label><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => galleryImagesRef.current.click()}>+ Add Images</button></div><div className="d-flex gap-2 overflow-auto pb-2" style={{ whiteSpace: 'nowrap' }}>{currentHall.galleryImages.map((img, idx) => (<div key={idx} className="position-relative d-inline-block" style={{ width: '120px', height: '100px' }}><img src={getPreview(img)} alt="Gallery" className="w-100 h-100 object-fit-cover rounded shadow-sm border" /><button type="button" className="btn btn-danger btn-sm p-0 position-absolute top-0 end-0 m-1 rounded-circle" style={{ width: '20px', height: '20px' }} onClick={() => removeImage(idx, 'galleryImages')}><FaTrash size={10} /></button></div>))}</div><input type="file" ref={galleryImagesRef} accept="image/*" className="d-none" multiple onChange={(e) => handleFileChange(e, 'galleryImages')} /></div><div className="col-md-6"><label className="form-label fw-bold small text-secondary">Video URL (YouTube/Drive)</label><input type="url" className="form-control" style={inputStyle} name="videoUrl" value={currentHall.videoUrl} onChange={handleFormChange} /></div><div className="col-md-6"><label className="form-label fw-bold small text-secondary">Brochure PDF (Optional)</label><input type="file" className="form-control" style={inputStyle} accept=".pdf" onChange={(e) => handleFileChange(e, 'brochureUrl')} /></div></div></div></div>

                                    {/* 7b. 360° Virtual Walkthrough & Architectural Floor Plan */}
                                    <div className="col-12 col-xl-10">
                                        <div className="card border-0 shadow-sm rounded-4 p-4">
                                            {/* Section Header */}
                                            <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
                                                <div>
                                                    <h4 style={{ ...sectionTitleStyle, borderBottom: 'none', marginBottom: '2px' }}>
                                                        7b. 360° Virtual Walkthrough & Floor Plan
                                                    </h4>
                                                    <p className="text-muted small mb-0">
                                                        Enable interactive 360° virtual tours and architectural floor plan specifications.
                                                    </p>
                                                </div>
                                            </div>

                                            {/* --- Sub-part 1: 360° Virtual Walkthrough --- */}
                                            <div className="border-top pt-3 pb-2">
                                                <div className="d-flex justify-content-between align-items-center mb-3">
                                                    <div>
                                                        <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                                                            <FaCompass className="text-danger" size={15} /> 360° Virtual Walkthrough
                                                        </h6>
                                                        <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                            Allow customers to take an interactive virtual tour (Matterport / Kuula / 360° Panorama).
                                                        </span>
                                                    </div>
                                                    <div className="form-check form-switch mb-0">
                                                        <input 
                                                            className="form-check-input" 
                                                            type="checkbox" 
                                                            role="switch" 
                                                            id="vtEnabled" 
                                                            name="enabled" 
                                                            checked={currentHall.virtualTour?.enabled || false} 
                                                            onChange={(e) => handleFormChange(e, 'virtualTour')} 
                                                        />
                                                        <label className="form-check-label fw-bold small ms-1" htmlFor="vtEnabled">
                                                            Available?
                                                        </label>
                                                    </div>
                                                </div>

                                                {currentHall.virtualTour?.enabled && (
                                                    <div className="row g-3 pt-2">
                                                        <div className="col-md-5">
                                                            <label className="form-label fw-bold small text-secondary">Walkthrough Mode</label>
                                                            <select 
                                                                className="form-select" 
                                                                style={inputStyle}
                                                                name="tourType"
                                                                value={currentHall.virtualTour?.tourType || 'embed'}
                                                                onChange={(e) => handleFormChange(e, 'virtualTour')}
                                                            >
                                                                <option value="panorama">Equirectangular 360° Photo (3D WebGL - Best Full 360°)</option>
                                                                <option value="embed">3rd-Party Embed (Google Street View / Matterport / Kuula)</option>
                                                            </select>
                                                        </div>

                                                        {(currentHall.virtualTour?.tourType || 'embed') === 'embed' ? (
                                                            <div className="col-md-7">
                                                                <label className="form-label fw-bold small text-secondary">
                                                                    Embed Link / Iframe HTML <span className="text-danger">*</span>
                                                                </label>
                                                                <input 
                                                                    type="text" 
                                                                    className="form-control" 
                                                                    style={inputStyle}
                                                                    name="embedUrl" 
                                                                    value={currentHall.virtualTour?.embedUrl || ''} 
                                                                    placeholder="Paste <iframe ...> or link from Google Maps Street View, Kuula, Matterport..."
                                                                    onChange={(e) => handleFormChange(e, 'virtualTour')}
                                                                />
                                                                <span className="text-muted small" style={{ fontSize: '0.72rem' }}>
                                                                    Best for Google Maps: open Street View → click ⋮ → <strong>Share or embed image</strong> → <strong>Embed a map</strong> → Copy HTML (or paste a Kuula / Matterport / YouTube 360° link).
                                                                </span>
                                                            </div>
                                                        ) : (
                                                            <div className="col-md-7">
                                                                <label className="form-label fw-bold small text-secondary d-block">
                                                                    360° Spherical Panoramic Image (JPG / PNG, 2:1 Ratio)
                                                                </label>
                                                                {currentHall.virtualTour?.panoramaImage ? (
                                                                    <div className="d-flex align-items-center gap-3">
                                                                        <div className="position-relative" style={{ width: '140px', height: '80px' }}>
                                                                            <img 
                                                                                src={getPreview(currentHall.virtualTour.panoramaImage)} 
                                                                                alt="360 Panorama" 
                                                                                className="w-100 h-100 object-fit-cover rounded border shadow-xs" 
                                                                            />
                                                                            <button 
                                                                                type="button" 
                                                                                className="btn btn-danger btn-sm p-0 position-absolute top-0 end-0 m-1 rounded-circle"
                                                                                style={{ width: '20px', height: '20px' }}
                                                                                onClick={() => setCurrentHall(prev => ({ ...prev, virtualTour: { ...prev.virtualTour, panoramaImage: null } }))}
                                                                            >
                                                                                <FaTrash size={10} />
                                                                            </button>
                                                                        </div>
                                                                        <button 
                                                                            type="button" 
                                                                            className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                                                                            onClick={() => panoramaImageRef.current.click()}
                                                                        >
                                                                            Replace 360° Image
                                                                        </button>
                                                                    </div>
                                                                ) : (
                                                                    <div>
                                                                        <button 
                                                                            type="button" 
                                                                            className="btn btn-sm btn-outline-danger rounded-pill px-3 py-1.5 fw-bold"
                                                                            onClick={() => panoramaImageRef.current.click()}
                                                                        >
                                                                            <FaCamera className="me-1.5" /> Upload 360° Panoramic Photo
                                                                        </button>
                                                                        <span className="text-muted d-block mt-1" style={{ fontSize: '0.72rem' }}>
                                                                            Upload equirectangular spherical photo (e.g., 4096×2048).
                                                                        </span>
                                                                    </div>
                                                                )}
                                                                <input 
                                                                    type="file" 
                                                                    ref={panoramaImageRef} 
                                                                    accept="image/*" 
                                                                    className="d-none" 
                                                                    onChange={(e) => handleFileChange(e, 'panoramaImage', 'virtualTour')} 
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            {/* --- Sub-part 2: Architectural Floor Plan & Spatial Specs --- */}
                                            <div className="border-top pt-4 mt-3">
                                                <div className="d-flex justify-content-between align-items-center mb-3">
                                                    <div>
                                                        <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                                                            <FaRulerCombined className="text-primary" size={14} /> Architectural Floor Plan & Spatial Dimensions
                                                        </h6>
                                                        <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                            Provide verified spatial specs and 2D schematic blueprint for event planners.
                                                        </span>
                                                    </div>
                                                    <div className="form-check form-switch mb-0">
                                                        <input 
                                                            className="form-check-input" 
                                                            type="checkbox" 
                                                            role="switch" 
                                                            id="fpAvailable" 
                                                            name="available" 
                                                            checked={currentHall.floorPlan?.available || false} 
                                                            onChange={(e) => handleFormChange(e, 'floorPlan')} 
                                                        />
                                                        <label className="form-check-label fw-bold small ms-1" htmlFor="fpAvailable">
                                                            Available?
                                                        </label>
                                                    </div>
                                                </div>

                                                {currentHall.floorPlan?.available && (
                                                    <div className="pt-2">
                                                        {/* 4 Cleanly Aligned Dimensions */}
                                                        <div className="row g-3 mb-3">
                                                            <div className="col-md-3">
                                                                <label className="form-label fw-bold small text-secondary">Total Covered Area (Sq.Ft)</label>
                                                                <input 
                                                                    type="number" 
                                                                    className="form-control" 
                                                                    style={inputStyle} 
                                                                    name="totalSqFt" 
                                                                    value={currentHall.floorPlan?.totalSqFt || ''} 
                                                                    placeholder="e.g. 15000" 
                                                                    onChange={(e) => handleFormChange(e, 'floorPlan')} 
                                                                />
                                                            </div>

                                                            <div className="col-md-3">
                                                                <label className="form-label fw-bold small text-secondary">Stage / Dais Dimensions</label>
                                                                <input 
                                                                    type="text" 
                                                                    className="form-control" 
                                                                    style={inputStyle} 
                                                                    name="stageDimensions" 
                                                                    value={currentHall.floorPlan?.stageDimensions || ''} 
                                                                    placeholder="e.g. 40ft x 25ft" 
                                                                    onChange={(e) => handleFormChange(e, 'floorPlan')} 
                                                                />
                                                            </div>

                                                            <div className="col-md-3">
                                                                <label className="form-label fw-bold small text-secondary">Dining Hall Area (Sq.Ft)</label>
                                                                <input 
                                                                    type="number" 
                                                                    className="form-control" 
                                                                    style={inputStyle} 
                                                                    name="diningSqFt" 
                                                                    value={currentHall.floorPlan?.diningSqFt || ''} 
                                                                    placeholder="e.g. 6000" 
                                                                    onChange={(e) => handleFormChange(e, 'floorPlan')} 
                                                                />
                                                            </div>

                                                            <div className="col-md-3">
                                                                <label className="form-label fw-bold small text-secondary">Ceiling Clearance Height</label>
                                                                <input 
                                                                    type="text" 
                                                                    className="form-control" 
                                                                    style={inputStyle} 
                                                                    name="ceilingHeight" 
                                                                    value={currentHall.floorPlan?.ceilingHeight || ''} 
                                                                    placeholder="e.g. 18 ft" 
                                                                    onChange={(e) => handleFormChange(e, 'floorPlan')} 
                                                                />
                                                            </div>
                                                        </div>

                                                        {/* Architectural Blueprint Image Upload */}
                                                        <div className="col-12 mt-2">
                                                            <label className="form-label fw-bold small text-secondary d-block mb-2">
                                                                Architectural Blueprint / Layout Image
                                                            </label>

                                                            {currentHall.floorPlan?.image ? (
                                                                <div className="d-flex align-items-center gap-3">
                                                                    <div className="position-relative" style={{ width: '150px', height: '100px' }}>
                                                                        <img 
                                                                            src={getPreview(currentHall.floorPlan.image)} 
                                                                            alt="Blueprint Preview" 
                                                                            className="w-100 h-100 object-fit-contain rounded border bg-dark p-1 shadow-sm" 
                                                                        />
                                                                        <button 
                                                                            type="button" 
                                                                            className="btn btn-danger btn-sm p-0 position-absolute top-0 end-0 m-1 rounded-circle"
                                                                            style={{ width: '20px', height: '20px' }}
                                                                            onClick={() => setCurrentHall(prev => ({ ...prev, floorPlan: { ...prev.floorPlan, image: null } }))}
                                                                        >
                                                                            <FaTrash size={10} />
                                                                        </button>
                                                                    </div>
                                                                    <button 
                                                                        type="button" 
                                                                        className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                                                                        onClick={() => floorPlanImageRef.current.click()}
                                                                    >
                                                                        Replace Blueprint
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <div>
                                                                    <button 
                                                                        type="button" 
                                                                        className="btn btn-sm btn-outline-primary rounded-pill px-3 py-1.5 fw-bold"
                                                                        onClick={() => floorPlanImageRef.current.click()}
                                                                    >
                                                                        <FaRulerCombined className="me-1.5" /> Upload Blueprint Image (JPG/PNG)
                                                                    </button>
                                                                    <span className="text-muted d-block mt-1" style={{ fontSize: '0.72rem' }}>
                                                                        Upload a 2D CAD blueprint or schematic floor layout for interactive zoom and review.
                                                                    </span>
                                                                </div>
                                                            )}

                                                            <input 
                                                                type="file" 
                                                                ref={floorPlanImageRef} 
                                                                accept="image/*" 
                                                                className="d-none" 
                                                                onChange={(e) => handleFileChange(e, 'image', 'floorPlan')} 
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* 8. Decoration Module (REFACTORED for Multiple Types) */}
                                    <div className="col-12 col-xl-10">
                                        <div className="card border-0 shadow-sm rounded-4 p-4">
                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                <h4 style={{ ...sectionTitleStyle, borderBottom: 'none', marginBottom: 0 }}>8. Decoration Module</h4>
                                                <div className="form-check form-switch">
                                                    <input className="form-check-input" type="checkbox" role="switch" id="decAvailable" name="available" checked={currentHall.decoration.available} onChange={(e) => handleFormChange(e, 'decoration')} />
                                                    <label className="form-check-label fw-bold" htmlFor="decAvailable">Available?</label>
                                                </div>
                                            </div>
                                            {currentHall.decoration.available && (
                                                <div className="border-top pt-3">
                                                    {currentHall.decoration.items.map((item, index) => (
                                                        <div key={index} className="bg-light p-3 rounded mb-3 position-relative border">
                                                            {/* Remove Item Button */}
                                                            <button type="button" className="btn btn-sm btn-danger position-absolute top-0 end-0 m-2" onClick={() => removeDecorationItem(index)}><FaTrash /></button>

                                                            <h6 className="fw-bold mb-3">Option {index + 1}</h6>
                                                            <div className="row g-3">
                                                                <div className="col-md-4">
                                                                    <label className="form-label fw-bold small text-secondary">Type (e.g. Simple, Premium)</label>
                                                                    <input type="text" className="form-control" style={inputStyle} name="type" value={item.type} onChange={(e) => handleDecorationChange(index, e)} />
                                                                </div>
                                                                <div className="col-md-4">
                                                                    <label className="form-label fw-bold small text-secondary">Starting Price</label>
                                                                    <input type="number" className="form-control" style={inputStyle} name="startPrice" value={item.startPrice} onChange={(e) => handleDecorationChange(index, e)} />
                                                                </div>
                                                                <div className="col-md-4">
                                                                    <label className="form-label fw-bold small text-secondary">Max Price</label>
                                                                    <input type="number" className="form-control" style={inputStyle} name="maxPrice" value={item.maxPrice} onChange={(e) => handleDecorationChange(index, e)} />
                                                                </div>
                                                                <div className="col-12">
                                                                    <label className="form-label fw-bold small text-secondary">Description</label>
                                                                    <textarea className="form-control" style={inputStyle} name="description" value={item.description} onChange={(e) => handleDecorationChange(index, e)} />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                    <button type="button" className="btn btn-sm btn-outline-danger w-100" onClick={addDecorationItem}>+ Add Decoration Option</button>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* 9. Stalls Module (Same) */}
                                    <div className="col-12 col-xl-10"><div className="card border-0 shadow-sm rounded-4 p-4"><div className="d-flex justify-content-between align-items-center mb-3"><h4 style={{ ...sectionTitleStyle, borderBottom: 'none', marginBottom: 0 }}>9. Stalls Module</h4><div className="form-check form-switch"><input className="form-check-input" type="checkbox" role="switch" id="stallsAvailable" name="available" checked={currentHall.stalls.available} onChange={(e) => handleFormChange(e, 'stalls')} /><label className="form-check-label fw-bold" htmlFor="stallsAvailable">Available?</label></div></div>{currentHall.stalls.available && (<div className="row g-3 border-top pt-3"><div className="col-md-3"><label className="form-label fw-bold small text-secondary">Number of Stalls</label><input type="number" className="form-control" style={inputStyle} name="count" value={currentHall.stalls.count} onChange={(e) => handleFormChange(e, 'stalls')} /></div><div className="col-md-3"><label className="form-label fw-bold small text-secondary">Type</label><select className="form-select" style={inputStyle} name="type" value={currentHall.stalls.type} onChange={(e) => handleFormChange(e, 'stalls')}><option value="">Select</option><option value="Food">Food</option><option value="Tea">Tea</option><option value="Mixed">Mixed</option></select></div><div className="col-md-3"><label className="form-label fw-bold small text-secondary">Price (Total/Stall)</label><input type="number" className="form-control" style={inputStyle} name="price" value={currentHall.stalls.price} onChange={(e) => handleFormChange(e, 'stalls')} /></div><div className="col-md-3 d-flex flex-column gap-2 pt-4"><div className="form-check"><input className="form-check-input" type="checkbox" name="electricity" checked={currentHall.stalls.electricity} onChange={(e) => handleFormChange(e, 'stalls')} /><label className="form-check-label small">Electricity Provided</label></div><div className="form-check"><input className="form-check-input" type="checkbox" name="water" checked={currentHall.stalls.water} onChange={(e) => handleFormChange(e, 'stalls')} /><label className="form-check-label small">Water Provided</label></div></div><div className="col-12"><label className="form-label fw-bold small text-secondary">Notes</label><textarea className="form-control" style={inputStyle} name="notes" value={currentHall.stalls.notes} onChange={(e) => handleFormChange(e, 'stalls')} /></div></div>)}</div></div>

                                    {/* 10. Utensils (Conditional Price) */}
                                    <div className="col-12 col-xl-10">
                                        <div className="card border-0 shadow-sm rounded-4 p-4">
                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                <h4 style={{ ...sectionTitleStyle, borderBottom: 'none', marginBottom: 0 }}>10. Utensils Module</h4>
                                                <div className="form-check form-switch">
                                                    <input className="form-check-input" type="checkbox" role="switch" id="utensilsAvailable" name="available" checked={currentHall.utensils.available} onChange={(e) => handleFormChange(e, 'utensils')} />
                                                    <label className="form-check-label fw-bold" htmlFor="utensilsAvailable">Available?</label>
                                                </div>
                                            </div>
                                            {currentHall.utensils.available && (
                                                <div className="row g-3 border-top pt-3">
                                                    {/* Configuration Row */}
                                                    <div className="col-md-3">
                                                        <label className="form-label fw-bold small text-secondary">Included?</label>
                                                        <select className="form-select" style={inputStyle} name="included" value={currentHall.utensils.included} onChange={(e) => handleFormChange(e, 'utensils')}>
                                                            <option value="Free">Free</option>
                                                            <option value="Paid">Paid</option>
                                                        </select>
                                                    </div>

                                                    {currentHall.utensils.included === 'Paid' && (
                                                        <div className="col-md-3">
                                                            <label className="form-label fw-bold small text-secondary">Price (if paid)</label>
                                                            <input type="number" className="form-control" style={inputStyle} name="price" value={currentHall.utensils.price} onChange={(e) => handleFormChange(e, 'utensils')} />
                                                        </div>
                                                    )}

                                                    <div className="col-md-3 d-flex align-items-center pt-4">
                                                        <div className="form-check">
                                                            <input className="form-check-input" type="checkbox" name="cleaning" checked={currentHall.utensils.cleaning} onChange={(e) => handleFormChange(e, 'utensils')} />
                                                            <label className="form-check-label small fw-bold">Cleaning Included?</label>
                                                        </div>
                                                    </div>

                                                    {/* Quantity Row - Forced to new line */}
                                                    <div className="col-12">
                                                        <div className="row g-3">
                                                            <div className="col-md-3"><label className="small fw-bold text-secondary">Plates Qty</label><input type="number" className="form-control" style={inputStyle} name="plates" value={currentHall.utensils.plates} onChange={(e) => handleFormChange(e, 'utensils')} /></div>
                                                            <div className="col-md-3"><label className="small fw-bold text-secondary">Glass Qty</label><input type="number" className="form-control" style={inputStyle} name="glasses" value={currentHall.utensils.glasses} onChange={(e) => handleFormChange(e, 'utensils')} /></div>
                                                            <div className="col-md-3"><label className="small fw-bold text-secondary">Spoon Qty</label><input type="number" className="form-control" style={inputStyle} name="spoons" value={currentHall.utensils.spoons} onChange={(e) => handleFormChange(e, 'utensils')} /></div>
                                                            <div className="col-md-3"><label className="small fw-bold text-secondary">Bowl Qty</label><input type="number" className="form-control" style={inputStyle} name="bowls" value={currentHall.utensils.bowls} onChange={(e) => handleFormChange(e, 'utensils')} /></div>
                                                        </div>
                                                    </div>

                                                    <div className="col-12">
                                                        <label className="form-label fw-bold small text-secondary">Notes</label>
                                                        <textarea className="form-control" style={inputStyle} name="notes" value={currentHall.utensils.notes} onChange={(e) => handleFormChange(e, 'utensils')} />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* 11. Catering (Same) */}
                                    <div className="col-12 col-xl-10">
                                        <div className="card border-0 shadow-sm rounded-4 p-4">
                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                <h4 style={{ ...sectionTitleStyle, borderBottom: 'none', marginBottom: 0 }}>11. Food / Catering</h4>
                                                <div className="form-check form-switch">
                                                    <input className="form-check-input" type="checkbox" role="switch" id="cateringAvailable" name="available" checked={currentHall.catering.available} onChange={(e) => handleFormChange(e, 'catering')} />
                                                    <label className="form-check-label fw-bold" htmlFor="cateringAvailable">Available?</label>
                                                </div>
                                            </div>
                                            {currentHall.catering.available && (
                                                <div className="row g-3 border-top pt-3">
                                                    <div className="col-md-4"><label className="form-label fw-bold small text-secondary">Type</label><select className="form-select" style={inputStyle} name="type" value={currentHall.catering.type} onChange={(e) => handleFormChange(e, 'catering')}><option value="Veg">Veg</option><option value="Non-Veg">Non-Veg</option><option value="Both">Both</option></select></div>
                                                    <div className="col-md-4"><label className="form-label fw-bold small text-secondary">Price per Plate (Start)</label><input type="number" className="form-control" style={inputStyle} name="startPrice" value={currentHall.catering.startPrice} onChange={(e) => handleFormChange(e, 'catering')} /></div>
                                                    <div className="col-md-4"><label className="form-label fw-bold small text-secondary">Price per Plate (Max)</label><input type="number" className="form-control" style={inputStyle} name="maxPrice" value={currentHall.catering.maxPrice} onChange={(e) => handleFormChange(e, 'catering')} /></div>
                                                    <div className="col-md-4"><label className="form-label fw-bold small text-secondary">Serving Items Qty</label><input type="number" className="form-control" style={inputStyle} name="servingItems" value={currentHall.catering.servingItems} onChange={(e) => handleFormChange(e, 'catering')} /></div>
                                                    <div className="col-12"><label className="form-label fw-bold small text-secondary d-block mb-2">Menu Images</label><button type="button" className="btn btn-sm btn-outline-danger mb-2" onClick={() => menuImagesRef.current.click()}>Upload Menu</button><div className="d-flex gap-2 overflow-auto">{currentHall.catering.menuImages.map((img, idx) => (<div key={idx} className="position-relative d-inline-block" style={{ width: '80px', height: '80px' }}><img src={getPreview(img)} alt="Menu" className="w-100 h-100 object-fit-cover rounded border" /><button type="button" className="btn btn-danger btn-sm p-0 position-absolute top-0 end-0 m-1 rounded-circle" style={{ width: '15px', height: '15px', fontSize: '10px' }} onClick={() => removeImage(idx, 'menuImages', 'catering')}>x</button></div>))}</div><input type="file" ref={menuImagesRef} accept="image/*" className="d-none" onChange={(e) => handleFileChange(e, 'menuImages', 'catering')} /></div>
                                                    <div className="col-12"><label className="form-label fw-bold small text-secondary">Notes</label><textarea className="form-control" style={inputStyle} name="notes" value={currentHall.catering.notes} onChange={(e) => handleFormChange(e, 'catering')} /></div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* 12. All-Inclusive Event Packages (Executive Aligned UI) */}
                                    <div className="col-12 col-xl-10 mx-auto">
                                        <div
                                            style={{
                                                background: '#ffffff',
                                                borderRadius: '20px',
                                                padding: '28px',
                                                boxShadow: '0 10px 30px -5px rgba(15, 23, 42, 0.06)',
                                                border: '1.5px solid #e2e8f0'
                                            }}
                                        >
                                            {/* Header */}
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    flexWrap: 'wrap',
                                                    gap: '14px',
                                                    paddingBottom: '18px',
                                                    marginBottom: '20px',
                                                    borderBottom: '1.5px solid #f1f5f9'
                                                }}
                                            >
                                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                                                    <div
                                                        style={{
                                                            width: '4px',
                                                            height: '40px',
                                                            borderRadius: '4px',
                                                            background: 'linear-gradient(180deg, #be123c 0%, #f43f5e 100%)',
                                                            flexShrink: 0,
                                                            marginTop: '2px'
                                                        }}
                                                    />
                                                    <div>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                                                            <h4 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>
                                                                12. All-Inclusive Event Packages
                                                            </h4>
                                                            <span
                                                                style={{
                                                                    padding: '3px 10px',
                                                                    borderRadius: '9999px',
                                                                    background: '#fef3c7',
                                                                    color: '#b45309',
                                                                    border: '1px solid #fde68a',
                                                                    fontSize: '0.68rem',
                                                                    fontWeight: 700,
                                                                    letterSpacing: '0.03em'
                                                                }}
                                                            >
                                                                TURNKEY BUNDLES
                                                            </span>
                                                        </div>
                                                        <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b' }}>
                                                            Create turnkey bundles combining Hall + Food + Decor + AV at an attractive discounted package rate.
                                                        </p>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={addEventPackage}
                                                    style={{
                                                        padding: '10px 20px',
                                                        borderRadius: '9999px',
                                                        border: 'none',
                                                        background: 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)',
                                                        color: '#ffffff',
                                                        fontSize: '0.8rem',
                                                        fontWeight: 700,
                                                        cursor: 'pointer',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '6px',
                                                        boxShadow: '0 4px 14px rgba(190, 18, 60, 0.25)'
                                                    }}
                                                >
                                                    + Add Event Package
                                                </button>
                                            </div>

                                            {(!currentHall.eventPackages || currentHall.eventPackages.length === 0) ? (
                                                <div
                                                    style={{
                                                        padding: '32px 24px',
                                                        borderRadius: '16px',
                                                        background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
                                                        border: '1.5px dashed #cbd5e1',
                                                        textAlign: 'center',
                                                        color: '#64748b',
                                                        fontSize: '0.86rem'
                                                    }}
                                                >
                                                    <div style={{ fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                                                        No event packages configured yet
                                                    </div>
                                                    <div>
                                                        Click <strong>+ Add Event Package</strong> above to bundle your hall, catering, and decor into one offer.
                                                    </div>
                                                </div>
                                            ) : (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                                    {currentHall.eventPackages.map((pkg, idx) => {
                                                        const price = Number(pkg.price) || 0;
                                                        const orig = Number(pkg.originalPrice) || 0;
                                                        const savings = orig > price ? orig - price : 0;
                                                        const savingsPct = orig > price ? Math.round((savings / orig) * 100) : 0;
                                                        const pkgFieldStyle = {
                                                            width: '100%',
                                                            height: '42px',
                                                            padding: '0 14px',
                                                            borderRadius: '10px',
                                                            border: '1.5px solid #cbd5e1',
                                                            background: '#ffffff',
                                                            fontSize: '0.88rem',
                                                            color: '#0f172a',
                                                            boxSizing: 'border-box',
                                                            outline: 'none'
                                                        };
                                                        const pkgLabelStyle = {
                                                            display: 'block',
                                                            fontSize: '0.76rem',
                                                            fontWeight: 700,
                                                            color: '#334155',
                                                            marginBottom: '6px'
                                                        };

                                                        return (
                                                            <div
                                                                key={idx}
                                                                style={{
                                                                    borderRadius: '16px',
                                                                    border: '1.5px solid #e2e8f0',
                                                                    background: '#ffffff',
                                                                    overflow: 'hidden',
                                                                    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)'
                                                                }}
                                                            >
                                                                {/* Card Top Bar */}
                                                                <div
                                                                    style={{
                                                                        background: '#f8fafc',
                                                                        padding: '12px 20px',
                                                                        borderBottom: '1px solid #e2e8f0',
                                                                        display: 'flex',
                                                                        justifyContent: 'space-between',
                                                                        alignItems: 'center',
                                                                        flexWrap: 'wrap',
                                                                        gap: '10px'
                                                                    }}
                                                                >
                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                                                        <span
                                                                            style={{
                                                                                padding: '4px 10px',
                                                                                borderRadius: '8px',
                                                                                background: '#0f172a',
                                                                                color: '#ffffff',
                                                                                fontSize: '0.72rem',
                                                                                fontWeight: 800
                                                                            }}
                                                                        >
                                                                            Package #{idx + 1}
                                                                        </span>
                                                                        <span style={{ fontWeight: 800, fontSize: '0.94rem', color: '#0f172a' }}>
                                                                            {pkg.packageName || `Event Package #${idx + 1}`}
                                                                        </span>
                                                                        <span
                                                                            style={{
                                                                                padding: '3px 10px',
                                                                                borderRadius: '9999px',
                                                                                background: '#fef3c7',
                                                                                color: '#b45309',
                                                                                border: '1px solid #fde68a',
                                                                                fontSize: '0.7rem',
                                                                                fontWeight: 700
                                                                            }}
                                                                        >
                                                                            {pkg.tier || 'Gold'} Tier
                                                                        </span>
                                                                        {savings > 0 && (
                                                                            <span
                                                                                style={{
                                                                                    padding: '3px 10px',
                                                                                    borderRadius: '9999px',
                                                                                    background: '#ecfdf5',
                                                                                    color: '#047857',
                                                                                    border: '1px solid #a7f3d0',
                                                                                    fontSize: '0.7rem',
                                                                                    fontWeight: 700
                                                                                }}
                                                                            >
                                                                                Save ₹{savings.toLocaleString('en-IN')} ({savingsPct}% OFF)
                                                                            </span>
                                                                        )}
                                                                    </div>

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => removeEventPackage(idx)}
                                                                        title="Remove Package"
                                                                        style={{
                                                                            padding: '6px 14px',
                                                                            borderRadius: '9999px',
                                                                            border: '1px solid #fecaca',
                                                                            background: '#fff1f2',
                                                                            color: '#be123c',
                                                                            fontSize: '0.74rem',
                                                                            fontWeight: 700,
                                                                            cursor: 'pointer',
                                                                            display: 'inline-flex',
                                                                            alignItems: 'center',
                                                                            gap: '6px'
                                                                        }}
                                                                    >
                                                                        <FaTrash size={11} /> Remove Package
                                                                    </button>
                                                                </div>

                                                                {/* Card Body */}
                                                                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                                                    {/* Row 1: Package Name, Tier, Event Type */}
                                                                    <div className="row g-3">
                                                                        <div className="col-12 col-md-5">
                                                                            <label style={pkgLabelStyle}>Package Name *</label>
                                                                            <input
                                                                                type="text"
                                                                                style={pkgFieldStyle}
                                                                                placeholder="e.g. Royal Wedding Grandeur"
                                                                                value={pkg.packageName || ''}
                                                                                onChange={(e) => handleEventPackageChange(idx, 'packageName', e.target.value)}
                                                                                required
                                                                            />
                                                                        </div>
                                                                        <div className="col-12 col-sm-6 col-md-3">
                                                                            <label style={pkgLabelStyle}>Package Tier</label>
                                                                            <select
                                                                                style={pkgFieldStyle}
                                                                                value={pkg.tier || 'Gold'}
                                                                                onChange={(e) => handleEventPackageChange(idx, 'tier', e.target.value)}
                                                                            >
                                                                                <option value="Silver">Silver</option>
                                                                                <option value="Gold">Gold</option>
                                                                                <option value="Platinum">Platinum</option>
                                                                                <option value="Custom">Custom</option>
                                                                            </select>
                                                                        </div>
                                                                        <div className="col-12 col-sm-6 col-md-4">
                                                                            <label style={pkgLabelStyle}>Event Type</label>
                                                                            <select
                                                                                style={pkgFieldStyle}
                                                                                value={pkg.eventType || 'Wedding & Reception'}
                                                                                onChange={(e) => handleEventPackageChange(idx, 'eventType', e.target.value)}
                                                                            >
                                                                                <option value="Wedding & Reception">Wedding &amp; Reception</option>
                                                                                <option value="Reception Special">Reception Special</option>
                                                                                <option value="Birthday & Anniversary">Birthday &amp; Anniversary</option>
                                                                                <option value="Corporate Offsite">Corporate Offsite</option>
                                                                                <option value="Social Gathering">Social Gathering</option>
                                                                            </select>
                                                                        </div>
                                                                    </div>

                                                                    {/* Row 2: Price, Original Value, Guests, Badge */}
                                                                    <div className="row g-3">
                                                                        <div className="col-12 col-sm-6 col-lg-3">
                                                                            <label style={pkgLabelStyle}>Bundled Price (₹) *</label>
                                                                            <input
                                                                                type="number"
                                                                                className="hide-spinners"
                                                                                style={{ ...pkgFieldStyle, fontWeight: 700 }}
                                                                                placeholder="e.g. 195000"
                                                                                value={pkg.price || ''}
                                                                                onChange={(e) => handleEventPackageChange(idx, 'price', e.target.value)}
                                                                                required
                                                                            />
                                                                        </div>
                                                                        <div className="col-12 col-sm-6 col-lg-3">
                                                                            <label style={pkgLabelStyle}>Itemized Value (₹)</label>
                                                                            <input
                                                                                type="number"
                                                                                className="hide-spinners"
                                                                                style={pkgFieldStyle}
                                                                                placeholder="e.g. 245000"
                                                                                value={pkg.originalPrice || ''}
                                                                                onChange={(e) => handleEventPackageChange(idx, 'originalPrice', e.target.value)}
                                                                            />
                                                                        </div>
                                                                        <div className="col-12 col-sm-6 col-lg-3">
                                                                            <label style={pkgLabelStyle}>Guests Included</label>
                                                                            <input
                                                                                type="number"
                                                                                className="hide-spinners"
                                                                                style={pkgFieldStyle}
                                                                                placeholder="e.g. 300"
                                                                                value={pkg.guestCount || 300}
                                                                                onChange={(e) => handleEventPackageChange(idx, 'guestCount', e.target.value)}
                                                                            />
                                                                        </div>
                                                                        <div className="col-12 col-sm-6 col-lg-3">
                                                                            <label style={pkgLabelStyle}>Promotional Ribbon</label>
                                                                            <select
                                                                                style={pkgFieldStyle}
                                                                                value={pkg.badge || 'Most Popular'}
                                                                                onChange={(e) => handleEventPackageChange(idx, 'badge', e.target.value)}
                                                                            >
                                                                                <option value="Most Popular">Most Popular</option>
                                                                                <option value="Best Value">Best Value</option>
                                                                                <option value="Luxury Pick">Luxury Pick</option>
                                                                                <option value="Special Offer">Special Offer</option>
                                                                            </select>
                                                                        </div>
                                                                    </div>

                                                                    {/* Row 3: Included Deliverables */}
                                                                    <div>
                                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap', gap: '6px' }}>
                                                                            <label style={{ ...pkgLabelStyle, marginBottom: 0 }}>
                                                                                Included Deliverables (One per line)
                                                                            </label>
                                                                            <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                                                                Press Enter to add new deliverable
                                                                            </span>
                                                                        </div>
                                                                        <textarea
                                                                            rows={5}
                                                                            placeholder="Full-Day AC Grand Hall Access&#10;Deluxe 3-Course Buffet Lunch&#10;Floral Stage & Mandap Decor&#10;DJ Sound System & Wireless Mics&#10;2 AC Bride/Groom Dressing Suites"
                                                                            value={pkg.inclusionsText || ''}
                                                                            onChange={(e) => handleEventPackageChange(idx, 'inclusionsText', e.target.value)}
                                                                            style={{
                                                                                width: '100%',
                                                                                minHeight: '132px',
                                                                                padding: '12px 14px',
                                                                                borderRadius: '10px',
                                                                                border: '1.5px solid #cbd5e1',
                                                                                background: '#ffffff',
                                                                                fontSize: '0.86rem',
                                                                                lineHeight: 1.55,
                                                                                color: '#0f172a',
                                                                                boxSizing: 'border-box',
                                                                                outline: 'none',
                                                                                resize: 'vertical'
                                                                            }}
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* 12B. Corporate Per-Delegate Day Packages (Executive Pure Inline CSS) */}
                                    <div className="col-12 col-xl-10 mx-auto">
                                        <div
                                            style={{
                                                background: '#ffffff',
                                                borderRadius: '20px',
                                                padding: '28px',
                                                boxShadow: '0 10px 30px -5px rgba(15, 23, 42, 0.06)',
                                                border: '1.5px solid #e2e8f0'
                                            }}
                                        >
                                            {/* Header */}
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    flexWrap: 'wrap',
                                                    gap: '14px',
                                                    paddingBottom: '18px',
                                                    marginBottom: '20px',
                                                    borderBottom: '1.5px solid #f1f5f9'
                                                }}
                                            >
                                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                                                    <div
                                                        style={{
                                                            width: '4px',
                                                            height: '40px',
                                                            borderRadius: '4px',
                                                            background: 'linear-gradient(180deg, #be123c 0%, #f43f5e 100%)',
                                                            flexShrink: 0,
                                                            marginTop: '2px'
                                                        }}
                                                    />
                                                    <div>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                                                            <h4 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>
                                                                12B. Per-Delegate Day Packages (Corporate Offsites)
                                                            </h4>
                                                            <span
                                                                style={{
                                                                    padding: '3px 10px',
                                                                    borderRadius: '9999px',
                                                                    background: '#eff6ff',
                                                                    color: '#1d4ed8',
                                                                    border: '1px solid #bfdbfe',
                                                                    fontSize: '0.68rem',
                                                                    fontWeight: 700,
                                                                    letterSpacing: '0.03em'
                                                                }}
                                                            >
                                                                B2B / CORPORATE
                                                            </span>
                                                        </div>
                                                        <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b' }}>
                                                            Configure Half-Day and Full-Day per-person rates for corporate meetings, workshops, and team offsites.
                                                        </p>
                                                    </div>
                                                </div>

                                                {(() => {
                                                    const corpPkgs = currentHall.corporateDayPackages || [];
                                                    const hasFullDay = corpPkgs.some(p => (p.durationType || 'Full-Day') === 'Full-Day');
                                                    const hasHalfDay = corpPkgs.some(p => p.durationType === 'Half-Day');
                                                    const isLimitReached = hasFullDay && hasHalfDay;
                                                    return (
                                                        <button
                                                            type="button"
                                                            onClick={addCorporateDayPackage}
                                                            disabled={isLimitReached}
                                                            title={isLimitReached ? 'Maximum 1 Half-Day and 1 Full-Day package allowed' : 'Add a corporate day package'}
                                                            style={{
                                                                padding: '10px 20px',
                                                                borderRadius: '9999px',
                                                                border: 'none',
                                                                background: isLimitReached
                                                                    ? '#cbd5e1'
                                                                    : 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)',
                                                                color: isLimitReached ? '#64748b' : '#ffffff',
                                                                fontSize: '0.8rem',
                                                                fontWeight: 700,
                                                                cursor: isLimitReached ? 'not-allowed' : 'pointer',
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                gap: '6px',
                                                                boxShadow: isLimitReached ? 'none' : '0 4px 14px rgba(190, 18, 60, 0.25)'
                                                            }}
                                                        >
                                                            {isLimitReached ? 'Max Packages Added (4h & 8h)' : '+ Add Corporate Day Package'}
                                                        </button>
                                                    );
                                                })()}
                                            </div>

                                            {(currentHall.corporateDayPackages || []).length === 0 ? (
                                                <div
                                                    style={{
                                                        padding: '32px 24px',
                                                        borderRadius: '16px',
                                                        background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
                                                        border: '1.5px dashed #cbd5e1',
                                                        textAlign: 'center',
                                                        color: '#64748b',
                                                        fontSize: '0.86rem'
                                                    }}
                                                >
                                                    <div style={{ fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                                                        No corporate per-delegate packages configured yet
                                                    </div>
                                                    <div>
                                                        Click <strong>+ Add Corporate Day Package</strong> above to set Half-Day (4h) or Full-Day (8h) per-person pricing.
                                                    </div>
                                                </div>
                                            ) : (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                                    {(currentHall.corporateDayPackages || []).map((pkg, idx) => (
                                                        <div
                                                            key={idx}
                                                            style={{
                                                                borderRadius: '16px',
                                                                border: '1.5px solid #e2e8f0',
                                                                background: '#ffffff',
                                                                overflow: 'hidden',
                                                                boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)'
                                                            }}
                                                        >
                                                            {/* Card Top Bar */}
                                                            <div
                                                                style={{
                                                                    background: '#f8fafc',
                                                                    padding: '12px 20px',
                                                                    borderBottom: '1px solid #e2e8f0',
                                                                    display: 'flex',
                                                                    justifyContent: 'space-between',
                                                                    alignItems: 'center',
                                                                    flexWrap: 'wrap',
                                                                    gap: '10px'
                                                                }}
                                                            >
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                                    <span
                                                                        style={{
                                                                            padding: '4px 10px',
                                                                            borderRadius: '8px',
                                                                            background: '#0f172a',
                                                                            color: '#ffffff',
                                                                            fontSize: '0.72rem',
                                                                            fontWeight: 800
                                                                        }}
                                                                    >
                                                                        #{idx + 1}
                                                                    </span>
                                                                    <span style={{ fontWeight: 800, fontSize: '0.94rem', color: '#0f172a' }}>
                                                                        {pkg.packageName || `Corporate Day Package #${idx + 1}`}
                                                                    </span>
                                                                    <span
                                                                        style={{
                                                                            padding: '3px 10px',
                                                                            borderRadius: '9999px',
                                                                            background: pkg.durationType === 'Half-Day' ? '#fef3c7' : '#dcfce7',
                                                                            color: pkg.durationType === 'Half-Day' ? '#92400e' : '#166534',
                                                                            fontSize: '0.7rem',
                                                                            fontWeight: 700
                                                                        }}
                                                                    >
                                                                        {pkg.durationType || 'Full-Day'}
                                                                    </span>
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => removeCorporateDayPackage(idx)}
                                                                    style={{
                                                                        padding: '6px 14px',
                                                                        borderRadius: '9999px',
                                                                        border: '1px solid #fecaca',
                                                                        background: '#fff1f2',
                                                                        color: '#be123c',
                                                                        fontSize: '0.74rem',
                                                                        fontWeight: 700,
                                                                        cursor: 'pointer'
                                                                    }}
                                                                >
                                                                    Remove Package
                                                                </button>
                                                            </div>

                                                            {/* Card Body (Balanced Rows - Zero Orphan Inputs) */}
                                                            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                                                {/* Row 1: Title & Duration Type */}
                                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                                                                    <div>
                                                                        <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                                                                            Package Title *
                                                                        </label>
                                                                        <input
                                                                            type="text"
                                                                            placeholder="e.g., Executive Full-Day Offsite"
                                                                            value={pkg.packageName || ''}
                                                                            onChange={(e) => handleCorporateDayPackageChange(idx, 'packageName', e.target.value)}
                                                                            style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', background: '#ffffff', fontSize: '0.88rem', color: '#0f172a', boxSizing: 'border-box', outline: 'none' }}
                                                                        />
                                                                    </div>
                                                                    <div>
                                                                        <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                                                                            Duration Type
                                                                        </label>
                                                                        <select
                                                                            value={pkg.durationType || 'Full-Day'}
                                                                            onChange={(e) => handleCorporateDayPackageChange(idx, 'durationType', e.target.value)}
                                                                            style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', background: '#ffffff', fontSize: '0.88rem', color: '#0f172a', boxSizing: 'border-box', outline: 'none' }}
                                                                        >
                                                                            <option
                                                                                value="Half-Day"
                                                                                disabled={(currentHall.corporateDayPackages || []).some((other, i) => i !== idx && (other.durationType || 'Full-Day') === 'Half-Day')}
                                                                            >
                                                                                Half-Day (4 Hours){(currentHall.corporateDayPackages || []).some((other, i) => i !== idx && (other.durationType || 'Full-Day') === 'Half-Day') ? ' (Already Added)' : ''}
                                                                            </option>
                                                                            <option
                                                                                value="Full-Day"
                                                                                disabled={(currentHall.corporateDayPackages || []).some((other, i) => i !== idx && (other.durationType || 'Full-Day') === 'Full-Day')}
                                                                            >
                                                                                Full-Day (8 Hours){(currentHall.corporateDayPackages || []).some((other, i) => i !== idx && (other.durationType || 'Full-Day') === 'Full-Day') ? ' (Already Added)' : ''}
                                                                            </option>
                                                                        </select>
                                                                    </div>
                                                                </div>

                                                                {/* Row 2: Rate Per Delegate + Min + Max (3 Balanced Columns) */}
                                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px' }}>
                                                                    <div>
                                                                        <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                                                                            Rate Per Delegate (₹) *
                                                                        </label>
                                                                        <input
                                                                            type="number"
                                                                            placeholder="e.g., 1499"
                                                                            value={pkg.pricePerDelegate || ''}
                                                                            onChange={(e) => handleCorporateDayPackageChange(idx, 'pricePerDelegate', e.target.value)}
                                                                            style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', background: '#ffffff', fontSize: '0.88rem', fontWeight: 700, color: '#0f172a', boxSizing: 'border-box', outline: 'none' }}
                                                                        />
                                                                    </div>
                                                                    <div>
                                                                        <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                                                                            Min Delegates
                                                                        </label>
                                                                        <input
                                                                            type="number"
                                                                            value={pkg.minDelegates || 15}
                                                                            onChange={(e) => handleCorporateDayPackageChange(idx, 'minDelegates', e.target.value)}
                                                                            style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', background: '#ffffff', fontSize: '0.88rem', color: '#0f172a', boxSizing: 'border-box', outline: 'none' }}
                                                                        />
                                                                    </div>
                                                                    <div>
                                                                        <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                                                                            Max Delegates
                                                                        </label>
                                                                        <input
                                                                            type="number"
                                                                            value={pkg.maxDelegates || 200}
                                                                            onChange={(e) => handleCorporateDayPackageChange(idx, 'maxDelegates', e.target.value)}
                                                                            style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', background: '#ffffff', fontSize: '0.88rem', color: '#0f172a', boxSizing: 'border-box', outline: 'none' }}
                                                                        />
                                                                    </div>
                                                                </div>

                                                                {/* Row 3: Weekday Restriction Pill */}
                                                                <label
                                                                    htmlFor={`weekdaysOnly-${idx}`}
                                                                    style={{
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'space-between',
                                                                        gap: '12px',
                                                                        padding: '12px 16px',
                                                                        borderRadius: '12px',
                                                                        background: pkg.weekdaysOnly ? '#fff1f2' : '#f8fafc',
                                                                        border: pkg.weekdaysOnly ? '1.5px solid #fecdd3' : '1px solid #e2e8f0',
                                                                        cursor: 'pointer'
                                                                    }}
                                                                >
                                                                    <div>
                                                                        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
                                                                            Available on Weekdays (Mon–Fri) Only
                                                                        </div>
                                                                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                                                            Reserve weekends for high-value weddings while filling Mon–Fri corporate bookings
                                                                        </div>
                                                                    </div>
                                                                    <input
                                                                        type="checkbox"
                                                                        id={`weekdaysOnly-${idx}`}
                                                                        checked={Boolean(pkg.weekdaysOnly)}
                                                                        onChange={(e) => handleCorporateDayPackageChange(idx, 'weekdaysOnly', e.target.checked)}
                                                                        style={{ width: '18px', height: '18px', accentColor: '#be123c', cursor: 'pointer', flexShrink: 0 }}
                                                                    />
                                                                </label>

                                                                {/* Row 4: Inclusions */}
                                                                <div>
                                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                                                        <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#334155', margin: 0 }}>
                                                                            Included Corporate Perks (One per line)
                                                                        </label>
                                                                        <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                                                            Press Enter to add another item
                                                                        </span>
                                                                    </div>
                                                                    <textarea
                                                                        rows={5}
                                                                        value={pkg.inclusionsText || ''}
                                                                        onChange={(e) => handleCorporateDayPackageChange(idx, 'inclusionsText', e.target.value)}
                                                                        style={{
                                                                            width: '100%',
                                                                            padding: '12px 14px',
                                                                            borderRadius: '12px',
                                                                            border: '1.5px solid #cbd5e1',
                                                                            background: '#ffffff',
                                                                            fontSize: '0.84rem',
                                                                            lineHeight: 1.6,
                                                                            color: '#0f172a',
                                                                            boxSizing: 'border-box',
                                                                            outline: 'none'
                                                                        }}
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* 13. Terms (No checkbox mandatory) */}
                                    <div className="col-12 col-xl-10 mx-auto">
                                        <div className="card border-0 shadow-sm rounded-4 p-4">
                                            <h4 style={sectionTitleStyle}>13. Terms & Conditions</h4>
                                            <div className="row g-3">
                                                <div className="col-12">
                                                    <label className="form-label fw-bold small text-secondary">Terms & Conditions <span className="text-danger">*</span></label>
                                                    <textarea className="form-control" style={inputStyle} rows="4" name="terms" value={currentHall.terms} onChange={handleFormChange} required placeholder="Enter your terms and conditions here..."></textarea>
                                                </div>

                                            </div>
                                        </div>
                                    </div>
                                    <div className="col-12 col-xl-10 mx-auto text-center mt-5">
                                        <button
                                            type="button"
                                            className="btn btn-danger px-5 py-3 rounded-pill fw-bold shadow-sm"
                                            style={{ minWidth: '200px', fontSize: '1.1rem' }}
                                            onClick={handleSave}
                                            disabled={loading}
                                        >
                                            {loading ? 'Saving...' : <><FaSave className="me-2" /> Save Profile</>}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}
                </div>
            )}


            {/* Delete Confirmation Modal */}
            {
                showDeleteModal && (
                    <>
                        <div className="modal-backdrop fade show"></div>
                        <div className="modal fade show d-block" tabIndex="-1" role="dialog">
                            <div className="modal-dialog modal-dialog-centered">
                                <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
                                    <div className="modal-header border-bottom-0 p-4">
                                        <h5 className="modal-title fw-bold text-danger">Delete Mahal?</h5>
                                        <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
                                    </div>
                                    <div className="modal-body p-4 pt-0 text-center">
                                        <div className="mb-3">
                                            <span className="bg-danger bg-opacity-10 text-danger rounded-circle p-3 d-inline-flex align-items-center justify-content-center" style={{ width: '60px', height: '60px' }}>
                                                <FaTrash size={24} />
                                            </span>
                                        </div>
                                        <h5 className="mb-2 fw-bold text-dark">{mahalToDelete?.name}</h5>
                                        <p className="text-secondary mb-0">
                                            Are you sure you want to delete this Mahal? This action cannot be undone.
                                        </p>
                                    </div>
                                    <div className="modal-footer border-top-0 p-3 bg-light d-flex justify-content-center gap-2">
                                        <button type="button" className="btn btn-light rounded-pill px-4 fw-bold shadow-sm" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                                        <button type="button" className="btn btn-danger rounded-pill px-4 fw-bold shadow-sm" onClick={confirmDelete}>Delete Mahal</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )
            }

            {/* Premium Upgrade Modal */}
            {
                showPremiumModal && (
                    <>
                        <div className="modal-backdrop fade show"></div>
                        <div className="modal fade show d-block" tabIndex="-1" role="dialog" style={{ zIndex: 1055 }}>
                            <div className="modal-dialog modal-dialog-centered">
                                <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden position-relative">
                                    <div className="position-absolute top-0 start-0 w-100 bg-warning" style={{ height: '6px' }}></div>
                                    <div className="modal-header border-bottom-0 p-4 pb-0 justify-content-end">
                                        <button type="button" className="btn-close" onClick={() => setShowPremiumModal(false)}></button>
                                    </div>
                                    <div className="modal-body p-4 pt-0 text-center">
                                        <div className="mb-4">
                                            <div className="d-inline-flex align-items-center justify-content-center bg-warning bg-opacity-10 text-warning rounded-circle p-4 mb-3" style={{ width: '80px', height: '80px', boxShadow: '0 0 20px rgba(255, 193, 7, 0.4)' }}>
                                                <FaCrown size={40} />
                                            </div>
                                            <h3 className="fw-bold text-dark mb-2">Upgrade to Premium</h3>
                                            <p className="text-secondary px-3" style={{ fontSize: '1rem', lineHeight: '1.6' }}>
                                                You've reached the limit of <strong>2 Mahals</strong> on your Standard Plan. Unlock unlimited Mahals and premium features to grow your business!
                                            </p>
                                        </div>
                                        
                                        <div className="bg-light rounded-4 p-3 mb-4 text-start">
                                            <h6 className="fw-bold mb-3 text-dark"><FaCheckCircle className="text-success me-2"/> Premium Benefits</h6>
                                            <ul className="list-unstyled mb-0 small text-secondary">
                                                <li className="mb-2"><FaCheckCircle className="text-success me-2"/> Unlimited Mahal Listings</li>
                                                <li className="mb-2"><FaCheckCircle className="text-success me-2"/> Priority Search Placement</li>
                                                <li className="mb-2"><FaCheckCircle className="text-success me-2"/> Advanced Analytics Dashboard</li>
                                                <li><FaCheckCircle className="text-success me-2"/> Dedicated Support</li>
                                            </ul>
                                        </div>

                                        <button 
                                            className="btn btn-warning w-100 rounded-pill py-3 fw-bold text-dark mb-2 shadow" 
                                            style={{ fontSize: '1.1rem', background: 'linear-gradient(45deg, #ffc107, #ffeb3b)', border: 'none' }}
                                            onClick={() => {
                                                setShowPremiumModal(false);
                                                setShowPaymentModal(true);
                                            }}
                                        >
                                            <FaCrown className="me-2" /> View Premium Plans
                                        </button>
                                        <button 
                                            className="btn btn-light w-100 rounded-pill py-2 fw-bold text-secondary" 
                                            onClick={() => setShowPremiumModal(false)}
                                        >
                                            Maybe Later
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )
            }

            {/* Payment Modal */}
            {
                showPaymentModal && (
                    <>
                        <div className="modal-backdrop fade show"></div>
                        <div className="modal fade show d-block" tabIndex="-1" role="dialog" style={{ zIndex: 1055 }}>
                            <div className="modal-dialog modal-dialog-centered">
                                <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden position-relative">
                                    <div className="position-absolute top-0 start-0 w-100 bg-success" style={{ height: '6px' }}></div>
                                    <div className="modal-header border-bottom-0 p-4 pb-0 justify-content-between align-items-center">
                                        <h5 className="modal-title fw-bold text-dark m-0"><FaRupeeSign className="text-success me-2"/> Secure Checkout</h5>
                                        <button type="button" className="btn-close" onClick={() => !isProcessingPayment && setShowPaymentModal(false)}></button>
                                    </div>
                                    <div className="modal-body p-4 pt-3 text-center">
                                        <div className="bg-light border border-success border-opacity-25 rounded-4 p-4 mb-4 text-center">
                                            <h6 className="fw-bold text-secondary mb-1">Selected Plan</h6>
                                            <h3 className="fw-bold text-dark mb-3"><FaCrown className="text-warning me-2"/>Premium</h3>
                                            
                                            <div className="d-flex justify-content-between align-items-center border-top border-bottom py-3 mb-3 text-start">
                                                <div>
                                                    <div className="fw-bold text-dark">Annual Subscription</div>
                                                    <div className="small text-secondary">Unlimited listings & premium support</div>
                                                </div>
                                                <div className="fw-bold text-dark" style={{ fontSize: '1.2rem' }}>₹{premiumPrice.toLocaleString('en-IN')}</div>
                                            </div>
                                            
                                            <div className="d-flex justify-content-between align-items-center fw-bold text-success" style={{ fontSize: '1.1rem' }}>
                                                <div>Total Amount to Pay</div>
                                                <div>₹{premiumPrice.toLocaleString('en-IN')}</div>
                                            </div>
                                        </div>

                                        <button 
                                            className="btn btn-success w-100 rounded-pill py-3 fw-bold text-white mb-3 shadow d-flex align-items-center justify-content-center" 
                                            style={{ fontSize: '1.1rem' }}
                                            onClick={handleUpgradePlan}
                                            disabled={isProcessingPayment}
                                        >
                                            {isProcessingPayment ? (
                                                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                            ) : (
                                                <FaRupeeSign className="me-1" />
                                            )}
                                            {isProcessingPayment ? 'Processing Payment...' : 'Proceed to Payment'}
                                        </button>
                                        
                                        <div className="small text-secondary">
                                            <FaCheckCircle className="text-success me-1"/> 100% Secure & Encrypted Payment
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )
            }
        </div >
    );
};

export default MahalProfile;
