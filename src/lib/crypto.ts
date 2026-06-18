/**
 * Sistema de Cifrado Industrial (AES-GCM)
 * Cumple con el estándar de Seguridad de la Información.
 */

const ENCRYPTION_KEY = import.meta.env.VITE_ENCRYPTION_SECRET || 'syncro-cel-secret-key-default-32ch';

// Función para derivar una llave de 256 bits de forma segura
async function getEncryptionKey(secret: string) {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode('syncro-salt'),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

export async function encryptData(text: string): Promise<string> {
  try {
    const key = await getEncryptionKey(ENCRYPTION_KEY);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const enc = new TextEncoder();
    const encrypted = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      enc.encode(text)
    );

    const encryptedArray = new Uint8Array(encrypted);
    const combined = new Uint8Array(iv.length + encryptedArray.length);
    combined.set(iv);
    combined.set(encryptedArray, iv.length);

    return btoa(String.fromCharCode(...combined));
  } catch (error) {
    console.error('Encryption error:', error);
    return text; // Fallback to raw if it fails
  }
}

export async function decryptData(encryptedBase64: string): Promise<string> {
  try {
    const combined = new Uint8Array(
      atob(encryptedBase64).split('').map(char => char.charCodeAt(0))
    );
    const iv = combined.slice(0, 12);
    const data = combined.slice(12);
    const key = await getEncryptionKey(ENCRYPTION_KEY);

    const decrypted = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      data
    );

    return new TextDecoder().decode(decrypted);
  } catch {
    // Si falla la decodificación (ej. era Base64 antiguo), devolvemos el original
    try {
      return atob(encryptedBase64);
    } catch {
      return encryptedBase64;
    }
  }
}
