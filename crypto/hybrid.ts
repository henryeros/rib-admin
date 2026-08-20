/**
 * Base64 Helpers
 */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
}

/**
 * PEM to ArrayBuffer helper
 */
function pemToArrayBuffer(pem: string): ArrayBuffer {
    const b64 = pem
        .replace(/-----BEGIN PUBLIC KEY-----/g, '')
        .replace(/-----END PUBLIC KEY-----/g, '')
        .replace(/-----BEGIN RSA PUBLIC KEY-----/g, '')
        .replace(/-----END RSA PUBLIC KEY-----/g, '')
        .replace(/\s/g, '');
    return base64ToArrayBuffer(b64);
}

/**
 * Real Hybrid Encryption (RSA-OAEP + AES-GCM)
 */
export async function encryptForServer(jsonStr: string, serverKeyPem: string): Promise<any> {
    try {
        const crypto = window.crypto.subtle;

        // 1. Import RSA Public Key
        const publicKeyBuffer = pemToArrayBuffer(serverKeyPem);
        const rsaKey = await crypto.importKey(
            'spki',
            publicKeyBuffer,
            { name: 'RSA-OAEP', hash: 'SHA-256' },
            false,
            ['encrypt']
        );

        // 2. Generate Random AES Key (256-bit)
        const aesKey = await crypto.generateKey(
            { name: 'AES-GCM', length: 256 },
            true,
            ['encrypt', 'decrypt']
        );




        // 3. Generate IV (12 bytes for GCM)
        const iv = window.crypto.getRandomValues(new Uint8Array(12));

        // 4. Encrypt Data with AES-GCM
        const encoder = new TextEncoder();
        const dataBuffer = encoder.encode(jsonStr);
        const encryptedBuffer = await crypto.encrypt(
            { name: 'AES-GCM', iv },
            aesKey,
            dataBuffer
        );

        // AES-GCM in Web Crypto returns [ciphertext...tag] as one buffer
        const tagLength = 16;
        const ciphertext = encryptedBuffer.slice(0, encryptedBuffer.byteLength - tagLength);
        const tag = encryptedBuffer.slice(encryptedBuffer.byteLength - tagLength);

        // 5. Encrypt AES Raw Key with RSA
        const rawAesKey = await crypto.exportKey('raw', aesKey) as ArrayBuffer;
        const encryptedAesKeyBuffer = await crypto.encrypt(
            { name: 'RSA-OAEP' },
            rsaKey,
            rawAesKey
        );

        return {
            encryptedAESKey: arrayBufferToBase64(encryptedAesKeyBuffer),
            iv: arrayBufferToBase64(iv.buffer),
            cipherText: arrayBufferToBase64(ciphertext),
            tag: arrayBufferToBase64(tag),
            aesKey: aesKey // Return CryptoKey for response decryption
        };
    } catch (error) {
        console.error("Encryption implementation error:", error);
        throw error;
    }
}

export async function decryptFromServerResponse(payloadObj: any, aesKey: any): Promise<string> {
    try {
        const crypto = window.crypto.subtle;

        // Handle key variations (iv vs Iv vs IV)
        const ivB64 = payloadObj.iv || payloadObj.Iv || payloadObj.IV;
        const cipherTextB64 = payloadObj.cipherText || payloadObj.CipherText || payloadObj.Ciphertext || payloadObj.data || payloadObj.Data;
        const tagB64 = payloadObj.tag || payloadObj.Tag || payloadObj.TAG;

        if (!ivB64 || !cipherTextB64 || !tagB64) {
            // If it's not a hybrid response, return as is or handle error
            console.warn("Payload missing required encryption fields:", payloadObj);
            return typeof payloadObj === 'string' ? payloadObj : JSON.stringify(payloadObj);
        }

        const iv = new Uint8Array(base64ToArrayBuffer(ivB64));
        const cipherText = new Uint8Array(base64ToArrayBuffer(cipherTextB64));
        const tag = new Uint8Array(base64ToArrayBuffer(tagB64));

        // Reconstruct the ciphertext + tag buffer for Web Crypto
        const combined = new Uint8Array(cipherText.length + tag.length);
        combined.set(cipherText);
        combined.set(tag, cipherText.length);

        const decryptedBuffer = await crypto.decrypt(
            { name: 'AES-GCM', iv },
            aesKey,
            combined
        );

        const decoder = new TextDecoder();
        return decoder.decode(decryptedBuffer);
    } catch (error) {
        console.error("Decryption implementation error:", error);
        throw error;
    }
}
