import React, { useState, useEffect } from 'react';
import type { DataBroker, UserProfile } from '../types';

interface EmailWizardProps {
  broker: DataBroker | null;
  profile: UserProfile;
  onClose: () => void;
  onTriggerToast: (message: string, type: 'success' | 'error' | 'info') => void;
  onRefreshProgress: () => void;
}

export const EmailWizard: React.FC<EmailWizardProps> = ({
  broker,
  profile,
  onClose,
  onTriggerToast,
  onRefreshProgress
}) => {
  const [selectedTemplate, setSelectedTemplate] = useState<'CCPA' | 'GDPR' | 'General'>('CCPA');
  const [subject, setSubject] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);

  // Automatically set default template based on user profile jurisdiction
  useEffect(() => {
    if (profile.personal.jurisdiction) {
      setSelectedTemplate(profile.personal.jurisdiction);
    }
  }, [profile]);

  // Compile the email content when broker or template changes
  useEffect(() => {
    if (!broker) return;
    
    const p = profile.personal;
    
    // Subject compiling
    const sub = `${selectedTemplate} Personal Data Deletion Request - ${p.firstName} ${p.lastName}`;
    setSubject(sub);

    // Body compiling
    let legalAct = 'applicable personal data privacy legislation';
    if (selectedTemplate === 'CCPA') {
      legalAct = 'California Consumer Privacy Act (CCPA) / California Privacy Rights Act (CPRA)';
    } else if (selectedTemplate === 'GDPR') {
      legalAct = 'General Data Protection Regulation (GDPR)';
    }

    const compiledBody = 
      `Dear Privacy Team at ${broker.name},\n\n` +
      `Under the provisions of the ${legalAct}, I am writing to formally request the complete deletion of all personal data associated with me from your databases, archives, systems, and indexes.\n\n` +
      `Here are my personal identifiers for verification and record matching purposes:\n` +
      `• Full Name: ${p.firstName} ${p.lastName}\n` +
      `• Associated Emails: ${p.emails.filter(e => e.trim() !== '').join(', ')}\n` +
      `• Associated Phone Numbers: ${p.phones.filter(ph => ph.trim() !== '').join(', ')}\n` +
      `• City: ${p.city}\n` +
      `• State / Province: ${p.state}\n` +
      `• Country: ${p.country}\n` +
      `• Date of Birth: ${p.dob || 'Not provided'}\n\n` +
      `Please cease all processing, sales, sharing, and licensing of my personal data immediately. Kindly provide an email confirmation once the deletion process is complete.\n\n` +
      `Sincerely,\n` +
      `${p.firstName} ${p.lastName}`;

    setBodyText(compiledBody);
    setConsoleLogs([]);
  }, [broker, selectedTemplate, profile]);

  if (!broker) return null;

  const isSmtpConfigured = !!(profile.smtp.host && profile.smtp.user && profile.smtp.pass);

  const handleSendEmail = async () => {
    if (!isSmtpConfigured) {
      onTriggerToast('SMTP is not configured! Please configure it in the Profile page.', 'error');
      return;
    }

    setIsSending(true);
    setConsoleLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] Preparing connection to SMTP server: ${profile.smtp.host}...`]);
    
    try {
      const response = await fetch('/api/smtp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brokerId: broker.id,
          toEmail: broker.optOutEmail,
          subject: subject,
          htmlBody: bodyText.replace(/\n/g, '<br/>')
        })
      });

      const data = await response.json();
      
      if (data.success) {
        setConsoleLogs(prev => [
          ...prev, 
          `[${new Date().toLocaleTimeString()}] connection authenticated.`,
          `[${new Date().toLocaleTimeString()}] Email successfully transmitted to ${broker.optOutEmail}.`,
          `[${new Date().toLocaleTimeString()}] Server MessageID: ${data.messageId}`,
          `[${new Date().toLocaleTimeString()}] SUCCESS: Opt-out request sent!`
        ]);
        onTriggerToast(`Opt-out request sent to ${broker.name}!`, 'success');
        onRefreshProgress();
      } else {
        setConsoleLogs(prev => [
          ...prev, 
          `[${new Date().toLocaleTimeString()}] ERROR: Transmit failed.`,
          `[${new Date().toLocaleTimeString()}] Details: ${data.message || 'Unknown SMTP error.'}`
        ]);
        onTriggerToast('SMTP delivery failed.', 'error');
      }
    } catch (err: any) {
      setConsoleLogs(prev => [
        ...prev, 
        `[${new Date().toLocaleTimeString()}] NETWORK ERROR: Failed to reach backend.`,
        `[${new Date().toLocaleTimeString()}] Details: ${err.message || 'Local server offline.'}`
      ]);
      onTriggerToast('Network delivery error', 'error');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      background: 'rgba(5, 8, 22, 0.8)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px'
    }}>
      <div className="glass-panel animate-fade-in" style={{
        width: '100%',
        maxWidth: '800px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        padding: '32px',
        overflowY: 'auto'
      }}>
        
        {/* Title row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
          <div>
            <h2 style={{ fontSize: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', background: 'var(--accent-secondary)' }}></span>
              SMTP Automated Opt-Out Wizard
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
              Sending opt-out request directly from your inbox to <strong style={{ color: 'var(--text-primary)' }}>{broker.name}</strong>
            </p>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '20px', cursor: 'pointer' }}>✕</button>
        </div>

        {/* Form contents */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', flexWrap: 'wrap' }}>
          {/* Left panel: editor */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label>Opt-Out Email Recipient</label>
              <input type="text" value={broker.optOutEmail} disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} />
            </div>

            <div>
              <label>Draft Subject Line</label>
              <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>

            <div>
              <label>Email Body Draft</label>
              <textarea 
                value={bodyText} 
                onChange={(e) => setBodyText(e.target.value)} 
                rows={12} 
                style={{ fontSize: '13px', lineHeight: '1.5', resize: 'vertical' }}
              />
            </div>
          </div>

          {/* Right panel: configuration & logs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label>Legal Basis Framework</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {['CCPA', 'GDPR', 'General'].map(temp => (
                  <label key={temp} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', textTransform: 'none', fontSize: '13px' }}>
                    <input 
                      type="radio" 
                      name="template-sel" 
                      checked={selectedTemplate === temp} 
                      onChange={() => setSelectedTemplate(temp as any)}
                      style={{ width: '16px', height: '16px' }}
                    />
                    {temp === 'CCPA' ? 'CCPA (California / US)' : temp === 'GDPR' ? 'GDPR (EU / UK)' : 'General Privacy Act'}
                  </label>
                ))}
              </div>
            </div>

            {/* SMTP Status banner */}
            <div style={{
              background: isSmtpConfigured ? 'rgba(74, 222, 128, 0.05)' : 'rgba(239, 68, 68, 0.05)',
              border: `1px solid ${isSmtpConfigured ? 'rgba(74, 222, 128, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`,
              borderRadius: '8px',
              padding: '12px',
              fontSize: '12px'
            }}>
              {isSmtpConfigured ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ color: 'var(--color-completed)', fontWeight: 'bold' }}>✓ SMTP Connected</span>
                  <span style={{ color: 'var(--text-muted)' }}>Sender: {profile.smtp.user}</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ color: 'var(--color-rejected)', fontWeight: 'bold' }}>✗ SMTP Offline</span>
                  <span style={{ color: 'var(--text-secondary)' }}>You must configure SMTP in the Profile tab to enable local bulk-sending.</span>
                </div>
              )}
            </div>

            {/* Live SMTP Log Console */}
            <div>
              <label>Transmission Console</label>
              <div style={{
                background: '#040714',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '12px',
                height: '180px',
                overflowY: 'auto',
                fontFamily: 'monospace',
                fontSize: '11px',
                color: 'var(--accent-secondary)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}>
                {consoleLogs.length === 0 ? (
                  <span style={{ color: 'var(--text-muted)' }}>Awaiting transmission...</span>
                ) : (
                  consoleLogs.map((log, index) => (
                    <div key={index} style={{
                      color: log.includes('SUCCESS') ? 'var(--color-completed)' : log.includes('ERROR') ? 'var(--color-rejected)' : 'var(--accent-secondary)'
                    }}>
                      {log}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Footer buttons inside the modal */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto' }}>
              <button 
                type="button" 
                className="btn btn-primary" 
                onClick={handleSendEmail} 
                disabled={isSending || !isSmtpConfigured}
                style={{ width: '100%' }}
              >
                {isSending ? 'Transmitting request...' : '⚡ Send Request Now'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={onClose} style={{ width: '100%' }}>
                Cancel
              </button>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
