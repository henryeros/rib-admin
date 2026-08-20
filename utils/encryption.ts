import CryptoJS from 'crypto-js';
import axios from 'axios';
import { encryptForServer, decryptFromServerResponse } from '../crypto/hybrid';
import { APP_ID, APP_KEY } from './secret';

// ========================================
// CONSTANTS & CONFIG
// ========================================

const SERVER_PUBLIC_KEY_KEY = 'server_public_key';
const SERVER_PUBLIC_KEY_TIMESTAMP_KEY = 'server_public_key_timestamp';
const CACHE_VALID_DURATION_HOURS = 24;

const getEnvValue = (key: string, defaultValue: any) => {
    if (typeof window !== 'undefined' && (window as any).config && (window as any).config[key] !== undefined) {
        return (window as any).config[key];
    }
    return process.env[key] || defaultValue;
};

const ENCRYPTION_ENABLED = getEnvValue('NEXT_PUBLIC_ENABLE_ENCRYPTION', process.env.NEXT_PUBLIC_ENABLE_ENCRYPTION) !== 'false';
// Set to true to see decrypted payloads and responses in console (set to false to disable)
const DEBUG_ENCRYPTION = getEnvValue('NEXT_PUBLIC_SHOW_LOGS', process.env.NEXT_PUBLIC_SHOW_LOGS) === 'true' || getEnvValue('NEXT_PUBLIC_SHOW_LOGS', false) === true;

/**
 * Debug logger for encryption - logs payloads and responses in a readable format
 */
export function debugLog(label: string, data?: any, endpoint: string = '') {
    if (DEBUG_ENCRYPTION) {
        const groupLabel = endpoint ? `🔐 [${label}] - ${endpoint}` : `🔐 [${label}]`;
        console.groupCollapsed(groupLabel);
        if (data) {
            console.log('📦 Data:', data);
        }
        console.log('🕒 Timestamp:', new Date().toISOString());
        console.groupEnd();
    }
}

// Default Server Key (Fallback)
const DEFAULT_SERVER_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAv+4J/Gpvyh27/Hys7UrR
+OAvMqLd87fjzoeQQD0g6gQmgw7gKEhrmLw9OQAxBx69ziqLbyM2UrRveke6fx2r
paCAPxopoPLZ6AFJ4+m9dH+mKoF1abGkarqnLvwoctdiuyZ7qUlcEmB8Z25ZJfc4
BjF1cMq2pKF7btNotzi7Tf7t+3+Xy+5+4ehhoS6EC6rf4CEehrr0mZBj+9iwgf9v
JR/J9I9d8dSVIBNMi9EqO0kz9NLaD9VEIIq/idaWYzjS28ndLhrComTEP/d1B5lE
dZ/XTI5w1PN/MwVsqnzn3PZ1aAqg3u4V/oFht3he/1K2ckWwcOZrqri/xjw/9x13
rQIDAQAB
-----END PUBLIC KEY-----`;

// ========================================
// MAIN EXPORTS
// ========================================

/**
 * Encrypts payload using Hybrid Encryption logic.
 * Returns { encryptedData: { EncryptedKey, EncryptedData, IV }, aesKey: CryptoKey }
 * The aesKey MUST be stored/held by the caller to decrypt the subsequent response.
 */
export async function hybridEncrypt(data: any, endpoint: string = '') {
    if (!ENCRYPTION_ENABLED) {
        return { encryptedData: JSON.stringify(data), aesKey: null };
    }

    try {
        debugLog('ORIGINAL PAYLOAD (Before Encryption)', data, endpoint);
        await ensureReady();

        let serverKeyPem = localStorage.getItem(SERVER_PUBLIC_KEY_KEY) || DEFAULT_SERVER_PUBLIC_KEY;

        let result;
        try {
            // Helper expects plaintext string
            const jsonStr = JSON.stringify(data);
            result = await encryptForServer(jsonStr, serverKeyPem);
        } catch (e) {
            result = await encryptForServer(JSON.stringify(data), DEFAULT_SERVER_PUBLIC_KEY);
        }

        // Helper return: { encryptedAESKey, iv, cipherText, tag, aesKey }
        // Construct Payload (PascalCase/standardized for Backend)
        const encryptedData = {
            encryptedAESKey: result.encryptedAESKey,
            iv: result.iv,
            cipherText: result.cipherText,
            tag: result.tag
        };

        const finalResult = {
            encryptedData: encryptedData,
            aesKey: result.aesKey
        };

        debugLog('ENCRYPTED PAYLOAD (Sent to Server)', { note: 'Payload encrypted successfully', keys: Object.keys(encryptedData) }, endpoint);
        return finalResult;

    } catch (error: any) {
        console.error('Hybrid Encryption Failed:', DEBUG_ENCRYPTION ? error : error.message);
        throw error;
    }
}

/**
 * Decrypts server response using the AES key that was generated during the request.
 * @param {Object|String} encryptedPayload - The response from the server
 * @param {CryptoKey} aesKey - The AES key used to encrypt the request (must be reused for decryption)
 * @param {String} endpoint - Endpoint name for debugging
 */
export async function hybridDecrypt(encryptedPayload: any, aesKey: any, endpoint: string = '') {
    if (!ENCRYPTION_ENABLED) {
        return typeof encryptedPayload === 'string' ? JSON.parse(encryptedPayload) : encryptedPayload;
    }

    try {
        if (!aesKey) {
            throw new Error('Hybrid Decryption: AES Key is missing. Cannot decrypt response.');
        }

        let payloadObj = encryptedPayload;
        if (typeof encryptedPayload === 'string') {
            try {
                payloadObj = JSON.parse(encryptedPayload);
            } catch (e) {
                console.error('Hybrid Decryption: Failed to parse string payload', e);
                throw new Error('Invalid JSON payload for decryption');
            }
        }

        // Helper `decryptFromServerResponse` now handles "iv" vs "Iv" vs "IV" normalization internally
        // We just pass the object as-is.
        const plaintext = await decryptFromServerResponse(payloadObj, aesKey);

        let decryptedData;
        try {
            decryptedData = JSON.parse(plaintext);
        } catch (e) {
            decryptedData = plaintext;
        }

        debugLog('DECRYPTED RESPONSE (From Server)', decryptedData, endpoint);
        return decryptedData;

    } catch (error: any) {
        console.error('Hybrid Decryption Failed:', error);
        if (DEBUG_ENCRYPTION) {
            // Check for typical mismatch error
            if (error.name === 'OperationError') {
                console.error('Decryption operation failed. Tag mismatch or wrong key?');
            }
        }
        throw error;
    }
}

// ========================================
// RETAIL API ENCRYPTION (AES-256-CBC)
// ========================================
// Note: This relies on static keys. Usage in headers.js is noted.

const retailKey = CryptoJS.enc.Utf8.parse('9X$rVp#Lu@1F!3z^WqY6*KbmTg&Zp$4d');
const retailIv = CryptoJS.enc.Utf8.parse('A^8@r#Cw$T1m%Z7!');
const retailEncryptionStatus = true;

export function encrypt(response: any, endpoint: string = '') {
    if (retailEncryptionStatus) {
        debugLog('AES ORIGINAL PAYLOAD', response, endpoint);
        const dataToEncrypt = typeof response === 'string' ? response : JSON.stringify(response);
        const encrypted = CryptoJS.AES.encrypt(dataToEncrypt, retailKey, {
            iv: retailIv,
            mode: CryptoJS.mode.CBC,
            padding: CryptoJS.pad.Pkcs7
        });
        const result = encrypted.toString();
        debugLog('AES ENCRYPTED PAYLOAD', result, endpoint);
        return result;
    } else {
        return response;
    }
}

export function decrypt(response: any, endpoint: string = '') {
    if (retailEncryptionStatus) {
        const encryptedString = (response && typeof response === 'object' && response.data) ? response.data : response;
        if (!encryptedString || typeof encryptedString !== 'string') {
            return response;
        }
        debugLog('AES ENCRYPTED RESPONSE', encryptedString, endpoint);
        const decrypted = CryptoJS.AES.decrypt(encryptedString, retailKey, {
            iv: retailIv,
            mode: CryptoJS.mode.CBC,
            padding: CryptoJS.pad.Pkcs7
        });
        const result = decrypted.toString(CryptoJS.enc.Utf8);
        try {
            const parsedValue = JSON.parse(result);
            debugLog('AES DECRYPTED RESPONSE', parsedValue, endpoint);
            return parsedValue;
        } catch (error) {
            debugLog('AES DECRYPTED RESPONSE (parsing failed)', result, endpoint);
            return result;
        }
    } else {
        return response;
    }
}

// ========================================
// STATE MANAGEMENT & KEY GEN
// ========================================

async function ensureReady() {
    await refreshServerPublicKey();
}

async function refreshServerPublicKey() {
    const cachedKey = localStorage.getItem(SERVER_PUBLIC_KEY_KEY);
    const cachedTimestamp = localStorage.getItem(SERVER_PUBLIC_KEY_TIMESTAMP_KEY);

    // Force refresh if cached key looks suspiciously short or invalid (optional heuristic)
    // But stick to timestamp validity
    if (cachedKey && isCacheValid(cachedTimestamp)) {
        return;
    }

    try {
        // Use proxy/base URL configured in axios setup

        const url = 'http://10.4.1.8:8049/api/Key/public';
        //const url = `https://ribwebadminapi.tatumbank.com:8049/api/Key/public`;
        const response = await axios.get(url);
        if (response.status === 200) {
            const data = response.data;
            // Check for 'publicKeyPem' (User Demo) or 'publicKey' (Old) or plain string
            const key = data.publicKeyPem || data.publicKey || (typeof data === 'string' ? data : null);

            const dummyKey = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAh3rCI8Awty2t4zlzSRf8
GY1ovWiDmJDUTg5BouoqKveyPOuvd+sRQz2CDTGTt6ztSPJVKjfhxsQmK2GQe5uR
ZD3UrmAf4Iug9kSDDjZANRglJxvNSLTAyDHb842+ezaOsBDcNSTYyNA/qoaX52Qe
w4lS9jbrGBoy+ZfFG11XrtB04bzyeARokyAnl+arOCGTOigwBLlWR6XyR+Kgh8DD
NItPy+6kHKXYHeGmlY5nT084D5fkI/WgPEZ+HVZpo2MI1ZKt615lPbIUJVj3aLrl
e7v8Q5WwHGJAWCz3c8Pko/o9apDBMjDNO14kyiovdjP6apOM8feelL4PhqVHryg8
cQIDAQAB
-----END PUBLIC KEY-----`

            if (key && typeof key === 'string' && (key.includes('-----BEGIN PUBLIC KEY') || key.includes('-----BEGIN RSA PUBLIC KEY'))) {
                localStorage.setItem(SERVER_PUBLIC_KEY_KEY, key);
                localStorage.setItem(SERVER_PUBLIC_KEY_TIMESTAMP_KEY, Date.now().toString());
                return;
            } else {
                console.error('Fetched key format invalid:', key);
                // Clear cache if we got here, just in case
                localStorage.removeItem(SERVER_PUBLIC_KEY_KEY);
            }
        } else {
            console.error(`Failed to fetch Server Public Key: ${response.status}`);
        }
    } catch (e) {
        // console.error("Failed to refresh server key:", e); 
        // Use default fallback silently or log if critical
    }
}

function isCacheValid(timestampStr: string | null) {
    if (!timestampStr) return false;
    const timestamp = parseInt(timestampStr, 10);
    const age = Date.now() - timestamp;
    const validDurationMs = CACHE_VALID_DURATION_HOURS * 60 * 60 * 1000;
    return age < validDurationMs;
}
