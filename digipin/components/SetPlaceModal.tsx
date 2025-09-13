
import React, { useState, useEffect } from 'react';
import type { Place, SelectedPlaceData } from '../types';
import { geocodeByQuery, generateForCoords } from '../services/digipinService';
import SearchForm from './SearchForm';
import ResultsList from './ResultsList';
import Spinner from './Spinner';

interface SetPlaceModalProps {
    placeType: 'home' | 'work';
    onClose: () => void;
    onSave: (type: 'home' | 'work', place: SelectedPlaceData) => void;
}

const SetPlaceModal: React.FC<SetPlaceModalProps> = ({ placeType, onClose, onSave }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [results, setResults] = useState<Place[]>([]);
    const [selectedPlace, setSelectedPlace] = useState<SelectedPlaceData | null>(null);
    const [loading, setLoading] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const title = `Set ${placeType.charAt(0).toUpperCase() + placeType.slice(1)} Address`;

    // Debounce search term
    useEffect(() => {
        const timerId = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 300);
        return () => clearTimeout(timerId);
    }, [searchTerm]);

    // Effect for handling API call
    useEffect(() => {
        const searchPlaces = async () => {
            if (debouncedSearchTerm.trim().length < 2) {
                setResults([]);
                setError(null);
                return;
            }
            setLoading('Searching...');
            setResults([]);
            setError(null);

            try {
                const data = await geocodeByQuery(debouncedSearchTerm);
                if (data.length === 0) {
                    setError('No results found.');
                }
                setResults(data);
            } catch (err) {
                setError('Failed to fetch locations.');
            } finally {
                setLoading(null);
            }
        };
        searchPlaces();
    }, [debouncedSearchTerm]);

    const handleSelectResult = (result: Place) => {
        setSelectedPlace({
            digiPin: result.digiPin,
            displayName: result.display_name,
            lat: result.lat,
            lon: result.lon,
            class: result.class,
            type: result.type,
            address: result.address,
        });
        setResults([]); // Hide results list
    };
    
    const handleSave = () => {
        if (selectedPlace) {
            onSave(placeType, selectedPlace);
        }
    };

    const handleGeolocate = () => {
        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser.');
            return;
        }
        setLoading('Getting your location...');
        setError(null);
        setResults([]);
        
        const options = {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 60000,
        };

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                try {
                    const placeData = await generateForCoords(latitude, longitude);
                    setSelectedPlace(placeData);
                } catch (err) {
                    setError('Successfully fetched coordinates, but failed to get location details. Please try again or search manually.');
                } finally {
                    setLoading(null);
                }
            },
            (error) => {
                let message;
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        message = "Location access denied. To fix this, please go to your browser settings and grant this site location permissions. Also, ensure your device's main location service is turned on.";
                        break;
                    case error.POSITION_UNAVAILABLE:
                        message = 'Location information is unavailable. This can happen if your device cannot get a signal from GPS or WiFi networks.';
                        break;
                    case error.TIMEOUT:
                        message = 'Request for your location timed out. Please try again, or ensure you have a stable network connection.';
                        break;
                    default:
                        message = 'Unable to retrieve your location. An unknown error occurred.';
                        break;
                }
                setError(message);
                setLoading(null);
            },
            options
        );
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4 animate-fade-in" onClick={onClose}>
            <div className="bg-gray-800 text-white rounded-lg shadow-xl p-6 w-full max-w-lg animate-pop-in flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">{title}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white">&times;</button>
                </div>
                
                <div className="space-y-4">
                    {!selectedPlace ? (
                        <>
                            <p className="text-sm text-gray-400">Search for your {placeType} address below or use your current location.</p>
                            <SearchForm
                                searchQuery={searchTerm}
                                onSearch={setSearchTerm}
                                onGeolocate={handleGeolocate}
                                loading={!!loading}
                            />
                            {loading && <div className="flex justify-center p-4"><Spinner /></div>}
                            {error && <p className="text-red-400 text-center">{error}</p>}
                            {results.length > 0 && <ResultsList results={results} onSelect={handleSelectResult} />}
                        </>
                    ) : (
                         <div className="animate-fade-in space-y-4">
                            <p className="text-sm text-gray-400">Confirm your selection:</p>
                            <div className="p-4 bg-gray-900/50 rounded-lg border border-gray-700">
                                <p className="font-semibold">{selectedPlace.displayName}</p>
                                {selectedPlace.address && (
                                    <p className="text-sm text-gray-400 mt-1">
                                        {[
                                            selectedPlace.address.road,
                                            selectedPlace.address.city,
                                            selectedPlace.address.state,
                                            selectedPlace.address.country
                                        ].filter(Boolean).join(', ')}
                                    </p>
                                )}
                                <p className="font-mono text-sm text-indigo-400 mt-2">{selectedPlace.digiPin}</p>
                            </div>
                            <div className="flex items-center justify-end gap-3 pt-2">
                                <button onClick={() => setSelectedPlace(null)} className="px-4 py-2 text-sm font-semibold text-gray-300 hover:text-white">Back to Search</button>
                                <button onClick={handleSave} className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">Save as {placeType.charAt(0).toUpperCase() + placeType.slice(1)}</button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SetPlaceModal;
