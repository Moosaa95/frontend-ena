import React, { useState } from 'react';
import type { TripInput } from '../api/tripApi';

interface TripFormProps {
    onSubmit: (data: TripInput) => void;
    isLoading: boolean;
}

export default function TripForm({ onSubmit, isLoading }: TripFormProps) {
    const [form, setForm] = useState<TripInput>({
        current_location: '',
        pickup_location: '',
        dropoff_location: '',
        current_cycle_used: 0,
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        setForm(prev => ({
            ...prev,
            [name]: type === 'number' ? parseFloat(value) || 0 : value,
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit(form);
    };

    return (
        <form className="trip-form" onSubmit={handleSubmit}>
            <h2 className="form-title">
                <span className="form-icon">🚛</span>
                Plan Your Trip
            </h2>
            <p className="form-subtitle">Enter trip details for HOS-compliant route planning</p>

            <div className="form-grid">
                <div className="form-group">
                    <label htmlFor="current_location">
                        <span className="label-icon">📍</span>
                        Current Location
                    </label>
                    <input
                        id="current_location"
                        type="text"
                        name="current_location"
                        placeholder="e.g. Dallas, TX"
                        value={form.current_location}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="pickup_location">
                        <span className="label-icon">📦</span>
                        Pickup Location
                    </label>
                    <input
                        id="pickup_location"
                        type="text"
                        name="pickup_location"
                        placeholder="e.g. Houston, TX"
                        value={form.pickup_location}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="dropoff_location">
                        <span className="label-icon">🏁</span>
                        Drop-off Location
                    </label>
                    <input
                        id="dropoff_location"
                        type="text"
                        name="dropoff_location"
                        placeholder="e.g. Los Angeles, CA"
                        value={form.dropoff_location}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="current_cycle_used">
                        <span className="label-icon">⏱️</span>
                        Cycle Hours Used (0–70)
                    </label>
                    <input
                        id="current_cycle_used"
                        type="number"
                        name="current_cycle_used"
                        min={0}
                        max={70}
                        step={0.5}
                        value={form.current_cycle_used}
                        onChange={handleChange}
                        required
                    />
                    <span className="input-hint">{(70 - form.current_cycle_used).toFixed(1)} hrs remaining in 70hr cycle</span>
                </div>
            </div>

            <button type="submit" className="submit-btn" disabled={isLoading}>
                {isLoading ? (
                    <span className="loading-spinner">
                        <span className="spinner"></span>
                        Planning Route...
                    </span>
                ) : (
                    <>Generate Trip Plan</>
                )}
            </button>
        </form>
    );
}
