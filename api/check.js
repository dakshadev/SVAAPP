const fs = require('fs');
const path = require('path');

/**
 * =========================================================
 * /api/check (Vercel Serverless Function)
 * =========================================================
 * Checks if a given Team ID exists and if it has already been used.
 * Expects: GET /api/check?teamId=TEAMXXX
 * Returns: { id: "TEAMXXX", used: boolean }
 */
export default (req, res) => {
    // 1. Ensure the request method is appropriate
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        // Return 405 Method Not Allowed
        return res.status(405).json({ used: true, error: 'Method Not Allowed' });
    }

    // 2. Extract teamId from query parameters and normalize it
    const teamId = req.query.teamId ? req.query.teamId.toUpperCase() : null;

    if (!teamId) {
        return res.status(400).json({ used: true, error: 'Team ID parameter is missing.' });
    }

    try {
        // 3. Resolve the path to teams.json, assuming it's in the project root.
        // NOTE: This file is READ-ONLY in a Vercel deployment.
        const filePath = path.join(process.cwd(), 'teams.json');
        
        // Read the list of teams (synchronous read)
        const data = fs.readFileSync(filePath, 'utf8');
        const teams = JSON.parse(data);

        // 4. Find the team by ID
        const team = teams.find(t => t.id === teamId);

        if (!team) {
            // Team ID not found (treat as used/invalid for security)
            return res.status(404).json({ used: true, error: 'Team ID is not registered.' });
        }

        // 5. Return the current status of the team
        // { used: true } means access denied; { used: false } means access granted (login flow continues)
        return res.status(200).json({ 
            id: teamId,
            used: team.used,
            valid: true
        });

    } catch (error) {
        // Log the error internally (e.g., file not found, JSON parse error)
        console.error(`API Error in check.js for ${teamId}:`, error.message);
        
        // Return a generic 500 error, treating the situation as 'used' to prevent misuse during outage
        return res.status(500).json({ used: true, error: 'System error during team status lookup.' });
    }
};
