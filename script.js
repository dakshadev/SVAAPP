/**
 * =========================================================
 * SynthVision Arena Frontend Utilities (script.js)
 * =========================================================
 * This module contains shared constants and utility functions 
 * used across the HTML files (index.html, portal.html).
 */

// --- Constants ---
export const MAX_RETRIES = 3;
export const MAX_CALLS = 30;
export const REDIRECT_LOGIN_PAGE = 'index.html';
export const REDIRECT_LIMIT_PAGE = 'limit.html';

/**
 * Utility function for exponential backoff retries on failed fetches.
 * Ensures robust communication with Vercel serverless functions.
 * @param {string} url - API endpoint URL.
 * @param {object} options - Fetch options (method, headers, body).
 * @param {number} retries - Remaining retry attempts (defaults to MAX_RETRIES).
 * @returns {Promise<Response>}
 */
export async function fetchWithRetry(url, options = {}, retries = MAX_RETRIES) {
    for (let i = 0; i < retries; i++) {
        try {
            const response = await fetch(url, options);
            if (response.ok) {
                return response;
            }
            // If response is not ok (e.g., 404, 500), throw error to trigger retry/catch
            throw new Error(`API returned status ${response.status}`);
        } catch (error) {
            console.error(`Attempt ${i + 1} failed for ${url}:`, error.message);
            if (i === retries - 1) {
                // Throw final error if all retries fail
                throw new Error(`Failed to connect to backend after ${retries} attempts.`);
            }
            const delay = Math.pow(2, i) * 1000; // Exponential backoff (1s, 2s, 4s)
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
}

/**
 * Displays a message to a designated message box element.
 * NOTE: The calling HTML file must define the 'messageBox' or 'statusMessage' element.
 * @param {HTMLElement} element - The target element to display the message in.
 * @param {string} msg - The message text.
 * @param {string} type - 'error', 'success', 'info', or 'warning'.
 */
export function displayMessage(element, msg, type = 'info') {
    let colorClass = 'text-gray-400';
    if (type === 'error') {
        colorClass = 'text-red-400 font-bold';
    } else if (type === 'success') {
        colorClass = 'text-lime-400 font-bold';
    } else if (type === 'warning') {
        colorClass = 'text-yellow-400 font-bold';
    }
    
    // Clear previous message content
    element.innerHTML = ''; 
    
    // Create new paragraph element and apply styling
    const p = document.createElement('p');
    p.className = `${colorClass} text-sm transition-opacity duration-300`;
    p.textContent = msg;

    element.appendChild(p);
}
