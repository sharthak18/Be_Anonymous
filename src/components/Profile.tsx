import React, { useState } from 'react';
import type { UserProfile, PersonalProfile, SMTPConfig } from '../types';

interface ProfileProps {
  profile: UserProfile;
  onSaveProfile: (profile: UserProfile) => Promise<boolean>;
  onTriggerToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export const Profile: React.FC<ProfileProps> = ({ profile, onSaveProfile, onTriggerToast }) => {
  const [personal, setPersonal] = useState<PersonalProfile>({ ...profile.personal });
  const [smtp, setSmtp] = useState<SMTPConfig>({ ...profile.smtp });
  const [isSaving, setIsSaving] = useState(false);
  const [isTestingSmtp, setIsTestingSmtp] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // Field change handlers
  const handlePersonalChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setPersonal(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSmtpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setSmtp(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? parseInt(value) || 0 : value
    }));
  };

  // Multi-field email handlers
  const handleEmailChange = (index: number, val: string) => {
    const newEmails = [...personal.emails];
    newEmails[index] = val;
    setPersonal(prev => ({ ...prev, emails: newEmails }));
  };

  const addEmailField = () => {
    setPersonal(prev => ({ ...prev, emails: [...prev.emails, ''] }));
  };

  const removeEmailField = (index: number) => {
    if (personal.emails.length <= 1) return;
    const newEmails = personal.emails.filter((_, i) => i !== index);
    setPersonal(prev => ({ ...prev, emails: newEmails }));
  };

  // Multi-field phone handlers
  const handlePhoneChange = (index: number, val: string) => {
    const newPhones = [...personal.phones];
    newPhones[index] = val;
    setPersonal(prev => ({ ...prev, phones: newPhones }));
  };

  const addPhoneField = () => {
    setPersonal(prev => ({ ...prev, phones: [...prev.phones, ''] }));
  };

  const removePhoneField = (index: number) => {
    if (personal.phones.length <= 1) return;
    const newPhones = personal.phones.filter((_, i) => i !== index);
    setPersonal(prev => ({ ...prev, phones: newPhones }));
  };

  // Trigger Save
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const cleanPersonal = {
        ...personal,
        emails: personal.emails.filter(email => email.trim() !== ''),
        phones: personal.phones.filter(phone => phone.trim() !== '')
      };
      
      const success = await onSaveProfile({ personal: cleanPersonal, smtp });
      if (success) {
        onTriggerToast('Profile and SMTP configuration saved successfully!', 'success');
      } else {
        onTriggerToast('Failed to save profile details.', 'error');
      }
    } catch (err) {
      console.error(err);
      onTriggerToast('An unexpected error occurred.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Trigger SMTP Test
  const handleTestSmtp = async () => {
    if (!smtp.host || !smtp.user || !smtp.pass) {
      onTriggerToast('Please fill out SMTP Host, Username, and Password to run a test.', 'error');
      return;
    }
    
    setIsTestingSmtp(true);
    setSmtpTestResult(null);
    try {
      const res = await fetch('/api/smtp/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(smtp)
      });
      
      const data = await res.json();
      if (data.success) {
        setSmtpTestResult({ success: true, message: data.message });
        onTriggerToast('SMTP Connection Verified!', 'success');
      } else {
        setSmtpTestResult({ success: false, message: data.message });
        onTriggerToast('SMTP Connection Failed.', 'error');
      }
    } catch (err: any) {
      setSmtpTestResult({ success: false, message: err.message || 'Network request failed' });
      onTriggerToast('Failed to contact local SMTP checker backend.', 'error');
    } finally {
      setIsTestingSmtp(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '32px', color: 'var(--text-primary)', marginBottom: '8px' }}>Privacy Profile</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage the personal identification information data brokers use to track you, and set up local mailing options.</p>
        </div>
        <button type="submit" className="btn btn-primary" disabled={isSaving} style={{ minWidth: '150px' }}>
          {isSaving ? 'Saving...' : 'Save Profile'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', alignItems: 'start', flexWrap: 'wrap' }}>
        
        {/* Left Side: Personal PII */}
        <div className="glass-panel" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h2 style={{ fontSize: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--accent-secondary)' }}>
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
            Personal Details (PII)
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label>First Name</label>
              <input type="text" name="firstName" value={personal.firstName} onChange={handlePersonalChange} placeholder="John" required />
            </div>
            <div>
              <label>Last Name</label>
              <input type="text" name="lastName" value={personal.lastName} onChange={handlePersonalChange} placeholder="Doe" required />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label>Date of Birth</label>
              <input type="date" name="dob" value={personal.dob} onChange={handlePersonalChange} />
            </div>
            <div>
              <label>Jurisdiction (Legislation)</label>
              <select name="jurisdiction" value={personal.jurisdiction} onChange={handlePersonalChange}>
                <option value="CCPA">CCPA (California / US Resident)</option>
                <option value="GDPR">GDPR (EU / UK Resident)</option>
                <option value="General">General Privacy Act (Other)</option>
              </select>
            </div>
          </div>

          {/* Dynamic Emails Fields */}
          <div>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              Associated Emails
              <button type="button" onClick={addEmailField} style={{ background: 'none', border: 'none', color: 'var(--accent-secondary)', fontSize: '12px', cursor: 'pointer', fontWeight: 'bold' }}>+ Add Email</button>
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {personal.emails.map((email, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '8px' }}>
                  <input type="email" value={email} onChange={(e) => handleEmailChange(idx, e.target.value)} placeholder="your.email@example.com" required />
                  <button type="button" onClick={() => removeEmailField(idx)} disabled={personal.emails.length <= 1} style={{ padding: '0 12px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--color-rejected)', cursor: 'pointer' }}>✕</button>
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic Phones Fields */}
          <div>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              Associated Phones
              <button type="button" onClick={addPhoneField} style={{ background: 'none', border: 'none', color: 'var(--accent-secondary)', fontSize: '12px', cursor: 'pointer', fontWeight: 'bold' }}>+ Add Phone</button>
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {personal.phones.map((phone, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '8px' }}>
                  <input type="text" value={phone} onChange={(e) => handlePhoneChange(idx, e.target.value)} placeholder="+1 (555) 019-2834" />
                  <button type="button" onClick={() => removePhoneField(idx)} disabled={personal.phones.length <= 1} style={{ padding: '0 12px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--color-rejected)', cursor: 'pointer' }}>✕</button>
                </div>
              ))}
            </div>
          </div>

          {/* Address structure */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
            <div>
              <label>City</label>
              <input type="text" name="city" value={personal.city} onChange={handlePersonalChange} placeholder="San Francisco" />
            </div>
            <div>
              <label>State / Province</label>
              <input type="text" name="state" value={personal.state} onChange={handlePersonalChange} placeholder="CA" />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label>Zip / Postal Code</label>
              <input type="text" name="zipCode" value={personal.zipCode} onChange={handlePersonalChange} placeholder="94103" />
            </div>
            <div>
              <label>Country</label>
              <input type="text" name="country" value={personal.country} onChange={handlePersonalChange} placeholder="United States" />
            </div>
          </div>
        </div>

        {/* Right Side: SMTP credentials */}
        <div className="glass-panel" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h2 style={{ fontSize: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--accent-primary)' }}>
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
            SMTP Email Settings (Automation)
          </h2>

          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.5' }}>
            Configure your local SMTP details to send automated opt-out requests directly from your personal address. This ensures brokers receive genuine requests from you, yielding higher compliance.
          </p>

          <div>
            <label>Sender Full Name</label>
            <input type="text" name="senderName" value={smtp.senderName} onChange={handleSmtpChange} placeholder="John Doe" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
            <div>
              <label>SMTP Host</label>
              <input type="text" name="host" value={smtp.host} onChange={handleSmtpChange} placeholder="smtp.gmail.com" />
            </div>
            <div>
              <label>SMTP Port</label>
              <input type="number" name="port" value={smtp.port} onChange={handleSmtpChange} placeholder="587" />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', alignItems: 'center', padding: '4px 0' }}>
            <div>
              <label>SMTP Username</label>
              <input type="text" name="user" value={smtp.user} onChange={handleSmtpChange} placeholder="john.doe@gmail.com" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', height: '100%', paddingTop: '18px' }}>
              <input type="checkbox" id="secure" name="secure" checked={smtp.secure} onChange={handleSmtpChange} style={{ width: '20px', height: '20px', cursor: 'pointer' }} />
              <label htmlFor="secure" style={{ margin: 0, cursor: 'pointer' }}>Use SSL (Port 465)</label>
            </div>
          </div>

          <div>
            <label>SMTP Password / App Password</label>
            <input type="password" name="pass" value={smtp.pass} onChange={handleSmtpChange} placeholder="••••••••••••••••" />
          </div>

          {/* App Password Instructions banner */}
          <div style={{ background: 'var(--bg-secondary)', borderRadius: '8px', padding: '12px', border: '1px solid var(--border-color)', fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <strong>💡 How to generate App Passwords:</strong>
            <ul style={{ paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <li><strong>Gmail:</strong> Enable 2FA, go to Google Account &gt; Security &gt; App Passwords. Generate an app password for 'Mail'.</li>
              <li><strong>Outlook / Hotmail:</strong> Go to Microsoft Account &gt; Security &gt; Advanced Security &gt; App Passwords.</li>
              <li><strong>Custom domains / cPanel:</strong> Use the standard mail SMTP password configured in your cPanel dashboard.</li>
            </ul>
          </div>

          {/* Test connection results */}
          {smtpTestResult && (
            <div style={{
              padding: '12px',
              borderRadius: '8px',
              border: `1px solid ${smtpTestResult.success ? 'rgba(74, 222, 128, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
              background: smtpTestResult.success ? 'rgba(74, 222, 128, 0.05)' : 'rgba(239, 68, 68, 0.05)',
              fontSize: '13px',
              color: smtpTestResult.success ? 'var(--color-completed)' : 'var(--color-rejected)'
            }}>
              {smtpTestResult.success ? '✓ ' : '✗ '} {smtpTestResult.message}
            </div>
          )}

          <button type="button" onClick={handleTestSmtp} disabled={isTestingSmtp} className="btn btn-secondary" style={{ width: '100%' }}>
            {isTestingSmtp ? 'Testing connection...' : 'Test SMTP Connection'}
          </button>
        </div>

      </div>
    </form>
  );
};
