import axios from "axios";
import { hybridEncrypt, hybridDecrypt } from "./encryption";

const getEnvValue = (key: string, defaultValue: any) => {
    if (typeof window !== 'undefined' && (window as any).config && (window as any).config[key] !== undefined) {
        return (window as any).config[key];
    }
    return process.env[key] || defaultValue;
};

const BASE_URL = getEnvValue('NEXT_PUBLIC_BASE_URL', process.env.NEXT_PUBLIC_BASE_URL);
const SHOW_LOGS = getEnvValue('NEXT_PUBLIC_SHOW_LOGS', process.env.NEXT_PUBLIC_SHOW_LOGS) === 'true' || getEnvValue('NEXT_PUBLIC_SHOW_LOGS', false) === true;

interface ApiRequestOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    payload?: any;
    headers?: any;
    skipAuth?: boolean;
}

function logoutUser() {
    if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
    }
}

function isTokenExpired(token: string): boolean {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (!payload.exp) return false;
        // exp is in seconds, Date.now() is in ms
        return Date.now() >= payload.exp * 1000;
    } catch {
        return true;
    }
}

function getAuthToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token');
}

export async function apiRequest(endpoint: string, options: ApiRequestOptions = {}) {
    const { method = 'POST', payload, headers = {}, skipAuth = false } = options;
    const url = `${BASE_URL}/${endpoint}`;

    // Check token and expiry for protected routes
    if (!skipAuth) {
        const token = getAuthToken();
        if (token) {
            if (isTokenExpired(token)) {
                if (SHOW_LOGS) {
                    console.warn('🔒 [Auth] Token expired, logging out.');
                }
                logoutUser();
                return;
            }
            headers['Authorization'] = `Bearer ${token}`;
        }
    }

    let aesKey: any = null;

    try {
        let finalPayload = payload;
        const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;

        if (payload && method !== 'GET') {
            if (isFormData) {
                // Skip hybrid encryption for FormData
            } else {
                const encryptionResult = await hybridEncrypt(payload, endpoint);
                finalPayload = encryptionResult.encryptedData;
                aesKey = encryptionResult.aesKey;
            }
        }

        const response = await axios({
            url,
            method,
            data: finalPayload,
            headers: {
                ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
                ...headers
            }
        });

        if (response.data && aesKey) {
            const decryptedResponse = await hybridDecrypt(response.data, aesKey, endpoint);
            return decryptedResponse;
        }

        return response.data;
    } catch (error: any) {
        // Attempt to decrypt custom error response if available
        if (error.response?.data && aesKey) {
            try {
                const decryptedErrorData = await hybridDecrypt(error.response.data, aesKey, endpoint);
                error.response.data = decryptedErrorData;
            } catch (decryptionError) {
                if (SHOW_LOGS) {
                    console.error(`[⚠️ API Error Decryption Failed] - ${endpoint}`, decryptionError);
                }
            }
        }

        // Auto-logout on 401 Unauthorized (token expired/invalid on server)
        if (error.response?.status === 401) {
            if (SHOW_LOGS) {
                console.warn('🔒 [Auth] Received 401, logging out.');
            }
            logoutUser();
            return;
        }

        if (SHOW_LOGS) {
            console.error(`❌ [API Error] - ${endpoint}`, error.response?.data || error.message);
        }
        throw error;
    }
}
