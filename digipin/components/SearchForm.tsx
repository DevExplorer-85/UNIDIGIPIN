
import React from 'react';

interface SearchFormProps {
    searchQuery: string;
    onSearch: (query: string) => void;
    onGeolocate: () => void;
    loading: boolean;
}

const LocationMarkerIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
    </svg>
);

const SearchForm: React.FC<SearchFormProps> = ({ searchQuery, onSearch, onGeolocate, loading }) => {
    return (
        <div className="space-y-4">
            <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearch(e.target.value)}
                placeholder="Start typing a place name (e.g., Eiffel Tower)"
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                disabled={loading}
            />
            <button
                type="button"
                onClick={onGeolocate}
                className="w-full flex items-center justify-center gap-2 px-5 py-3 font-semibold text-indigo-300 bg-indigo-500/20 rounded-lg hover:bg-indigo-500/30 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-indigo-500 disabled:bg-gray-700/50 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors duration-200"
                disabled={loading}
            >
                <LocationMarkerIcon />
                Use My Location
            </button>
        </div>
    );
};

export default SearchForm;
