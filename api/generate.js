export default async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        const body = typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');
        const prompt = body.prompt;
        const model = body.model || 'runware:100@1';

        if (!prompt) {
            return res.status(400).json({ error: 'Missing prompt' });
        }

        const apiKey = process.env.RUNWARE_API_KEY;
        if (!apiKey) {
            return res.status(500).json({ error: 'Missing RUNWARE_API_KEY' });
        }

        // Adjust to the exact Runware API if different in your account
        const rwResp = await fetch('https://api.runware.ai/v1/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                prompt: prompt,
                model: model,
                output_format: 'base64'
            })
        });

        if (!rwResp.ok) {
            const txt = await rwResp.text();
            return res.status(rwResp.status).json({ error: `Runware error: ${txt}` });
        }

        const rwJson = await rwResp.json();
        // Try common base64 locations; adjust if your provider returns a different schema
        const imageBase64 =
            rwJson.image ||
            (Array.isArray(rwJson.data) && rwJson.data[0] && (rwJson.data[0].b64_json || rwJson.data[0].image)) ||
            rwJson.image_base64;

        if (!imageBase64) {
            return res.status(502).json({ error: 'Image data missing from provider' });
        }

        return res.status(200).json({ image_data: imageBase64 });
    } catch (e) {
        return res.status(500).json({ error: e.message || 'Generation failed' });
    }
};