export const config = { runtime: 'nodejs' };



export default async (req, res) => {
    if (req.method === 'OPTIONS') {
        // Preflight support (in case browser does it)
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        return res.status(204).end();
    }
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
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
        if (!apiKey) return res.status(500).json({ error: 'Missing RUNWARE_API_KEY' });

        // Adjust endpoint/shape to your Runware REST docs (fields mirror SDK)
        const rwResp = await fetch('https://api.runware.ai/v1/image-inference', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                positivePrompt: prompt,
                model,
                width,
                height,
                steps,
                numberResults: 1
            })
        });

        if (!rwResp.ok) {
            const txt = await rwResp.text();
            return res.status(rwResp.status).json({ error: `Runware error: ${txt}` });
        }

        const rwJson = await rwResp.json();
        const imageURL = rwJson?.data?.[0]?.imageURL;
        if (!imageURL) return res.status(502).json({ error: 'Provider did not return imageURL' });

        const imgResp = await fetch(imageURL);
        if (!imgResp.ok) return res.status(502).json({ error: `Fetch image failed: ${imgResp.status}` });
        const buf = Buffer.from(await imgResp.arrayBuffer());
        const base64 = buf.toString('base64');

        return res.status(200).json({ image_data: base64, content_type: imgResp.headers.get('content-type') || 'image/png' });
    } catch (e) {
        console.error('api/generate error:', e);
        return res.status(500).json({ error: e.message || 'Generation failed' });
    }
};