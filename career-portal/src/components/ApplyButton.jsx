import React, { useState } from 'react';
import { startApplication } from '../lib/apply.js';
export default function ApplyButton({ code }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function apply() {
    setBusy(true);
    setError('');
    try { await startApplication(code); }
    catch (err) { setError(err.message); setBusy(false); }
  }
  return <><button type="button" className="btn s" disabled={busy} onClick={apply}>{busy ? 'Memproses...' : 'Lamar posisi'}</button>
    {error && <span role="alert" className="msg show er">{error}</span>}</>;
}