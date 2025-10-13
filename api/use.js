import { kv } from '@vercel/kv';

export default async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ success: false, message: 'Method Not Allowed. Use POST.' });
    }

    try {
        const body = typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');
        const teamId = body.teamId ? body.teamId.toUpperCase() : null;
        if (!teamId) return res.status(400).json({ success: false, message: 'Team ID is missing from the request body.' });

        const kvKey = `team:${teamId}:used`;
        // SET with NX ensures only the first request succeeds
        const result = await kv.set(kvKey, 'true', { nx: true });
        if (result !== 'OK') {
            // Key already existed => already used
            return res.status(200).json({ success: true, message: 'Team ID was already marked as used.' });
        }
        return res.status(200).json({ success: true, message: `Team ID ${teamId} successfully marked as used.` });
    } catch (e) {
        console.error('api/use error:', e);
        return res.status(500).json({ success: false, message: e.message || 'Failed to update team status.' });
    }
};