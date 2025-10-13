// api/generate.js
import { randomUUID } from 'crypto';

export default async function handler(req, res) {
    // Handle CORS preflight request
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      return res.status(204).end();
    }
  
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }
  
    try {
      const { prompt, model, width, height, steps } = req.body;
      const apiKey = process.env.RUNWARE_API_KEY; // Make sure your API key is in .env

      function toValidDimension(value, fallback = 1024) {
        const num = Number.isFinite(value) ? Math.trunc(value) : fallback;
        const clamped = Math.min(2048, Math.max(128, num));
        // round to nearest multiple of 64
        const rounded = Math.round(clamped / 64) * 64;
        // ensure still within bounds after rounding
        return Math.min(2048, Math.max(128, rounded));
      }
      
      const safeWidth = toValidDimension(width);
      const safeHeight = toValidDimension(height);
  
      // Build the provider request as an array of one object
      const runwareReq = [{
        taskType: 'imageInference', 
        taskUUID: randomUUID(),
        positivePrompt: prompt,
        model,
        width: safeWidth,
        height: safeHeight,
        steps,
        numberResults: 1
      }];
  
      const rwResp = await fetch('https://api.runware.ai/v1/image-inference', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${apiKey}` // if you get 401, try 'X-API-Key': apiKey
        },
        body: JSON.stringify(runwareReq) // NOTE: array, not object
      });
  
      if (!rwResp.ok) {
        const errText = await rwResp.text();
        return res.status(rwResp.status).json({ error: errText });
      }
  
      const data = await rwResp.json();
      res.status(200).json(data);
  
    } catch (err) {
      console.error('Error generating image:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }