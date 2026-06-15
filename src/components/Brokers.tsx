import React, { useState } from 'react';
import type { DataBroker, ProgressState, UserProfile } from '../types';

interface BrokersProps {
  brokers: DataBroker[];
  progress: ProgressState;
  profile: UserProfile;
  onUpdateStatus: (brokerId: string, status: string, notes?: string) => Promise<boolean>;
  onTriggerEmailWizard: (broker: DataBroker) => void;
  onTriggerToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export const Brokers: React.FC<BrokersProps> = ({
  brokers,
  progress,
  profile,
  onUpdateStatus,
  onTriggerEmailWizard,
  onTriggerToast
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [expandedBrokerId, setExpandedBrokerId] = useState<string | null>(null);

  // Status mapping colors
  const statusStyles: { [key: string]: { color: string; bg: string } } = {
    NOT_STARTED: { color: 'var(--text-muted)', bg: 'rgba(255,255,255,0.05)' },
    IN_PROGRESS: { color: 'var(--color-in-progress)', bg: 'rgba(245, 158, 11, 0.15)' },
    SENT: { color: 'var(--color-sent)', bg: 'rgba(14, 165, 233, 0.15)' },
    COMPLETED: { color: 'var(--color-completed)', bg: 'rgba(34, 197, 94, 0.15)' },
    REJECTED: { color: 'var(--color-rejected)', bg: 'rgba(239, 68, 68, 0.15)' }
  };

  // Filter lists
  const filteredBrokers = brokers.filter(broker => {
    const currentStatus = progress[broker.id]?.status || 'NOT_STARTED';
    
    const matchesSearch = broker.name.toLowerCase().includes(search.toLowerCase()) || 
                          broker.category.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || broker.category === categoryFilter;
    const matchesDifficulty = difficultyFilter === 'All' || broker.difficulty === difficultyFilter;
    const matchesMethod = methodFilter === 'All' || broker.method === methodFilter;
    const matchesStatus = statusFilter === 'All' || currentStatus === statusFilter;
    
    return matchesSearch && matchesCategory && matchesDifficulty && matchesMethod && matchesStatus;
  });

  // Handle status update change
  const handleStatusChange = async (brokerId: string, status: string) => {
    const success = await onUpdateStatus(brokerId, status, `Status changed manually by user.`);
    if (success) {
      onTriggerToast(`Updated status to ${status}`, 'success');
    } else {
      onTriggerToast(`Failed to update status`, 'error');
    }
  };

  // Copy to clipboard helper
  const handleCopyToClipboard = (text: string, label: string) => {
    if (!text) {
      onTriggerToast(`No ${label} configured in your profile.`, 'error');
      return;
    }
    navigator.clipboard.writeText(text);
    onTriggerToast(`Copied ${label} to clipboard!`, 'success');
  };

  // Helper to compile mailto link (manual backup)
  const getMailtoLink = (broker: DataBroker) => {
    const p = profile.personal;
    const subject = encodeURIComponent(`${p.jurisdiction} Personal Data Deletion Request - ${p.firstName} ${p.lastName}`);
    
    const body = encodeURIComponent(
      `Dear Privacy Team at ${broker.name},\n\n` +
      `Under the provisions of the ${p.jurisdiction === 'CCPA' ? 'California Consumer Privacy Act (CCPA)' : p.jurisdiction === 'GDPR' ? 'General Data Protection Regulation (GDPR)' : 'applicable personal data privacy legislation'}, I am writing to formally request the complete deletion of all personal data associated with me from your active and archived databases, systems, and indexes.\n\n` +
      `Below are my personal identifiers for verification purposes:\n` +
      `- Full Name: ${p.firstName} ${p.lastName}\n` +
      `- Associated Emails: ${p.emails.join(', ')}\n` +
      `- Associated Phone Numbers: ${p.phones.join(', ')}\n` +
      `- State / Province: ${p.state}\n` +
      `- Country: ${p.country}\n` +
      `- Date of Birth: ${p.dob || 'Not provided'}\n\n` +
      `Please cease all processing, sales, sharing, and licensing of my personal data immediately. Kindly provide an email confirmation once the deletion process is complete.\n\n` +
      `Sincerely,\n` +
      `${p.firstName} ${p.lastName}`
    );

    return `mailto:${broker.optOutEmail}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '32px', color: 'var(--text-primary)', marginBottom: '8px' }}>Data Brokers Directory</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Browse 35+ top data brokers and track your opt-out requests.
        </p>
      </div>

      {/* Filter panel */}
      <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', gap: '12px', flexWrap: 'wrap' }}>
          <div>
            <label style={{ fontSize: '11px' }}>Search Broker</label>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or category..." />
          </div>
          <div>
            <label style={{ fontSize: '11px' }}>Category</label>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="All">All Categories</option>
              <option value="People Search">People Search</option>
              <option value="Marketing & Data">Marketing & Data</option>
              <option value="B2B Directory">B2B Directory</option>
              <option value="Financial & Legal">Financial & Legal</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '11px' }}>Difficulty</label>
            <select value={difficultyFilter} onChange={(e) => setDifficultyFilter(e.target.value)}>
              <option value="All">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '11px' }}>Method</label>
            <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)}>
              <option value="All">All Methods</option>
              <option value="Email">Email</option>
              <option value="Web Form">Web Form</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '11px' }}>Opt-out Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="NOT_STARTED">Not Started</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="SENT">Sent</option>
              <option value="COMPLETED">Completed</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid count summary */}
      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '13px' }}>
        <span>Showing <strong>{filteredBrokers.length}</strong> data brokers matching filters</span>
      </div>

      {/* Cards Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
        gap: '20px'
      }}>
        {filteredBrokers.map(broker => {
          const currentStatus = progress[broker.id]?.status || 'NOT_STARTED';
          const style = statusStyles[currentStatus];
          const isExpanded = expandedBrokerId === broker.id;

          return (
            <div key={broker.id} className="glass-panel animate-fade-in" style={{
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              borderTop: `4px solid ${style.color}`,
              boxShadow: isExpanded ? '0 8px 30px rgba(124,58,237,0.1)' : 'var(--card-shadow)',
              transform: isExpanded ? 'scale(1.01)' : 'none'
            }}>
              
              {/* Row 1: Name & Status dropdown */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                <div>
                  <h3 style={{ fontSize: '18px', color: 'var(--text-primary)' }}>{broker.name}</h3>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>ID: {broker.id}</span>
                </div>

                <select
                  value={currentStatus}
                  onChange={(e) => handleStatusChange(broker.id, e.target.value)}
                  style={{
                    width: 'auto',
                    padding: '6px 12px',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    borderRadius: '6px',
                    color: style.color,
                    background: style.bg,
                    border: `1px solid ${style.color}`,
                    cursor: 'pointer'
                  }}
                >
                  <option value="NOT_STARTED" style={{ color: 'var(--text-muted)', background: 'var(--bg-primary)' }}>NOT STARTED</option>
                  <option value="IN_PROGRESS" style={{ color: 'var(--color-in-progress)', background: 'var(--bg-primary)' }}>IN PROGRESS</option>
                  <option value="SENT" style={{ color: 'var(--color-sent)', background: 'var(--bg-primary)' }}>SENT (SMTP)</option>
                  <option value="COMPLETED" style={{ color: 'var(--color-completed)', background: 'var(--bg-primary)' }}>COMPLETED</option>
                  <option value="REJECTED" style={{ color: 'var(--color-rejected)', background: 'var(--bg-primary)' }}>REJECTED</option>
                </select>
              </div>

              {/* Row 2: Badges */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <span className="badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>
                  {broker.category}
                </span>
                <span className={`badge badge-${broker.difficulty.toLowerCase()}`}>
                  {broker.difficulty}
                </span>
                <span className="badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--accent-secondary)' }}>
                  {broker.method}
                </span>
              </div>

              {/* Row 3: Instructions */}
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.4', minHeight: '40px' }}>
                {broker.instructions}
              </p>

              {/* Row 4: Actions panel */}
              <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', flexWrap: 'wrap' }}>
                {broker.method === 'Email' ? (
                  <>
                    <button className="btn btn-teal" onClick={() => onTriggerEmailWizard(broker)} style={{ flex: 1, padding: '8px 12px', fontSize: '12px' }}>
                      ⚡ SMTP Auto-Send
                    </button>
                    <a className="btn btn-secondary" href={getMailtoLink(broker)} onClick={() => handleStatusChange(broker.id, 'SENT')} style={{ padding: '8px 12px', fontSize: '12px' }} title="Send via your local email client (Thunderbird/Gmail)">
                      ✉ Mailto Draft
                    </a>
                  </>
                ) : (
                  <a className="btn btn-teal" href={broker.optOutUrl} target="_blank" rel="noreferrer" onClick={() => handleStatusChange(broker.id, 'IN_PROGRESS')} style={{ flex: 1, padding: '8px 12px', fontSize: '12px', textDecoration: 'none' }}>
                    🔗 Open Opt-Out Form
                  </a>
                )}
                
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setExpandedBrokerId(isExpanded ? null : broker.id)}
                  style={{ padding: '8px 12px', fontSize: '12px' }}
                >
                  {isExpanded ? 'Hide Helper' : '📋 Copy PII'}
                </button>
              </div>

              {/* Collapsible Clipboard Copy Helper Panel */}
              {isExpanded && (
                <div style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  animation: 'fadeIn 0.2s ease-in'
                }}>
                  <span style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Quick-Copy Profile Helper
                  </span>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {/* Copy Name */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-tertiary)', padding: '6px 10px', borderRadius: '4px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Full Name:</span>
                      <strong style={{ fontSize: '12px', color: 'var(--text-primary)' }}>{profile.personal.firstName} {profile.personal.lastName}</strong>
                      <button type="button" onClick={() => handleCopyToClipboard(`${profile.personal.firstName} ${profile.personal.lastName}`, 'Full Name')} style={{ padding: '2px 8px', fontSize: '10px', background: 'var(--accent-primary-glow)', border: 'none', color: 'var(--accent-primary)', borderRadius: '4px', cursor: 'pointer' }}>Copy</button>
                    </div>

                    {/* Copy Email */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-tertiary)', padding: '6px 10px', borderRadius: '4px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Primary Email:</span>
                      <strong style={{ fontSize: '12px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '140px' }}>{profile.personal.emails[0]}</strong>
                      <button type="button" onClick={() => handleCopyToClipboard(profile.personal.emails[0], 'Email')} style={{ padding: '2px 8px', fontSize: '10px', background: 'var(--accent-primary-glow)', border: 'none', color: 'var(--accent-primary)', borderRadius: '4px', cursor: 'pointer' }}>Copy</button>
                    </div>

                    {/* Copy Phone */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-tertiary)', padding: '6px 10px', borderRadius: '4px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Phone:</span>
                      <strong style={{ fontSize: '12px', color: 'var(--text-primary)' }}>{profile.personal.phones[0]}</strong>
                      <button type="button" onClick={() => handleCopyToClipboard(profile.personal.phones[0], 'Phone')} style={{ padding: '2px 8px', fontSize: '10px', background: 'var(--accent-primary-glow)', border: 'none', color: 'var(--accent-primary)', borderRadius: '4px', cursor: 'pointer' }}>Copy</button>
                    </div>

                    {/* Copy Address */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-tertiary)', padding: '6px 10px', borderRadius: '4px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>City/State/Zip:</span>
                      <strong style={{ fontSize: '12px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '140px' }}>{profile.personal.city}, {profile.personal.state} {profile.personal.zipCode}</strong>
                      <button type="button" onClick={() => handleCopyToClipboard(`${profile.personal.city}, ${profile.personal.state} ${profile.personal.zipCode}`, 'Address')} style={{ padding: '2px 8px', fontSize: '10px', background: 'var(--accent-primary-glow)', border: 'none', color: 'var(--accent-primary)', borderRadius: '4px', cursor: 'pointer' }}>Copy</button>
                    </div>
                  </div>
                </div>
              )}

            </div>
          );
        })}
      </div>
    </div>
  );
};
