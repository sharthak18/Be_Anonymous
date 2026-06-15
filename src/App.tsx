import { useState, useEffect } from 'react';
import type { DataBroker, ProgressState, UserProfile } from './types';
import { Dashboard } from './components/Dashboard';
import { Profile } from './components/Profile';
import { Brokers } from './components/Brokers';
import { EmailWizard } from './components/EmailWizard';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'brokers' | 'profile'>('dashboard');
  const [brokers, setBrokers] = useState<DataBroker[]>([]);
  const [progress, setProgress] = useState<ProgressState>({});
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeWizardBroker, setActiveWizardBroker] = useState<DataBroker | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Toast trigger function
  const triggerToast = (message: string, type: 'success' | 'error' | 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    
    // Auto-remove toast after 3.5 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Fetch all data from local server on startup
  const fetchAllData = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch static brokers
      const brokersRes = await fetch('/api/brokers');
      const brokersData = await brokersRes.json();
      setBrokers(brokersData);

      // 2. Fetch progress database
      const progressRes = await fetch('/api/progress');
      const progressData = await progressRes.json();
      setProgress(progressData);

      // 3. Fetch user profile settings
      const profileRes = await fetch('/api/profile');
      const profileData = await profileRes.json();
      setProfile(profileData);
    } catch (error) {
      console.error('Failed to load application data:', error);
      triggerToast('Error: Failed to connect to Anonymus backend API', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Save profile to backend
  const handleSaveProfile = async (newProfile: UserProfile): Promise<boolean> => {
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProfile)
      });
      const data = await res.json();
      if (data.success) {
        setProfile(data.profile);
        return true;
      }
      return false;
    } catch (error) {
      console.error(error);
      return false;
    }
  };

  // Update broker opt-out status on backend
  const handleUpdateStatus = async (brokerId: string, status: string, notes?: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brokerId, status, notes })
      });
      const data = await res.json();
      if (data.success) {
        // Refresh local progress database map
        setProgress((prev) => ({
          ...prev,
          [brokerId]: data.progress
        }));
        return true;
      }
      return false;
    } catch (error) {
      console.error(error);
      return false;
    }
  };

  if (isLoading || !profile) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
        gap: '20px'
      }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '3px solid var(--border-color)',
          borderTopColor: 'var(--accent-primary)',
          borderRadius: '50%',
          animation: 'pulseRing 1.2s infinite linear'
        }}></div>
        <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}>Decrypting Local Shield Vault...</h3>
      </div>
    );
  }

  // Calculate high level percentage
  const stats = { Completed: 0, Total: brokers.length };
  brokers.forEach(b => {
    const s = progress[b.id]?.status || 'NOT_STARTED';
    if (s === 'COMPLETED' || s === 'SENT') stats.Completed++;
  });
  const totalPercentage = stats.Total > 0 ? Math.round((stats.Completed / stats.Total) * 100) : 0;

  return (
    <div className="app-container">
      
      {/* 1. Sidebar Navigation */}
      <aside className="sidebar">
        {/* App Logo */}
        <div style={{ padding: '0 24px 32px 24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, var(--accent-primary) 0%, hsl(280, 85%, 55%) 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 15px rgba(124, 58, 237, 0.4)'
          }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <div>
            <h2 style={{ fontSize: '20px', fontFamily: 'var(--font-display)', fontWeight: 'bold', color: 'var(--text-primary)', lineHeight: 1 }}>
              ANONYMUS
            </h2>
            <span style={{ fontSize: '10px', color: 'var(--accent-secondary)', fontWeight: 'bold', letterSpacing: '0.05em' }}>
              OPEN OPT-OUT
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '0 16px', flex: 1 }}>
          <button
            onClick={() => setActiveTab('dashboard')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 16px',
              background: activeTab === 'dashboard' ? 'var(--bg-tertiary)' : 'none',
              border: activeTab === 'dashboard' ? '1px solid var(--border-color)' : '1px solid transparent',
              borderRadius: '10px',
              color: activeTab === 'dashboard' ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontFamily: 'var(--font-display)',
              fontWeight: 500,
              fontSize: '14px',
              textAlign: 'left',
              width: '100%',
              transition: 'var(--transition-smooth)'
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="9"/>
              <rect x="14" y="3" width="7" height="5"/>
              <rect x="14" y="12" width="7" height="9"/>
              <rect x="3" y="16" width="7" height="5"/>
            </svg>
            Dashboard
          </button>

          <button
            onClick={() => setActiveTab('brokers')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 16px',
              background: activeTab === 'brokers' ? 'var(--bg-tertiary)' : 'none',
              border: activeTab === 'brokers' ? '1px solid var(--border-color)' : '1px solid transparent',
              borderRadius: '10px',
              color: activeTab === 'brokers' ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontFamily: 'var(--font-display)',
              fontWeight: 500,
              fontSize: '14px',
              textAlign: 'left',
              width: '100%',
              transition: 'var(--transition-smooth)'
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
            Data Brokers
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 16px',
              background: activeTab === 'profile' ? 'var(--bg-tertiary)' : 'none',
              border: activeTab === 'profile' ? '1px solid var(--border-color)' : '1px solid transparent',
              borderRadius: '10px',
              color: activeTab === 'profile' ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontFamily: 'var(--font-display)',
              fontWeight: 500,
              fontSize: '14px',
              textAlign: 'left',
              width: '100%',
              transition: 'var(--transition-smooth)'
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
            Privacy Profile
          </button>
        </nav>

        {/* Global Progress Badge inside Sidebar */}
        <div style={{ padding: '24px 16px 0 16px', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
            <span>Privacy Coverage</span>
            <strong>{totalPercentage}%</strong>
          </div>
          <div style={{ height: '6px', background: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${totalPercentage}%`, background: 'var(--accent-secondary)', borderRadius: '3px', transition: 'width 0.5s ease' }}></div>
          </div>
        </div>
      </aside>

      {/* 2. Main Content Display */}
      <main className="main-content">
        {activeTab === 'dashboard' && (
          <Dashboard
            brokers={brokers}
            progress={progress}
            profile={profile}
            onNavigateToBrokers={() => setActiveTab('brokers')}
            onNavigateToProfile={() => setActiveTab('profile')}
          />
        )}

        {activeTab === 'brokers' && (
          <Brokers
            brokers={brokers}
            progress={progress}
            profile={profile}
            onUpdateStatus={handleUpdateStatus}
            onTriggerEmailWizard={(broker) => setActiveWizardBroker(broker)}
            onTriggerToast={triggerToast}
          />
        )}

        {activeTab === 'profile' && (
          <Profile
            profile={profile}
            onSaveProfile={handleSaveProfile}
            onTriggerToast={triggerToast}
          />
        )}
      </main>

      {/* 3. SMTP Automated Wizard Modal */}
      {activeWizardBroker && (
        <EmailWizard
          broker={activeWizardBroker}
          profile={profile}
          onClose={() => setActiveWizardBroker(null)}
          onTriggerToast={triggerToast}
          onRefreshProgress={fetchAllData}
        />
      )}

      {/* 4. Beautiful Custom Toast overlay */}
      <div style={{
        position: 'fixed',
        top: '24px',
        right: '24px',
        zIndex: 2000,
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        pointerEvents: 'none'
      }}>
        {toasts.map((toast) => {
          let typeColor = 'var(--accent-primary)';
          let typeIcon = (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
          );

          if (toast.type === 'success') {
            typeColor = 'var(--color-completed)';
            typeIcon = (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            );
          } else if (toast.type === 'error') {
            typeColor = 'var(--color-rejected)';
            typeIcon = (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
            );
          }

          return (
            <div
              key={toast.id}
              className="glass-panel"
              style={{
                pointerEvents: 'auto',
                padding: '16px 20px',
                minWidth: '300px',
                maxWidth: '450px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                borderLeft: `4px solid ${typeColor}`,
                boxShadow: '0 10px 40px rgba(0, 0, 0, 0.4)',
                animation: 'fadeIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
                position: 'relative'
              }}
            >
              <div style={{ color: typeColor, display: 'flex', alignItems: 'center' }}>
                {typeIcon}
              </div>
              <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500, flex: 1, paddingRight: '8px' }}>
                {toast.message}
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>

    </div>
  );
}

export default App;
