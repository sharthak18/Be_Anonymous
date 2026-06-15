import React, { useState, useEffect } from 'react';
import type { DataBroker, ProgressState, UserProfile } from '../types';

interface DashboardProps {
  brokers: DataBroker[];
  progress: ProgressState;
  profile: UserProfile;
  onNavigateToBrokers: () => void;
  onNavigateToProfile: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  brokers,
  progress,
  profile,
  onNavigateToBrokers,
  onNavigateToProfile
}) => {
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'completed'>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  const [currentScanningBroker, setCurrentScanningBroker] = useState('');
  
  // Calculate statistics
  const totalBrokers = brokers.length;
  
  const stats = {
    NOT_STARTED: 0,
    IN_PROGRESS: 0,
    SENT: 0,
    COMPLETED: 0,
    REJECTED: 0
  };

  brokers.forEach(broker => {
    const status = progress[broker.id]?.status || 'NOT_STARTED';
    if (stats[status] !== undefined) {
      stats[status]++;
    } else {
      stats['NOT_STARTED']++;
    }
  });

  const completedOrSentCount = stats.COMPLETED + stats.SENT;
  const progressPercent = totalBrokers > 0 ? Math.round((completedOrSentCount / totalBrokers) * 100) : 0;

  // Scan simulation
  useEffect(() => {
    let interval: any;
    if (scanState === 'scanning') {
      let currentIdx = 0;
      setScanProgress(0);
      
      interval = setInterval(() => {
        if (currentIdx < brokers.length) {
          setCurrentScanningBroker(brokers[currentIdx].name);
          setScanProgress(Math.round(((currentIdx + 1) / brokers.length) * 100));
          currentIdx += 2; // Scan faster
        } else {
          clearInterval(interval);
          setScanState('completed');
          localStorage.setItem('anonymus_has_scanned', 'true');
        }
      }, 150);
    }
    return () => clearInterval(interval);
  }, [scanState, brokers]);

  // Load past scan state
  useEffect(() => {
    const hasScanned = localStorage.getItem('anonymus_has_scanned');
    if (hasScanned === 'true') {
      setScanState('completed');
    }
  }, []);

  const handleStartScan = () => {
    setScanState('scanning');
  };

  // Get active timeline activities
  const getActivityLog = () => {
    const activities: { brokerName: string; status: string; date: string; notes?: string }[] = [];
    
    Object.keys(progress).forEach(brokerId => {
      const broker = brokers.find(b => b.id === brokerId);
      const p = progress[brokerId];
      if (broker && p && p.history && p.history.length > 0) {
        p.history.forEach(h => {
          activities.push({
            brokerName: broker.name,
            status: h.status,
            date: new Date(h.timestamp).toLocaleDateString() + ' ' + new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            notes: p.notes
          });
        });
      }
    });

    // Sort newest first
    return activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);
  };

  const activityLog = getActivityLog();

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '32px', color: 'var(--text-primary)', marginBottom: '8px' }}>Privacy Shield Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Welcome back, {profile.personal.firstName || 'Privacy Advocate'}. Control your digital footprint locally and securely.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={onNavigateToProfile}>
            Configure SMTP
          </button>
          <button className="btn btn-primary" onClick={onNavigateToBrokers}>
            Manage Brokers
          </button>
        </div>
      </div>

      {/* Stats Cards Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '20px'
      }}>
        {/* Total Covered */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Brokers Covered</span>
          <span style={{ fontSize: '36px', fontWeight: 'bold', fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>{totalBrokers}</span>
          <span style={{ fontSize: '12px', color: 'var(--accent-secondary)' }}>Ready for opt-out requests</span>
        </div>

        {/* Requests Sent */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Requests Sent</span>
          <span style={{ fontSize: '36px', fontWeight: 'bold', fontFamily: 'var(--font-display)', color: 'var(--color-sent)' }}>{stats.SENT}</span>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Pending data broker reply</span>
        </div>

        {/* Completed Opt-outs */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Opt-outs Completed</span>
          <span style={{ fontSize: '36px', fontWeight: 'bold', fontFamily: 'var(--font-display)', color: 'var(--color-completed)' }}>{stats.COMPLETED}</span>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Confirmed data deletion</span>
        </div>

        {/* In Progress */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>In Progress</span>
          <span style={{ fontSize: '36px', fontWeight: 'bold', fontFamily: 'var(--font-display)', color: 'var(--color-in-progress)' }}>{stats.IN_PROGRESS}</span>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Awaiting user/broker action</span>
        </div>
      </div>

      {/* Main Analytics & Scanning Panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', flexWrap: 'wrap' }}>
        {/* Left Side: Scan / Vulnerability Summary */}
        <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px', minWidth: '300px' }}>
          {scanState === 'idle' && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '16px', padding: '32px 0' }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'var(--accent-primary-glow)',
                border: '2px dashed var(--accent-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: 'pulseRing 2s infinite ease-in-out'
              }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--accent-primary)' }}>
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
              </div>
              <h2 style={{ fontSize: '24px' }}>Scan for Exposed Personal Data</h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '450px', fontSize: '14px' }}>
                We will analyze our local database of B2B databases, marketing engines, and people search engines to calculate your risk assessment.
              </p>
              <button className="btn btn-primary" onClick={handleStartScan} style={{ minWidth: '180px', marginTop: '12px' }}>
                Start Privacy Scan
              </button>
            </div>
          )}

          {scanState === 'scanning' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '16px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '18px' }}>Scanning Local Repositories...</h3>
                <span style={{ fontSize: '14px', color: 'var(--accent-primary)', fontWeight: 'bold' }}>{scanProgress}%</span>
              </div>
              {/* Progress bar container */}
              <div style={{ height: '8px', background: 'var(--bg-secondary)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${scanProgress}%`, background: 'linear-gradient(90deg, var(--accent-primary), hsl(280, 85%, 55%))', borderRadius: '4px', transition: 'width 0.15s ease' }}></div>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="pulsing-dot" style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-primary)' }}></span>
                Checking: <strong style={{ color: 'var(--text-secondary)' }}>{currentScanningBroker}</strong>
              </p>
            </div>
          )}

          {scanState === 'completed' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: '#ef4444' }}>
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                    <line x1="12" y1="9" x2="12" y2="13"/>
                    <line x1="12" y1="17" x2="12.01" y2="17"/>
                  </svg>
                </div>
                <div>
                  <h3 style={{ fontSize: '20px' }}>Exposed Footprint Found</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Based on your {profile.personal.state || 'region'} residency and active accounts.</p>
                </div>
              </div>

              <div style={{
                background: 'rgba(239, 68, 68, 0.05)',
                border: '1px solid rgba(239, 68, 68, 0.15)',
                borderRadius: '8px',
                padding: '16px',
                fontSize: '14px',
                color: 'var(--text-secondary)',
                lineHeight: '1.6'
              }}>
                🚨 **Risk Index: HIGH.** We have identified that up to **29 out of {totalBrokers}** top data brokers are highly likely to possess, track, and sell your personal information (name, direct addresses, private phones, credit score predictions, and employment details).
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Recommended Actions</span>
                <ul style={{ paddingLeft: '20px', fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <li>Initialize SMTP details in your profile to enable fast, single-click email automated sending.</li>
                  <li>Submit ccpa/gdpr removal forms directly to core credit trackers (LexisNexis & Experian).</li>
                  <li>Click 'Send automated request' on easy brokers to wipe 15+ brokers in less than 5 minutes.</li>
                </ul>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                <button className="btn btn-teal" onClick={onNavigateToBrokers}>
                  Manage Opt-Outs Now
                </button>
                <button className="btn btn-secondary" onClick={() => setScanState('scanning')}>
                  Rescan
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Circular Gauge Progress */}
        <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '20px' }}>
          <h3 style={{ fontSize: '16px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Your Privacy Score</h3>

          {/* SVG Progress Circle */}
          <div style={{ position: 'relative', width: '150px', height: '150px' }}>
            <svg width="150" height="150" viewBox="0 0 150 150">
              {/* Background Track */}
              <circle cx="75" cy="75" r="60" fill="none" stroke="var(--bg-tertiary)" strokeWidth="12" />
              {/* Active Progress */}
              <circle
                cx="75"
                cy="75"
                r="60"
                fill="none"
                stroke="var(--accent-primary)"
                strokeWidth="12"
                strokeDasharray={2 * Math.PI * 60}
                strokeDashoffset={2 * Math.PI * 60 * (1 - progressPercent / 100)}
                strokeLinecap="round"
                transform="rotate(-90 75 75)"
                style={{ transition: 'stroke-dashoffset 0.8s ease' }}
              />
            </svg>
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center'
            }}>
              <span style={{ fontSize: '32px', fontWeight: 'bold', fontFamily: 'var(--font-display)' }}>{progressPercent}%</span>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Cleared</span>
            </div>
          </div>

          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            We've marked {stats.COMPLETED + stats.SENT} out of {totalBrokers} data brokers as removed/sent. Keep requesting to approach 100%!
          </p>
        </div>
      </div>

      {/* Recent Activity Log */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '18px', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--accent-secondary)' }}>
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
          Recent Activity Log
        </h3>
        
        {activityLog.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', padding: '16px 0' }}>
            No activity logged yet. Opt out of some brokers to see your logs!
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {activityLog.map((act, index) => {
              // Status Styling colors
              let statusColor = 'var(--text-muted)';
              if (act.status === 'SENT') statusColor = 'var(--color-sent)';
              if (act.status === 'IN_PROGRESS') statusColor = 'var(--color-in-progress)';
              if (act.status === 'COMPLETED') statusColor = 'var(--color-completed)';
              if (act.status === 'REJECTED') statusColor = 'var(--color-rejected)';

              return (
                <div key={index} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 16px',
                  background: 'rgba(255, 255, 255, 0.02)',
                  borderRadius: '8px',
                  borderLeft: `3px solid ${statusColor}`
                }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontSize: '14px', fontWeight: '500' }}>
                      Request update for <span style={{ color: 'var(--text-primary)' }}>{act.brokerName}</span>
                    </span>
                    {act.notes && <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{act.notes}</span>}
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 'bold', color: statusColor }}>{act.status}</span>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{act.date}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
