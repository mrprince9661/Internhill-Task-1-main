import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  Terminal, Play, Copy, Check, Shield, Code, Send,
  Cpu, FileJson, ArrowRight, CheckCircle2, AlertCircle
} from 'lucide-react';

export default function JwtPlaygroundView() {
  const { accessToken, tokenPayload, user } = useAuth();
  const { addToast } = useToast();

  const [selectedEndpoint, setSelectedEndpoint] = useState('/api/auth/me');
  const [method, setMethod] = useState('GET');
  const [includeAuthHeader, setIncludeAuthHeader] = useState(true);
  const [customToken, setCustomToken] = useState('');
  const [requestBody, setRequestBody] = useState('');
  const [responseStatus, setResponseStatus] = useState(null);
  const [responseTime, setResponseTime] = useState(null);
  const [responseHeaders, setResponseHeaders] = useState(null);
  const [responseJson, setResponseJson] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  // Parse JWT parts
  const tokenToInspect = customToken.trim() || accessToken || '';
  const parts = tokenToInspect ? tokenToInspect.split('.') : [];

  let decodedHeader = null;
  let decodedPayload = null;

  try {
    if (parts[0]) decodedHeader = JSON.parse(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
    if (parts[1]) decodedPayload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
  } catch (e) {
    // ignore parse error on tampered tokens
  }

  const endpointPresets = [
    { endpoint: '/api/auth/me', method: 'GET', desc: 'Protected: Validates active JWT & returns user profile', body: '' },
    { endpoint: '/api/user/activity', method: 'GET', desc: 'Protected: Returns recent security activity audit trail', body: '' },
    { endpoint: '/api/user/profile', method: 'PUT', desc: 'Protected: Updates authenticated user metadata', body: JSON.stringify({ name: user?.name || 'Tester', bio: 'Updated via API Playground' }, null, 2) },
    { endpoint: '/api/admin/stats', method: 'GET', desc: 'Protected (Admin/Manager only): Returns aggregate database statistics', body: '' },
    { endpoint: '/api/admin/users', method: 'GET', desc: 'Protected (Admin/Manager only): Returns all user records', body: '' },
    { endpoint: '/api/health', method: 'GET', desc: 'Public: System health and version check (No Auth needed)', body: '' }
  ];

  const handleSelectPreset = (preset) => {
    setSelectedEndpoint(preset.endpoint);
    setMethod(preset.method);
    setRequestBody(preset.body);
    setResponseJson(null);
    setResponseStatus(null);
  };

  const handleExecuteRequest = async () => {
    setIsLoading(true);
    setResponseJson(null);
    setResponseStatus(null);
    setResponseHeaders(null);

    const startTime = performance.now();
    const token = customToken.trim() || accessToken;

    const headers = {
      'Content-Type': 'application/json'
    };

    if (includeAuthHeader && token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const options = {
        method,
        headers
      };

      if (method !== 'GET' && requestBody) {
        options.body = requestBody;
      }

      const res = await fetch(selectedEndpoint, options);
      const endTime = performance.now();
      setResponseTime(Math.round(endTime - startTime));
      setResponseStatus(res.status);

      const headerObj = {};
      res.headers.forEach((v, k) => {
        headerObj[k] = v;
      });
      setResponseHeaders(headerObj);

      const data = await res.json().catch(() => ({ error: 'Unable to parse JSON response' }));
      setResponseJson(data);
    } catch (err) {
      const endTime = performance.now();
      setResponseTime(Math.round(endTime - startTime));
      setResponseStatus(0);
      setResponseJson({ error: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  const generateCurl = () => {
    const token = customToken.trim() || accessToken;
    let cmd = `curl -X ${method} "http://localhost:5000${selectedEndpoint}"`;
    cmd += ` \\\n  -H "Content-Type: application/json"`;
    if (includeAuthHeader && token) {
      cmd += ` \\\n  -H "Authorization: Bearer ${token}"`;
    }
    if (method !== 'GET' && requestBody) {
      cmd += ` \\\n  -d '${requestBody.replace(/\n/g, '')}'`;
    }
    return cmd;
  };

  const copyCurl = () => {
    navigator.clipboard.writeText(generateCurl());
    setCopiedCurl(true);
    addToast('cURL Copied', 'cURL command copied to clipboard', 'info');
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-cyan)' }}>
          <Terminal size={24} />
        </div>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>JWT Inspector & API Playground</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Inspect raw JSON Web Tokens, tamper with claims, and test protected API endpoints in real time
          </p>
        </div>
      </div>

      {/* Section 1: Visual JWT Decoder */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={18} color="var(--accent-primary)" />
            <span>Interactive JWT Dissector</span>
          </h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Format: <span style={{ color: '#fb7185' }}>Header</span>.<span style={{ color: '#c084fc' }}>Payload</span>.<span style={{ color: '#38bdf8' }}>Signature</span>
          </span>
        </div>

        {/* Encoded Token Strip */}
        <div style={{
          padding: '14px 18px',
          background: 'rgba(0, 0, 0, 0.5)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.84rem',
          wordBreak: 'break-all',
          lineHeight: '1.6',
          marginBottom: '20px'
        }}>
          {parts.length === 3 ? (
            <>
              <span style={{ color: '#fb7185', fontWeight: 600 }}>{parts[0]}</span>
              <span style={{ color: 'var(--text-muted)' }}>.</span>
              <span style={{ color: '#c084fc', fontWeight: 600 }}>{parts[1]}</span>
              <span style={{ color: 'var(--text-muted)' }}>.</span>
              <span style={{ color: '#38bdf8', fontWeight: 600 }}>{parts[2]}</span>
            </>
          ) : (
            <span style={{ color: 'var(--text-muted)' }}>No token available or invalid format</span>
          )}
        </div>

        {/* Decoded Triple Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          {/* Card 1: Header */}
          <div style={{
            background: 'rgba(244, 63, 94, 0.05)',
            border: '1px solid rgba(244, 63, 94, 0.25)',
            borderRadius: 'var(--radius-md)',
            padding: '16px'
          }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#fb7185', textTransform: 'uppercase', marginBottom: '8px' }}>
              1. Header (Algorithm & Token Type)
            </div>
            <pre style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-primary)', overflowX: 'auto' }}>
              {JSON.stringify(decodedHeader || { alg: 'HS256', typ: 'JWT' }, null, 2)}
            </pre>
          </div>

          {/* Card 2: Payload */}
          <div style={{
            background: 'rgba(168, 85, 247, 0.05)',
            border: '1px solid rgba(168, 85, 247, 0.25)',
            borderRadius: 'var(--radius-md)',
            padding: '16px'
          }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#c084fc', textTransform: 'uppercase', marginBottom: '8px' }}>
              2. Payload (User Identity & Expiration Claims)
            </div>
            <pre style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-primary)', overflowX: 'auto' }}>
              {JSON.stringify(decodedPayload || { error: 'No payload' }, null, 2)}
            </pre>
          </div>

          {/* Card 3: Signature */}
          <div style={{
            background: 'rgba(6, 182, 212, 0.05)',
            border: '1px solid rgba(6, 182, 212, 0.25)',
            borderRadius: 'var(--radius-md)',
            padding: '16px'
          }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase', marginBottom: '8px' }}>
              3. Verification Signature
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
              HMACSHA256(base64UrlEncode(header) + "." + base64UrlEncode(payload), secret_key)
            </div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: 'var(--radius-full)',
              background: 'rgba(16, 185, 129, 0.15)',
              color: 'var(--accent-emerald)',
              fontSize: '0.75rem',
              fontWeight: 700
            }}>
              <CheckCircle2 size={13} />
              <span>Signature Verified on Server</span>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Interactive API Tester */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Code size={18} color="var(--accent-cyan)" />
          <span>Interactive Protected Endpoint Tester</span>
        </h2>

        {/* Endpoint Presets Selector */}
        <div style={{ marginBottom: '18px' }}>
          <label className="input-label" style={{ marginBottom: '8px' }}>Select Endpoint Scenario:</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '8px' }}>
            {endpointPresets.map((p) => {
              const isSelected = selectedEndpoint === p.endpoint && method === p.method;
              return (
                <button
                  key={`${p.method}-${p.endpoint}`}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    border: isSelected ? '1px solid var(--accent-cyan)' : '1px solid var(--border-color)',
                    background: isSelected ? 'rgba(6, 182, 212, 0.15)' : 'var(--bg-input)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '2px 6px',
                      borderRadius: '4px',
                      background: p.method === 'GET' ? 'rgba(99, 102, 241, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                      color: p.method === 'GET' ? '#818cf8' : '#fbbf24',
                      fontFamily: 'var(--font-mono)'
                    }}>
                      {p.method}
                    </span>
                    <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                      {p.endpoint}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {p.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Request Controls */}
        <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: '10px', marginBottom: '16px', alignItems: 'center' }}>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            style={{
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              fontWeight: 700,
              fontFamily: 'var(--font-mono)'
            }}
          >
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="DELETE">DELETE</option>
          </select>

          <input
            type="text"
            className="custom-input no-icon"
            value={selectedEndpoint}
            onChange={(e) => setSelectedEndpoint(e.target.value)}
            style={{ fontFamily: 'var(--font-mono)' }}
          />

          <button
            onClick={handleExecuteRequest}
            disabled={isLoading}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <Send size={16} />
            <span>{isLoading ? 'Sending...' : 'Send Request'}</span>
          </button>
        </div>

        {/* Auth Header Toggle & Custom Token Override */}
        <div style={{
          padding: '14px',
          background: 'rgba(0,0,0,0.25)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
          marginBottom: '18px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={includeAuthHeader}
                onChange={(e) => setIncludeAuthHeader(e.target.checked)}
                style={{ cursor: 'pointer', width: '16px', height: '16px' }}
              />
              <span>Include <code>Authorization: Bearer &lt;token&gt;</code> Header</span>
            </label>
          </div>

          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label" style={{ fontSize: '0.78rem' }}>
              Custom Token Override (Leave blank to use current logged-in token; type invalid text to test 401 rejections):
            </label>
            <input
              type="text"
              className="custom-input no-icon"
              placeholder="Paste custom or expired JWT token here to test..."
              value={customToken}
              onChange={(e) => setCustomToken(e.target.value)}
              style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}
            />
          </div>
        </div>

        {/* Optional JSON Request Body Editor */}
        {method !== 'GET' && (
          <div className="input-group">
            <label className="input-label">Request Body (JSON)</label>
            <textarea
              className="custom-input no-icon"
              rows="3"
              value={requestBody}
              onChange={(e) => setRequestBody(e.target.value)}
              style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}
            />
          </div>
        )}

        {/* Response Viewer */}
        {responseStatus !== null && (
          <div style={{
            marginTop: '20px',
            padding: '16px',
            background: 'rgba(0, 0, 0, 0.6)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Status:</span>
                <span className={`badge ${
                  responseStatus >= 200 && responseStatus < 300
                    ? 'badge-success'
                    : responseStatus === 401 || responseStatus === 403
                    ? 'badge-admin'
                    : 'badge-manager'
                }`}>
                  {responseStatus} {responseStatus === 200 ? 'OK' : responseStatus === 401 ? 'UNAUTHORIZED' : responseStatus === 403 ? 'FORBIDDEN' : ''}
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  Latency: {responseTime}ms
                </span>
              </div>

              <button
                onClick={copyCurl}
                className="btn btn-secondary btn-sm"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                {copiedCurl ? <Check size={13} color="var(--accent-emerald)" /> : <Copy size={13} />}
                <span>{copiedCurl ? 'Copied' : 'Copy as cURL'}</span>
              </button>
            </div>

            <pre style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.84rem',
              color: responseStatus >= 200 && responseStatus < 300 ? '#38bdf8' : '#fb7185',
              overflowX: 'auto',
              maxHeight: '320px'
            }}>
              {JSON.stringify(responseJson, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
