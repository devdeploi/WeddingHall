import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { 
    FiRotateCw, FiZoomIn, FiZoomOut, FiMaximize2, FiMinimize2, 
    FiCompass, FiArrowLeft, FiArrowRight, FiArrowUp, FiArrowDown,
    FiRefreshCw, FiExternalLink
} from 'react-icons/fi';
import { FaCube } from 'react-icons/fa';
import { API_URL } from '../utils/function';

// Helpers to detect Google Maps URLs and extract interactive 360 Street View embed URLs
const isGoogleMaps = (url) => {
    if (!url) return false;
    return /maps\.app\.goo\.gl|goo\.gl\/maps|google\.[a-z.]+\/maps|maps\.google\.[a-z.]+/i.test(url);
};

const isGoogleMapsEmbedUrl = (url) => {
    if (!url) return false;
    return /google\.[a-z.]+\/maps\/embed|maps\.google\.[a-z.]+\/maps\?.*output=(?:embed|svembed)/i.test(url);
};

const buildDirectGoogleEmbedUrl = (url) => {
    if (!url) return null;
    if (isGoogleMapsEmbedUrl(url)) return url;

    const panoidMatch = url.match(/panoid(?:%3D|=)([a-zA-Z0-9_-]+)/i) || url.match(/!1s([a-zA-Z0-9_-]{15,})!2e/);
    const coordMatch = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:,[^/]*)?/i)
        || url.match(/[?&](?:q|ll|cbll)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i);
    const yawMatch = url.match(/,(\d+(?:\.\d+)?)h(?:,|$|\/)/i);

    const panoid = panoidMatch ? panoidMatch[1] : null;
    const lat = coordMatch ? coordMatch[1] : null;
    const lng = coordMatch ? coordMatch[2] : null;
    const yaw = yawMatch ? yawMatch[1] : '0';

    if (panoid && lat && lng) {
        return `https://www.google.com/maps/embed?pb=!4v1700000000000!6m8!1m7!1s${panoid}!2m2!1d${lat}!2d${lng}!3f${yaw}!4f0!5f0.75`;
    }
    if (lat && lng) {
        return `https://maps.google.com/maps?q=${lat},${lng}&z=18&output=embed`;
    }
    return null;
};

const getGoogleMapsExternalUrl = (url) => {
    if (!url) return '';
    if (!/\/maps\/embed/i.test(url)) return url;
    const pbMatch = url.match(/!1s([a-zA-Z0-9_-]+).*?!1d(-?\d+(?:\.\d+)?)!2d(-?\d+(?:\.\d+)?)/i);
    if (pbMatch) {
        return `https://www.google.com/maps/@?api=1&map_action=pano&pano=${pbMatch[1]}&viewpoint=${pbMatch[2]},${pbMatch[3]}`;
    }
    const coordMatch = url.match(/[?&]q=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i);
    if (coordMatch) {
        return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${coordMatch[1]},${coordMatch[2]}`;
    }
    return url;
};

// URL formatter to convert third-party embeds (Google Maps, Matterport, Kuula, YouTube)
const getCleanEmbedUrl = (rawUrl) => {
    if (!rawUrl) return '';
    let url = rawUrl.trim();

    // If user pasted an HTML embed code: <iframe src="..." ...>
    if (url.includes('<iframe')) {
        const match = url.match(/src=["'](.*?)["']/i);
        if (match && match[1]) {
            url = match[1];
        }
    }

    // YouTube convert watch/short link to embed
    if (url.includes('youtube.com/watch?v=')) {
        const videoId = url.split('v=')[1]?.split('&')[0];
        if (videoId) return `https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0`;
    }
    if (url.includes('youtu.be/')) {
        const videoId = url.split('youtu.be/')[1]?.split('?')[0];
        if (videoId) return `https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0`;
    }

    return url;
};

const resolveImageUrl = (img) => {
    if (!img) return null;
    if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('blob:') || img.startsWith('data:')) {
        return img;
    }
    const clean = img.replace(/^\//, '');
    const baseUrl = API_URL.replace('/api', '');
    return `${baseUrl}/${clean}`;
};

const VirtualTour360Viewer = ({ virtualTour, venueName = "Venue" }) => {
    const containerRef = useRef(null);
    const canvasContainerRef = useRef(null);
    const [loadedPanoramaUrl, setLoadedPanoramaUrl] = useState(null);
    const [errorPanoramaUrl, setErrorPanoramaUrl] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isAutoRotate, setIsAutoRotate] = useState(true);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [fov, setFov] = useState(75);
    const [googleResolveResult, setGoogleResolveResult] = useState({ sourceUrl: '', embedUrl: null, failed: false });
    const [viewportBucket, setViewportBucket] = useState(() => {
        if (typeof window === 'undefined') return 'lg';
        return window.innerWidth < 576 ? 'xs' : window.innerWidth < 992 ? 'md' : 'lg';
    });

    // Keep fullscreen state in sync (e.g. Esc key) & re-sync embed iframe dimensions across mobile/desktop switches
    useEffect(() => {
        const handleFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
        let timerId = null;
        const handleViewportResize = () => {
            clearTimeout(timerId);
            timerId = setTimeout(() => {
                const nextBucket = window.innerWidth < 576 ? 'xs' : window.innerWidth < 992 ? 'md' : 'lg';
                setViewportBucket((prev) => (prev === nextBucket ? prev : nextBucket));
            }, 200);
        };
        document.addEventListener('fullscreenchange', handleFsChange);
        window.addEventListener('resize', handleViewportResize);
        return () => {
            clearTimeout(timerId);
            document.removeEventListener('fullscreenchange', handleFsChange);
            window.removeEventListener('resize', handleViewportResize);
        };
    }, []);

    // Three.js internal refs
    const stateRef = useRef({
        scene: null,
        camera: null,
        renderer: null,
        sphereMesh: null,
        isUserInteracting: false,
        onPointerDownPointerX: 0,
        onPointerDownPointerY: 0,
        lon: 180, // Start looking at the center of the scene, away from the wrap seam
        onPointerDownLon: 180,
        lat: 0,
        onPointerDownLat: 0,
        phi: 0,
        theta: 0,
        animationFrameId: null
    });

    const rawEmbedInput = virtualTour?.embedUrl?.trim() || '';
    const cleanedEmbedInput = getCleanEmbedUrl(rawEmbedInput);
    const isGMapLink = isGoogleMaps(cleanedEmbedInput);
    const directGoogleEmbed = isGMapLink ? buildDirectGoogleEmbedUrl(cleanedEmbedInput) : null;

    // Resolve Google Maps shortlinks / Street View URLs into a true interactive Google Embed iframe (no cropped thumbnail seams)
    useEffect(() => {
        if (!cleanedEmbedInput || !isGMapLink || directGoogleEmbed) {
            return;
        }

        let isMounted = true;
        const resolveStreetView = async () => {
            try {
                const res = await fetch(`${API_URL}/mahals/resolve-streetview?url=${encodeURIComponent(cleanedEmbedInput)}`);
                const data = await res.json();
                if (isMounted) {
                    if (data?.success && data?.embedUrl) {
                        setGoogleResolveResult({ sourceUrl: cleanedEmbedInput, embedUrl: data.embedUrl, failed: false });
                    } else {
                        setGoogleResolveResult({ sourceUrl: cleanedEmbedInput, embedUrl: null, failed: true });
                    }
                }
            } catch (err) {
                console.error("Failed to resolve Google Maps 360 tour:", err);
                if (isMounted) {
                    setGoogleResolveResult({ sourceUrl: cleanedEmbedInput, embedUrl: null, failed: true });
                }
            }
        };

        resolveStreetView();

        return () => {
            isMounted = false;
        };
    }, [cleanedEmbedInput, isGMapLink, directGoogleEmbed]);

    const resolvedGoogleEmbed = googleResolveResult.sourceUrl === cleanedEmbedInput ? googleResolveResult.embedUrl : null;
    const resolveFailed = isGMapLink && !directGoogleEmbed && googleResolveResult.sourceUrl === cleanedEmbedInput && googleResolveResult.failed;
    const isResolvingGoogle = isGMapLink && !directGoogleEmbed && Boolean(cleanedEmbedInput) && googleResolveResult.sourceUrl !== cleanedEmbedInput;

    // Ignore legacy flat Street View thumbnails so they never override interactive 360 embeds
    const rawPanorama = virtualTour?.panoramaImage;
    const isLegacyStreetViewThumb = typeof rawPanorama === 'string' && rawPanorama.includes('streetviewpixels-pa.clients6.google.com');
    const resolvedPanorama = (!isLegacyStreetViewThumb && rawPanorama) ? resolveImageUrl(rawPanorama) : null;

    // Use native iframe for uploaded/third-party embeds AND resolved Google Maps Street View embeds
    const embedUrl = isGMapLink
        ? (directGoogleEmbed || resolvedGoogleEmbed || '')
        : cleanedEmbedInput;

    // When tourType is 'embed', always prioritize the interactive embed iframe over any leftover panoramaImage
    const preferEmbed = virtualTour?.tourType === 'embed' || (!resolvedPanorama && (isGMapLink || Boolean(embedUrl)));
    const isIframeEmbed = preferEmbed && Boolean(embedUrl);
    const panoramaUrl = isIframeEmbed ? null : resolvedPanorama;
    const loading = !isIframeEmbed && (isResolvingGoogle || Boolean(panoramaUrl && loadedPanoramaUrl !== panoramaUrl && errorPanoramaUrl !== panoramaUrl));
    const loadError = !isIframeEmbed && Boolean(panoramaUrl && errorPanoramaUrl === panoramaUrl);
    const externalMapsUrl = isGMapLink ? getGoogleMapsExternalUrl(cleanedEmbedInput) : '';

    // Initialize Three.js Equirectangular Panorama
    useEffect(() => {
        if (isIframeEmbed || !panoramaUrl || !canvasContainerRef.current) {
            return;
        }

        const container = canvasContainerRef.current;
        const currentState = stateRef.current;
        const width = container.clientWidth || 800;
        const height = container.clientHeight || 520;

        // 1. Scene
        const scene = new THREE.Scene();

        // 2. Camera (inside the sphere)
        const camera = new THREE.PerspectiveCamera(75, width / height, 1, 1100);
        camera.target = new THREE.Vector3(0, 0, 0);

        // 3. Renderer
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(window.devicePixelRatio || 1);
        renderer.setSize(width, height);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;

        // Clean any old canvas
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        // 4. Geometry: Inverted Sphere for panoramic interior view
        const geometry = new THREE.SphereGeometry(500, 60, 40);
        geometry.scale(-1, 1, 1); // Invert so inside faces viewer

        // 5. Texture Loader
        const loader = new THREE.TextureLoader();
        loader.setCrossOrigin('anonymous');
        loader.load(
            panoramaUrl,
            (texture) => {
                texture.colorSpace = THREE.SRGBColorSpace;
                const material = new THREE.MeshBasicMaterial({ map: texture });
                const mesh = new THREE.Mesh(geometry, material);
                scene.add(mesh);
                currentState.sphereMesh = mesh;
                setLoadedPanoramaUrl(panoramaUrl);
            },
            undefined,
            (err) => {
                console.error("360 Panorama Texture Load Error:", err);
                setErrorPanoramaUrl(panoramaUrl);
            }
        );

        currentState.scene = scene;
        currentState.camera = camera;
        currentState.renderer = renderer;

        // 6. Animation loop
        const animate = () => {
            stateRef.current.animationFrameId = requestAnimationFrame(animate);

            if (stateRef.current.isUserInteracting === false && isAutoRotate) {
                stateRef.current.lon += 0.08; // Smooth ambient rotation
            }

            const state = stateRef.current;
            state.lat = Math.max(-85, Math.min(85, state.lat));
            state.phi = THREE.MathUtils.degToRad(90 - state.lat);
            state.theta = THREE.MathUtils.degToRad(state.lon);

            camera.target.x = 500 * Math.sin(state.phi) * Math.cos(state.theta);
            camera.target.y = 500 * Math.cos(state.phi);
            camera.target.z = 500 * Math.sin(state.phi) * Math.sin(state.theta);

            camera.lookAt(camera.target);
            renderer.render(scene, camera);
        };

        animate();

        // 7. Resize handler
        const handleResize = () => {
            if (!container || !renderer || !camera) return;
            const newWidth = container.clientWidth;
            const newHeight = container.clientHeight;
            camera.aspect = newWidth / newHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(newWidth, newHeight);
        };

        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
            if (currentState.animationFrameId) {
                cancelAnimationFrame(currentState.animationFrameId);
            }
            if (renderer && renderer.domElement) {
                renderer.dispose();
            }
            geometry.dispose();
        };
    }, [isIframeEmbed, panoramaUrl, isAutoRotate]);

    // Pointer Interaction Handlers
    const handlePointerDown = (e) => {
        stateRef.current.isUserInteracting = true;
        setIsDragging(true);
        const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
        const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;
        stateRef.current.onPointerDownPointerX = clientX;
        stateRef.current.onPointerDownPointerY = clientY;
        stateRef.current.onPointerDownLon = stateRef.current.lon;
        stateRef.current.onPointerDownLat = stateRef.current.lat;
    };

    const handlePointerMove = (e) => {
        if (!stateRef.current.isUserInteracting) return;
        const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
        const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;
        stateRef.current.lon = (stateRef.current.onPointerDownPointerX - clientX) * 0.15 + stateRef.current.onPointerDownLon;
        stateRef.current.lat = (clientY - stateRef.current.onPointerDownPointerY) * 0.15 + stateRef.current.onPointerDownLat;
    };

    const handlePointerUp = () => {
        stateRef.current.isUserInteracting = false;
        setIsDragging(false);
    };

    // Wheel Zoom handler
    const handleWheel = (e) => {
        if (!stateRef.current.camera) return;
        e.preventDefault();
        const newFov = Math.max(35, Math.min(95, stateRef.current.camera.fov + e.deltaY * 0.05));
        stateRef.current.camera.fov = newFov;
        stateRef.current.camera.updateProjectionMatrix();
        setFov(Math.round(newFov));
    };

    // Camera Navigation Buttons
    const nudgeCamera = (dLon, dLat) => {
        stateRef.current.lon += dLon;
        stateRef.current.lat = Math.max(-85, Math.min(85, stateRef.current.lat + dLat));
    };

    const zoomStep = (delta) => {
        if (!stateRef.current.camera) return;
        const newFov = Math.max(35, Math.min(95, stateRef.current.camera.fov + delta));
        stateRef.current.camera.fov = newFov;
        stateRef.current.camera.updateProjectionMatrix();
        setFov(Math.round(newFov));
    };

    const resetOrientation = () => {
        stateRef.current.lon = 180;
        stateRef.current.lat = 0;
        if (stateRef.current.camera) {
            stateRef.current.camera.fov = 75;
            stateRef.current.camera.updateProjectionMatrix();
            setFov(75);
        }
    };

    const toggleFullscreen = () => {
        const el = containerRef.current;
        if (!el) return;

        if (!document.fullscreenElement) {
            el.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
        } else {
            document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
        }
    };

    return (
        <div 
            ref={containerRef}
            className={`virtual-tour-360-container d-flex flex-column position-relative overflow-hidden rounded-4 border shadow-sm ${isFullscreen ? 'is-fullscreen' : ''}`}
            style={{ 
                background: '#090d16',
                borderColor: '#1e293b',
                userSelect: 'none'
            }}
        >
            {/* Responsive Top Toolbar Bar (prevents badge/button overlap on small screens & keeps Google Maps UI clear) */}
            <div 
                className="d-flex align-items-center justify-content-between gap-2 px-2 px-sm-3 py-2 flex-shrink-0"
                style={{ 
                    background: 'rgba(15, 23, 42, 0.96)', 
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                    zIndex: 4
                }}
            >
                <div className="d-flex align-items-center gap-2 min-w-0">
                    <span 
                        className="badge rounded-pill px-2.5 py-1 fw-bold text-white d-inline-flex align-items-center gap-1.5 text-truncate"
                        style={{ background: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255,255,255,0.14)', fontSize: '0.72rem' }}
                    >
                        <FaCube className="text-warning flex-shrink-0" size={12} />
                        <span className="d-sm-none">360° Tour</span>
                        <span className="d-none d-sm-inline">360° Interactive Walkthrough</span>
                    </span>
                    {!isIframeEmbed && (
                        <span 
                            className="d-none d-md-inline-flex badge rounded-pill px-2.5 py-1 text-white-50"
                            style={{ background: 'rgba(255, 255, 255, 0.05)', fontSize: '0.68rem' }}
                        >
                            Click &amp; Drag to explore in 360°
                        </span>
                    )}
                </div>

                <div className="d-flex align-items-center gap-1.5 flex-shrink-0">
                    {isGMapLink && externalMapsUrl && (
                        <a
                            href={externalMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm text-white rounded-pill px-2.5 px-sm-3 d-inline-flex align-items-center gap-1"
                            style={{ height: '32px', background: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255,255,255,0.15)', fontSize: '0.72rem', fontWeight: 600 }}
                            title="Open 360° Walkthrough in Google Maps"
                        >
                            <FiExternalLink size={13} />
                            <span>Maps</span>
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="btn btn-sm text-white rounded-circle d-flex align-items-center justify-content-center"
                        style={{ width: '32px', height: '32px', background: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255,255,255,0.15)' }}
                        title={isFullscreen ? "Exit Fullscreen" : "Fullscreen View"}
                    >
                        {isFullscreen ? <FiMinimize2 size={14} /> : <FiMaximize2 size={14} />}
                    </button>
                </div>
            </div>

            {/* Responsive Viewport Stage */}
            <div className="position-relative w-100 flex-grow-1" style={{ minHeight: 0, overflow: 'hidden' }}>
                {/* Mode A: Embedded Iframe (Google Maps Street View Embed / Matterport / Kuula / YouTube 360) */}
                {isIframeEmbed && embedUrl ? (
                    <iframe
                        key={`${embedUrl}-${viewportBucket}`}
                        src={embedUrl}
                        title={`360 Virtual Tour of ${venueName}`}
                        width="100%"
                        height="100%"
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            minWidth: '100%',
                            minHeight: '100%',
                            maxWidth: 'none',
                            border: 0,
                            display: 'block'
                        }}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; xr-spatial-tracking; fullscreen"
                        allowFullScreen
                        loading="lazy"
                    />
                ) : !panoramaUrl && resolveFailed ? (
                    <div className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white p-3 p-sm-4 text-center" style={{ background: '#090d16', zIndex: 10 }}>
                        <FiCompass size={36} className="text-warning mb-2 opacity-75" />
                        <h6 className="fw-bold mb-1">Open Street View Walkthrough</h6>
                        <p className="text-white-50 small mb-3" style={{ maxWidth: '420px' }}>
                            This Google Maps link could not be embedded directly. For an embedded 360° view, paste the &ldquo;Embed a map&rdquo; code from Google Maps, or launch it below.
                        </p>
                        {externalMapsUrl && (
                            <a
                                href={externalMapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-sm btn-danger rounded-pill px-4 py-2 fw-bold d-inline-flex align-items-center gap-2"
                            >
                                <FiExternalLink size={14} /> Open in Google Maps
                            </a>
                        )}
                    </div>
                ) : panoramaUrl ? (
                    /* Mode B: Three.js Interactive 3D 360° Spherical Photosphere Canvas - Stays directly in container */
                    <div 
                        ref={canvasContainerRef}
                        className="w-100 h-100 cursor-grab position-relative"
                        onMouseDown={handlePointerDown}
                        onMouseMove={handlePointerMove}
                        onMouseUp={handlePointerUp}
                        onMouseLeave={handlePointerUp}
                        onTouchStart={handlePointerDown}
                        onTouchMove={handlePointerMove}
                        onTouchEnd={handlePointerUp}
                        onWheel={handleWheel}
                        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                    />
                ) : null}

                {/* Loading Overlay */}
                {loading && !isIframeEmbed && (
                    <div className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white" style={{ background: 'rgba(9, 13, 22, 0.85)', zIndex: 10 }}>
                        <div className="spinner-border text-warning mb-2" role="status" style={{ width: '2.5rem', height: '2.5rem' }}></div>
                        <span className="small fw-semibold text-white-50">Loading 360° Spherical Photosphere...</span>
                    </div>
                )}

                {/* Error Overlay */}
                {loadError && !isIframeEmbed && (
                    <div className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white p-4 text-center" style={{ background: '#090d16', zIndex: 10 }}>
                        <FiCompass size={40} className="text-warning mb-2 opacity-50" />
                        <h6 className="fw-bold mb-1">360° Photosphere Unavailable</h6>
                        <p className="text-white-50 small mb-0" style={{ maxWidth: '400px' }}>
                            Unable to render 360° photosphere from link.
                        </p>
                    </div>
                )}

                {/* Bottom Glassmorphic Control Dock (For Panorama Canvas - In-Container Controls) */}
                {!isIframeEmbed && panoramaUrl && !loading && !loadError && (
                    <div className="position-absolute bottom-0 start-50 translate-middle-x mb-2 mb-sm-3 z-3" style={{ maxWidth: 'calc(100% - 16px)' }}>
                        <div 
                            className="d-flex align-items-center justify-content-center gap-1 gap-sm-1.5 px-2 px-sm-3 py-1.5 py-sm-2 rounded-pill shadow-lg"
                            style={{ 
                                background: 'rgba(15, 23, 42, 0.85)', 
                                backdropFilter: 'blur(16px)', 
                                border: '1px solid rgba(255,255,255,0.15)',
                                flexWrap: 'nowrap',
                                overflowX: 'auto'
                            }}
                        >
                            {/* Directional Pad */}
                            <button type="button" onClick={() => nudgeCamera(15, 0)} className="btn btn-sm btn-link text-white p-1" title="Pan Left">
                                <FiArrowLeft size={14} />
                            </button>
                            <button type="button" onClick={() => nudgeCamera(0, 10)} className="btn btn-sm btn-link text-white p-1" title="Look Up">
                                <FiArrowUp size={14} />
                            </button>
                            <button type="button" onClick={() => nudgeCamera(0, -10)} className="btn btn-sm btn-link text-white p-1" title="Look Down">
                                <FiArrowDown size={14} />
                            </button>
                            <button type="button" onClick={() => nudgeCamera(-15, 0)} className="btn btn-sm btn-link text-white p-1" title="Pan Right">
                                <FiArrowRight size={14} />
                            </button>

                            <div className="vr bg-white bg-opacity-25 my-1 mx-1" style={{ height: '16px' }} />

                            {/* Zoom Controls */}
                            <button type="button" onClick={() => zoomStep(-8)} className="btn btn-sm btn-link text-white p-1" title="Zoom In">
                                <FiZoomIn size={14} />
                            </button>
                            <span className="text-white-50 small fw-bold px-1" style={{ fontSize: '0.65rem', minWidth: '30px', textAlign: 'center' }}>
                                {Math.round(100 - (fov - 35) * 1.08)}%
                            </span>
                            <button type="button" onClick={() => zoomStep(8)} className="btn btn-sm btn-link text-white p-1" title="Zoom Out">
                                <FiZoomOut size={14} />
                            </button>

                            <div className="vr bg-white bg-opacity-25 my-1 mx-1" style={{ height: '16px' }} />

                            {/* Auto-Rotate Toggle */}
                            <button 
                                type="button" 
                                onClick={() => setIsAutoRotate(!isAutoRotate)} 
                                className={`btn btn-sm rounded-pill px-2 px-sm-2.5 py-0.5 fw-bold d-flex align-items-center gap-1 ${isAutoRotate ? 'btn-warning text-dark' : 'btn-outline-light text-white'}`}
                                style={{ fontSize: '0.68rem' }}
                                title="Toggle Auto-Rotation"
                            >
                                <FiRotateCw size={11} className={isAutoRotate ? "spin-slow" : ""} />
                                <span className="d-none d-sm-inline">{isAutoRotate ? "Auto On" : "Auto Off"}</span>
                            </button>

                            {/* Reset Orientation */}
                            <button type="button" onClick={resetOrientation} className="btn btn-sm btn-link text-white p-1" title="Reset Camera View">
                                <FiRefreshCw size={12} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <style>{`
                .virtual-tour-360-container {
                    width: 100%;
                    height: 520px;
                }
                .virtual-tour-360-container.is-fullscreen {
                    height: 100vh !important;
                }
                @media (max-width: 991.98px) {
                    .virtual-tour-360-container {
                        height: 440px;
                    }
                }
                @media (max-width: 575.98px) {
                    .virtual-tour-360-container {
                        height: 360px;
                    }
                }
                .spin-slow {
                    animation: spin-slow 12s linear infinite;
                }
                @keyframes spin-slow {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};

export default VirtualTour360Viewer;

