
import React from 'react';
import type { SavedPin } from '../types';

interface SavedPinsListProps {
    savedPins: SavedPin[];
    onSelect: (item: SavedPin) => void;
    onDelete: (pinId: string) => void;
}

const SavedPinsList: React.FC<SavedPinsListProps> = ({ savedPins, onSelect, onDelete }) => {
    if (savedPins.length === 0) {
        return null;
    }

    return (
        <div className="mt-12 animate-fade-in" style={{ animationDelay: '200ms' }}>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-200">Saved Pins</h2>
            </div>
            <div className="space-y-3">
                {savedPins.map((pin, index) => (
                    <div
                        key={pin.id}
                        className="p-4 bg-gray-800/50 border border-gray-700 rounded-lg hover:bg-gray-700/70 transition-all duration-150 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 animate-slide-in-bottom"
                        style={{ animationDelay: `${index * 50}ms` }}
                    >
                        <div className="cursor-pointer flex-grow" onClick={() => onSelect(pin)}>
                            <p className="font-semibold text-gray-200 hover:text-indigo-400">{pin.displayName.split(',')[0]}</p>
                            <p className="text-sm text-indigo-400 font-mono">{pin.digiPin}</p>
                        </div>
                        <div className="flex gap-2 self-end sm:self-center">
                            <button
                                onClick={() => onSelect(pin)}
                                className="px-3 py-1.5 text-sm font-semibold text-indigo-300 bg-indigo-500/20 rounded-lg hover:bg-indigo-500/30 flex-shrink-0"
                            >
                                View
                            </button>
                            <button
                                onClick={() => onDelete(pin.id)}
                                className="px-3 py-1.5 text-sm font-semibold text-red-400 bg-red-500/10 rounded-lg hover:bg-red-500/20 flex-shrink-0"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default SavedPinsList;