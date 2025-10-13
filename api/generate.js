export const config = { runtime: 'nodejs' };
export default async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        // Unified body parsing (Edge or Node)
        let bodyObj = {};
        // Edge runtime: req is a Web Request-like object (has headers.get)
        if (req && typeof req.headers?.get === 'function' && typeof req.json === 'function') {
            bodyObj = await req.json();
        } else if (req?.body && typeof req.body === 'object') {
            // Node.js: body already parsed
            bodyObj = req.body;
        } else {
            // Node.js: read raw stream
            const chunks = [];
            for await (const chunk of req) chunks.push(chunk);
            const raw = Buffer.concat(chunks).toString('utf8');
            bodyObj = raw ? JSON.parse(raw) : {};
        }

        const prompt = bodyObj?.prompt;
        const model = bodyObj?.model || 'runware:100@1';
        if (!prompt) {
            return res.status(400).json({ error: 'Missing prompt' });
        }

        const apiKey = process.env.RUNWARE_API_KEY;
        if (!apiKey) {
            return res.status(500).json({ error: 'Missing RUNWARE_API_KEY' });
        }

        const rwResp = await fetch('https://api.runware.ai/v1/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({ prompt, model, output_format: 'base64' })
        });

        if (!rwResp.ok) {
            const txt = await rwResp.text();
            return res.status(rwResp.status).json({ error: `Runware error: ${txt}` });
        }

        const rwJson = await rwResp.json();
        const imageBase64 =
            rwJson.image ||
            (Array.isArray(rwJson.data) && rwJson.data[0] && (rwJson.data[0].b64_json || rwJson.data[0].image)) ||
            rwJson.image_base64;

        if (!imageBase64) {
            return res.status(502).json({ error: 'Image data missing from provider' });
        }

        return res.status(200).json({ image_data: imageBase64 });
    } catch (e) {
        console.error('api/generate error:', e);
        return res.status(500).json({ error: e.message || 'Generation failed' });
    }
};