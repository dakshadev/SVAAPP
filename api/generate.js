export const config = { runtime: 'nodejs' };

import { randomUUID } from 'crypto';

// Round/clamp to Runware constraints
function toValidDimension(value, fallback = 1024) {
  const num = Number.isFinite(value) ? Math.trunc(value) : fallback;
  const clamped = Math.min(2048, Math.max(128, num));
  const rounded = Math.round(clamped / 64) * 64;
  return Math.min(2048, Math.max(128, rounded));
}

function getApiKey() {
  const apiKeys = [
    process.env.RUNWARE_API_KEY_1,
    process.env.RUNWARE_API_KEY_2,
    process.env.RUNWARE_API_KEY_3,
    process.env.RUNWARE_API_KEY_4,
    process.env.RUNWARE_API_KEY_5
  ].filter(key => key); // Filter out undefined keys
  
  if (apiKeys.length === 0) {
    throw new Error('No API keys configured');
  }
  
  // Random selection
  const randomIndex = Math.floor(Math.random() * apiKeys.length);
  return apiKeys[randomIndex];
}

export default async (req, res) => {
  // Handle preflight (in case browser makes one)
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    // Robust JSON body parsing
    let bodyObj = {};
    if (req?.body && typeof req.body === 'object') {
      bodyObj = req.body;
    } else {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const raw = Buffer.concat(chunks).toString('utf8');
      bodyObj = raw ? JSON.parse(raw) : {};
    }

    const prompt = bodyObj?.prompt;
    const model = bodyObj?.model || 'runware:100@1';
    const width = toValidDimension(bodyObj?.width, 1024);
    const height = toValidDimension(bodyObj?.height, 1024);
    const steps = Number.isFinite(bodyObj?.steps) ? Math.trunc(bodyObj.steps) : 4;

    if (!prompt) {
      return res.status(400).json({ error: 'Missing prompt' });
    }

    const apiKey = getApiKey();
    if (!apiKey) {
      return res.status(500).json({ error: 'Missing RUNWARE_API_KEY' });
    }

    // 1) Kick off image inference (Runware requires an ARRAY payload + taskType + taskUUID)
    const requestUUID = randomUUID();
    const runwareReq = [{
      taskType: 'imageInference',
      taskUUID: requestUUID,
      positivePrompt: prompt,
      model,
      width,
      height,
      steps,
      numberResults: 1
    }];

    const rwResp = await fetch('https://api.runware.ai/v1/image-inference', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(runwareReq)
    });

    const providerText = await rwResp.text();
    let rwJson;
    try { rwJson = JSON.parse(providerText); } catch { rwJson = {}; }

    if (!rwResp.ok) {
      return res.status(rwResp.status).json({
        error: 'Runware error',
        provider_status: rwResp.status,
        provider_body: providerText
      });
    }

    // 2) Check immediate response; if no imageURL, poll get-response with taskUUID
    const first = rwJson?.data?.[0];
    let imageURL = first?.imageURL;
    let taskUUID = first?.taskUUID || requestUUID;

    if (!imageURL && taskUUID) {
      const maxAttempts = 6;
      const delayMs = 1500;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const resp = await fetch('https://api.runware.ai/v1/get-response', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify([{ taskType: 'getResponse', taskUUID }])
        });

        const txt = await resp.text();
        let json;
        try { json = JSON.parse(txt); } catch { json = {}; }

        const d = json?.data?.[0];
        if (d?.imageURL) {
          imageURL = d.imageURL;
          break;
        }
        await new Promise(r => setTimeout(r, delayMs));
      }
    }

    if (!imageURL) {
      return res.status(502).json({
        error: 'Image data missing from provider (no imageURL)',
        provider_body: rwJson
      });
    }

    // 3) Fetch the image URL and return base64 to the client
    const imgResp = await fetch(imageURL);
    if (!imgResp.ok) {
      return res.status(502).json({ error: `Fetch image failed: ${imgResp.status}` });
    }

    const arrayBuf = await imgResp.arrayBuffer();
    const base64 = Buffer.from(arrayBuf).toString('base64');
    const contentType = imgResp.headers.get('content-type') || 'image/png';

    return res.status(200).json({
      image_data: base64,
      content_type: contentType
    });
  } catch (e) {
    console.error('api/generate error:', e);
    return res.status(500).json({ error: e.message || 'Generation failed' });
  }
};