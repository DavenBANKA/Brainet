import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MapPin, Navigation, Search, X, Loader2 } from 'lucide-react';
import './LocationPicker.css';

const LocationPicker = ({ isOpen, onClose, onLocationSelect }) => {
    const [currentLocation, setCurrentLocation] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isLoadingCurrent, setIsLoadingCurrent] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [recentLocations, setRecentLocations] = useState([]);

    // Charger les localisations récentes depuis le localStorage
    useEffect(() => {
        const saved = localStorage.getItem('recentLocations');
        if (saved) {
            try {
                setRecentLocations(JSON.parse(saved));
            } catch (e) {
                console.error('Erreur chargement localisations récentes:', e);
            }
        }
    }, []);

    // Obtenir la localisation actuelle
    const getCurrentLocation = async () => {
        if (!navigator.geolocation) {
            alert('La géolocalisation n\'est pas supportée par votre navigateur');
            return;
        }

        setIsLoadingCurrent(true);
        
        try {
            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 300000
                });
            });

            const { latitude, longitude } = position.coords;
            
            const location = {
                latitude: parseFloat(latitude.toFixed(6)),
                longitude: parseFloat(longitude.toFixed(6)),
                address: 'Ma position actuelle',
                type: 'current'
            };
            
            setCurrentLocation(location);
        } catch (error) {
            console.error('Erreur géolocalisation:', error);
            if (error.code === 1) {
                alert('Accès à la localisation refusé. Veuillez autoriser l\'accès dans les paramètres de votre navigateur.');
            } else if (error.code === 2) {
                alert('Position indisponible. Vérifiez votre connexion et les paramètres de localisation.');
            } else if (error.code === 3) {
                alert('Délai d\'attente dépassé pour obtenir la localisation.');
            } else {
                alert('Erreur lors de l\'obtention de la localisation.');
            }
        } finally {
            setIsLoadingCurrent(false);
        }
    };

    // Rechercher des lieux
    const searchLocations = async (query) => {
        if (!query.trim()) {
            setSearchResults([]);
            return;
        }

        setIsSearching(true);
        
        try {
            // Utiliser l'API Nominatim d'OpenStreetMap (gratuite)
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=10&addressdetails=1`
            );
            const data = await response.json();
            
            const results = data.map(item => ({
                latitude: parseFloat(parseFloat(item.lat).toFixed(6)),
                longitude: parseFloat(parseFloat(item.lon).toFixed(6)),
                address: item.display_name.split(',')[0], // Premier élément (nom principal)
                fullAddress: item.display_name,
                type: 'search'
            }));
            
            setSearchResults(results);
        } catch (error) {
            console.error('Erreur recherche:', error);
            alert('Erreur lors de la recherche de lieux');
        } finally {
            setIsSearching(false);
        }
    };

    // Sauvegarder une localisation dans les récentes
    const saveToRecent = (location) => {
        const recent = [...recentLocations];
        
        // Éviter les doublons
        const exists = recent.find(r => 
            Math.abs(r.latitude - location.latitude) < 0.0001 && 
            Math.abs(r.longitude - location.longitude) < 0.0001
        );
        
        if (!exists) {
            recent.unshift({
                ...location,
                timestamp: Date.now()
            });
            
            // Garder seulement les 10 plus récentes
            const limited = recent.slice(0, 10);
            setRecentLocations(limited);
            localStorage.setItem('recentLocations', JSON.stringify(limited));
        }
    };

    // Sélectionner une localisation
    const selectLocation = (location) => {
        saveToRecent(location);
        onLocationSelect(location);
        onClose();
    };

    // Recherche avec délai
    useEffect(() => {
        const timer = setTimeout(() => {
            searchLocations(searchQuery);
        }, 500);
        
        return () => clearTimeout(timer);
    }, [searchQuery]);

    if (!isOpen) return null;

    return createPortal(
        <div className="location-picker-overlay" onClick={onClose}>
            <div className="location-picker-modal" onClick={(e) => e.stopPropagation()}>
                <div className="location-picker-header">
                    <h3>Choisir un emplacement</h3>
                    <button className="close-btn" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className="location-picker-content">
                    {/* Localisation actuelle */}
                    <div className="location-section">
                        <h4>Localisation actuelle</h4>
                        <button 
                            className="location-option current-location"
                            onClick={getCurrentLocation}
                            disabled={isLoadingCurrent}
                        >
                            <div className="location-icon">
                                {isLoadingCurrent ? (
                                    <Loader2 size={20} className="spinner" />
                                ) : (
                                    <Navigation size={20} />
                                )}
                            </div>
                            <div className="location-info">
                                <div className="location-name">
                                    {currentLocation ? 'Ma position actuelle' : 'Obtenir ma position'}
                                </div>
                                {currentLocation && (
                                    <div className="location-coords">
                                        📍 {currentLocation.latitude}, {currentLocation.longitude}
                                    </div>
                                )}
                            </div>
                        </button>
                        
                        {currentLocation && (
                            <button 
                                className="select-location-btn"
                                onClick={() => selectLocation(currentLocation)}
                            >
                                Utiliser cette position
                            </button>
                        )}
                    </div>

                    {/* Recherche */}
                    <div className="location-section">
                        <h4>Rechercher un lieu</h4>
                        <div className="search-container">
                            <Search size={18} />
                            <input
                                type="text"
                                placeholder="Rechercher une ville, adresse..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                            {isSearching && <Loader2 size={18} className="spinner" />}
                        </div>
                        
                        {searchResults.length > 0 && (
                            <div className="search-results">
                                {searchResults.map((result, index) => (
                                    <button
                                        key={index}
                                        className="location-option"
                                        onClick={() => selectLocation(result)}
                                    >
                                        <div className="location-icon">
                                            <MapPin size={20} />
                                        </div>
                                        <div className="location-info">
                                            <div className="location-name">{result.address}</div>
                                            <div className="location-coords">
                                                📍 {result.latitude}, {result.longitude}
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Localisations récentes */}
                    {recentLocations.length > 0 && (
                        <div className="location-section">
                            <h4>Récemment utilisées</h4>
                            <div className="recent-locations">
                                {recentLocations.map((location, index) => (
                                    <button
                                        key={index}
                                        className="location-option"
                                        onClick={() => selectLocation(location)}
                                    >
                                        <div className="location-icon">
                                            <MapPin size={20} />
                                        </div>
                                        <div className="location-info">
                                            <div className="location-name">{location.address}</div>
                                            <div className="location-coords">
                                                📍 {location.latitude}, {location.longitude}
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};

export default LocationPicker;