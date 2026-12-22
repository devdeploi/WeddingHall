import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUserCircle } from 'react-icons/fa';
import { API_URL, generateAdminLoginUrl } from '../../utils/function';

const SuperAdminHeader = () => {
    const navigate = useNavigate();
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [userProfile, setUserProfile] = useState({ name: 'Admin User', image: null, role: 'superadmin', plan: '' });
    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        const updateProfile = () => {
            const storedUser = localStorage.getItem('vendor_user');
            if (storedUser) {
                const parsed = JSON.parse(storedUser);
                setUserProfile({
                    name: parsed.fullName || parsed.name || 'Admin User',
                    image: parsed.profileImage || null,
                    role: parsed.role || 'vendor',
                    plan: parsed.plan || ''
                });
                setImgError(false); // Reset error state on new profile
            }
        };

        updateProfile();
        // Listen for storage events to update header dynamically
        window.addEventListener('storage', updateProfile);
        return () => window.removeEventListener('storage', updateProfile);
    }, []);

    const handleLogoutClick = () => {
        setShowLogoutModal(true);
    };

    const confirmLogout = () => {
        const storedUser = localStorage.getItem('vendor_user');
        const role = storedUser ? JSON.parse(storedUser).role : 'superadmin';
        
        localStorage.removeItem('vendor_user');
        setShowLogoutModal(false);
        
        if (role === 'superadmin') {
            navigate(generateAdminLoginUrl());
        } else {
            navigate('/vendor/login');
        }
    };

    const cancelLogout = () => {
        setShowLogoutModal(false);
    };

    return (
        <>
            <header className="sa-header">
                <div className="sa-header-brand">
                    <img src="/Mehfil_One.png" alt="Mehfil One Logo" style={{ width: '32px', height: '32px', objectFit: 'contain' }} />
                    <span>MEHFIL ONE</span>
                </div>
                <div className="sa-header-actions">
                    {userProfile.role !== 'superadmin' && userProfile.plan && (
                        userProfile.plan.toLowerCase() === 'premium' ? (
                            <div
                                className="d-none d-sm-inline-flex align-items-center gap-2"
                                style={{
                                    padding: '5px 12px 5px 6px',
                                    borderRadius: '9999px',
                                    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 70%, #312e81 100%)',
                                    border: '1.5px solid #f59e0b',
                                    boxShadow: '0 4px 14px -4px rgba(245, 158, 11, 0.45)',
                                    color: '#ffffff',
                                    fontSize: '0.74rem',
                                    fontWeight: 800,
                                    letterSpacing: '0.03em'
                                }}
                            >
                                <span
                                    style={{
                                        width: '22px',
                                        height: '22px',
                                        borderRadius: '50%',
                                        background: 'linear-gradient(135deg, #fde68a 0%, #f59e0b 100%)',
                                        color: '#0f172a',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '0.7rem'
                                    }}
                                >
                                    <i className="bi bi-star-fill"></i>
                                </span>
                                <span style={{ color: '#fde68a' }}>PREMIUM</span>
                            </div>
                        ) : (
                            <span
                                className="d-none d-sm-inline-flex align-items-center gap-1"
                                style={{
                                    padding: '5px 12px',
                                    borderRadius: '9999px',
                                    background: '#f1f5f9',
                                    border: '1px solid #cbd5e1',
                                    color: '#475569',
                                    fontSize: '0.72rem',
                                    fontWeight: 700
                                }}
                            >
                                {userProfile.plan}
                            </span>
                        )
                    )}
                    <div className="sa-user-profile">
                        {userProfile.image && !imgError ? (
                            <img 
                                src={userProfile.image.startsWith('http') ? userProfile.image : `${API_URL.replace('/api', '')}/${userProfile.image}`} 
                                alt="User" 
                                onError={() => setImgError(true)}
                                style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                            />
                        ) : (
                            <div className="text-white d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)' }}>
                                <FaUserCircle size={24} />
                            </div>
                        )}
                        <span className="d-none d-md-block">{userProfile.name}</span>
                    </div>
                    <button onClick={handleLogoutClick} className="sa-logout-btn-header" title="Logout">
                        <i className="bi bi-box-arrow-right"></i>
                    </button>
                </div>
            </header>

            {/* Logout Confirmation Modal */}
            {showLogoutModal && (
                <div className="sa-modal-overlay">
                    <div className="sa-modal-content">
                        <div className="sa-modal-header">
                            <i className="bi bi-exclamation-triangle-fill text-warning"></i>
                            <h3>Confirm Logout</h3>
                        </div>
                        <p>Are you sure you want to end your session?</p>
                        <div className="sa-modal-actions">
                            <button onClick={cancelLogout} className="btn sa-btn-secondary">Cancel</button>
                            <button onClick={confirmLogout} className="btn sa-btn-danger">Logout</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default SuperAdminHeader;
