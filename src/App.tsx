import { useState } from 'react';
import TripForm from './components/TripForm';
import RouteMap from './components/RouteMap';
import DailyLogSheet from './components/DailyLogSheet';
import { planTrip } from './api/tripApi';
import type { TripResult } from './api/tripApi';
import './App.css';

function App() {
  const [result, setResult] = useState<TripResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (data: Parameters<typeof planTrip>[0]) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await planTrip(data);
      setResult(res);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err.message || 'An error occurred';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">🚛</span>
            <div>
              <h1>ENA-Log</h1>
              <p className="tagline">FMCSA HOS Trip Planner & ELD Log Generator</p>
            </div>
          </div>
          <div className="header-badge">
            <span>FMCSA Compliant</span>
            <span className="badge-dot"></span>
            <span>70hr / 8-day</span>
          </div>
        </div>
      </header>

      <main className="app-main">
        <section className="input-section">
          <TripForm onSubmit={handleSubmit} isLoading={isLoading} />
        </section>

        {error && (
          <div className="error-banner">
            <span className="error-icon">⚠️</span>
            {error}
          </div>
        )}

        {result && (
          <div className="results-section">
            <section className="map-section">
              <RouteMap data={result} />
            </section>

            <section className="schedule-section">
              <h2 className="section-title">
                <span>📋</span> Trip Schedule
              </h2>
              <div className="schedule-timeline">
                {result.schedule.map((seg, i) => (
                  <div key={i} className={`timeline-item timeline-${seg.status}`}>
                    <div className="timeline-dot"></div>
                    <div className="timeline-content">
                      <div className="timeline-header">
                        <span className="timeline-status">
                          {seg.status === 'driving' && '🚛'}
                          {seg.status === 'on_duty' && '🔧'}
                          {seg.status === 'off_duty' && '☕'}
                          {seg.status === 'sleeper' && '🛏️'}
                          {' '}{seg.status.replace('_', ' ').toUpperCase()}
                        </span>
                        <span className="timeline-duration">
                          {(seg.end_hour - seg.start_hour).toFixed(1)}h
                        </span>
                      </div>
                      <p className="timeline-desc">{seg.description}</p>
                      <p className="timeline-location">{seg.location}</p>
                      {seg.miles > 0 && (
                        <span className="timeline-miles">{Math.round(seg.miles)} mi</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="logs-section">
              <h2 className="section-title">
                <span>📝</span> Daily Log Sheets (ELD)
              </h2>
              <p className="section-desc">
                FMCSA-compliant daily driver logs for {result.daily_logs.length} day{result.daily_logs.length > 1 ? 's' : ''}
              </p>
              <div className="logs-grid">
                {result.daily_logs.map((log) => (
                  <DailyLogSheet
                    key={log.day}
                    log={log}
                    startDate={new Date().toLocaleDateString()}
                  />
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="app-footer">
        <p>ENA-Log — Based on FMCSA Interstate Truck Driver's Guide to Hours of Service (April 2022)</p>
        <p className="footer-sub">Property-carrying CMV • 70hr/8-day cycle • §395.3 compliant</p>
      </footer>
    </div>
  );
}

export default App;
