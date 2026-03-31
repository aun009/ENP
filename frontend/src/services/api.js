const BASE = 'http://127.0.0.1:5000';

export async function processImage(base64Image) {
  const res = await fetch(`${BASE}/api/process-image`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: base64Image }),
  });
  if (!res.ok) throw new Error('Backend error: ' + res.status);
  return res.json();
}

export async function issueChallan(payload) {
  const res = await fetch(`${BASE}/api/issue-challan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Challan error: ' + res.status);
  return res.json();
}

export async function getStats() {
  const res = await fetch(`${BASE}/api/stats`);
  if (!res.ok) throw new Error('Stats error: ' + res.status);
  return res.json();
}
