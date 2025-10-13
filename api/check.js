import fs from 'fs';
import path from 'path';

export default (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        return res.status(405).json({ used: true, error: 'Method Not Allowed' });
    }

    const teamId = req.query.teamId ? req.query.teamId.toUpperCase() : null;
    if (!teamId) {
        return res.status(400).json({ used: true, error: 'Team ID parameter is missing.' });
    }

    try {
        const filePath = path.join(process.cwd(), 'teams.json');
        const data = fs.readFileSync(filePath, 'utf8');
        const teams = JSON.parse(data);

        const team = teams.find(t => t.id === teamId);
        if (!team) {
            return res.status(404).json({ used: true, error: 'Team ID is not registered.' });
        }

        return res.status(200).json({
            id: teamId,
            used: team.used,
            valid: true
        });
    } catch (error) {
        console.error(`API Error in check.js for ${teamId}:`, error.message);
        return res.status(500).json({ used: true, error: 'System error during team status lookup.' });
    }
};