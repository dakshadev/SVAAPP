import { kv } from '@vercel/kv';
import fs from 'fs';
import path from 'path';

export default async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        return res.status(405).json({ used: true, error: 'Method Not Allowed' });
    }

    const teamId = req.query.teamId ? req.query.teamId.toUpperCase() : null;
    if (!teamId) return res.status(400).json({ used: true, error: 'Team ID parameter is missing.' });

    try {
        // 1) Validate the team exists in the registry (optional but nice)
        let exists = true;
        try {
            const filePath = path.join(process.cwd(), 'teams.json');
            const data = fs.readFileSync(filePath, 'utf8');
            const teams = JSON.parse(data);
            exists = teams.some(t => t.id === teamId);
        } catch {
            // If teams.json not available in prod, skip registry validation
        }
        if (!exists) return res.status(404).json({ used: true, error: 'Team ID is not registered.' });

        // 2) Source of truth: KV usage flag
        const kvKey = `team:${teamId}:used`;
        const usedFlag = await kv.get(kvKey);

        return res.status(200).json({
            id: teamId,
            used: !!usedFlag,
            valid: true
        });
    } catch (error) {
        console.error(`API Error in check.js for ${teamId}:`, error.message);
        return res.status(500).json({ used: true, error: 'System error during team status lookup.' });
    }
};