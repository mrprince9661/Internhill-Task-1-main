import React from 'react';
import { Check, X } from 'lucide-react';

export function calculatePasswordStrength(password) {
  if (!password) return { score: 0, label: 'Empty', color: '#64748b', requirements: [] };

  const requirements = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Contains uppercase letter (A-Z)', met: /[A-Z]/.test(password) },
    { label: 'Contains lowercase letter (a-z)', met: /[a-z]/.test(password) },
    { label: 'Contains number (0-9)', met: /[0-9]/.test(password) },
    { label: 'Contains special symbol (!@#$%^&*)', met: /[^A-Za-z0-9]/.test(password) }
  ];

  const metCount = requirements.filter((r) => r.met).length;

  let score = 1;
  let label = 'Weak';
  let color = 'var(--accent-rose)';

  if (metCount === 5 && password.length >= 10) {
    score = 4;
    label = 'Very Strong';
    color = 'var(--accent-emerald)';
  } else if (metCount >= 4) {
    score = 3;
    label = 'Strong';
    color = 'var(--accent-cyan)';
  } else if (metCount >= 2) {
    score = 2;
    label = 'Moderate';
    color = 'var(--accent-amber)';
  }

  return { score, label, color, requirements };
}

export default function PasswordStrengthMeter({ password, showRequirements = true }) {
  if (!password) return null;

  const { score, label, color, requirements } = calculatePasswordStrength(password);

  return (
    <div style={{ marginTop: '8px', marginBottom: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', fontSize: '0.8rem' }}>
        <span style={{ color: 'var(--text-muted)' }}>Password Strength</span>
        <span style={{ color: color, fontWeight: 700 }}>{label}</span>
      </div>

      <div style={{ display: 'flex', gap: '4px', height: '5px', width: '100%', marginBottom: '10px' }}>
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            style={{
              flex: 1,
              height: '100%',
              borderRadius: '3px',
              backgroundColor: step <= score ? color : 'rgba(255, 255, 255, 0.08)',
              transition: 'background-color 0.3s ease'
            }}
          />
        ))}
      </div>

      {showRequirements && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '6px', fontSize: '0.75rem' }}>
          {requirements.map((req, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                color: req.met ? 'var(--text-primary)' : 'var(--text-muted)'
              }}
            >
              {req.met ? (
                <span style={{ color: 'var(--accent-emerald)', display: 'flex' }}><Check size={13} strokeWidth={3} /></span>
              ) : (
                <span style={{ color: 'var(--text-muted)', display: 'flex' }}><X size={13} strokeWidth={2} /></span>
              )}
              <span>{req.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
