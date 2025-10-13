const { kv } = require('@vercel/kv');
const fs = require('fs');
const path = require('path');

export default async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ success: false, message: 'Method Not Allowed. Use POST.' });
    }

    try {
        const body = typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');
        const teamId = body.teamId ? body.teamId.toUpperCase() : null;

        if (!teamId) {
            return res.status(400).json({ success: false, message: 'Team ID is missing from the request body.' });
        }

        // Optional: confirm team exists in teams.json (defense-in-depth)
        try {
            const filePath = path.join(process.cwd(), 'teams.json');
            const data = fs.readFileSync(filePath, 'utf8');
            const teams = JSON.parse(data);
            const exists = teams.some(t => t.id === teamId);
            if (!exists) {
                return res.status(404).json({ success: false, message: 'Team ID not found.' });
            }
        } catch {
            // If teams.json missing in prod, skip this check
        }

        const kvKey = `team:${teamId}:used`;
        const already = await kv.get(kvKey);
        if (already) {
            return res.status(200).json({ success: true, message: 'Team ID was already marked as used.' });
        }

        await kv.set(kvKey, 'true');
        return res.status(200).json({ success: true, message: `Team ID ${teamId} successfully marked as used.` });
    } catch (e) {
        return res.status(500).json({ success: false, message: e.message || 'Failed to update team status.' });
    }
};