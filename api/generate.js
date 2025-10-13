export const config = { runtime: 'nodejs' };

import { Runware } from '@runware/sdk';

// Helper: fetch image URL and return base64
async function fetchAsBase64(url) {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`Fetch image failed: ${resp.status}`);
    const arrayBuf = await resp.arrayBuffer();
    // Convert to base64
    const base64 = Buffer.from(arrayBuf).toString('base64');
    // Try to preserve content-type if available, else assume png
    const contentType = resp.headers.get('content-type') || 'image/png';
    return { base64, contentType };
}

export default async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        // Robust body parsing for Node runtime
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
        const width = bodyObj?.width || 1024;
        const height = bodyObj?.height || 1024;
        const steps = bodyObj?.steps || 30;

        if (!prompt) {
            return res.status(400).json({ error: 'Missing prompt' });
        }

        const apiKey = process.env.RUNWARE_API_KEY;
        if (!apiKey) {
            return res.status(500).json({ error: 'Missing RUNWARE_API_KEY' });
        }

        const runware = new Runware({ apiKey });

        // Use the official SDK call (note: uses positivePrompt and returns URLs)
        const response = await runware.imageInference({
            positivePrompt: prompt,
            model,
            width,
            height,
            steps,
            numberResults: 1
        });

        const imageURL = response?.data?.[0]?.imageURL;
        if (!imageURL) {
            return res.status(502).json({ error: 'Provider did not return imageURL' });
        }

        // Convert to base64 so the existing frontend keeps working
        const { base64, contentType } = await fetchAsBase64(imageURL);

        return res.status(200).json({
            image_data: base64,
            content_type: contentType
        });
    } catch (e) {
        console.error('api/generate error:', e);
        return res.status(500).json({ error: e.message || 'Generation failed' });
    }
};