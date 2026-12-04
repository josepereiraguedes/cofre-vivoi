function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBuffer(base64url: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64url.length % 4)) % 4);
  const base64 = (base64url + padding).replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function isBiometricAvailable(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) {
    return false;
  }
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export async function registerBiometricPasskey(
  parentLabel: string
): Promise<{ ok: true; credentialId: string } | { ok: false; reason: string }> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) {
    return {
      ok: false,
      reason: 'Este navegador não oferece suporte à autenticação biométrica (WebAuthn). Use o PIN de 4 dígitos.',
    };
  }

  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = crypto.getRandomValues(new Uint8Array(16));

    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'Cofre Vivo',
        },
        user: {
          id: userId,
          name: parentLabel,
          displayName: `Responsável (${parentLabel})`,
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },
          { alg: -257, type: 'public-key' },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
        },
        timeout: 45000,
      },
    })) as PublicKeyCredential | null;

    if (!credential) {
      return { ok: false, reason: 'Cadastro biométrico cancelado.' };
    }

    return {
      ok: true,
      credentialId: bufferToBase64Url(credential.rawId),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message.includes('NotAllowedError') || message.includes('SecurityError')) {
      return {
        ok: false,
        reason:
          'A biometria do dispositivo foi bloqueada neste ambiente de visualização ou cancelada. O PIN de 4 dígitos continua ativo.',
      };
    }
    return {
      ok: false,
      reason:
        'Não foi possível ativar a biometria neste dispositivo. Use o PIN de 4 dígitos para proteger o acesso.',
    };
  }
}

export async function verifyBiometricPasskey(
  credentialId: string
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) {
    return {
      ok: false,
      reason: 'Biometria indisponível neste navegador. Digite seu PIN.',
    };
  }

  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [
          {
            id: base64UrlToBuffer(credentialId),
            type: 'public-key',
          },
        ],
        userVerification: 'required',
        timeout: 45000,
      },
    });

    if (!assertion) {
      return { ok: false, reason: 'Verificação biométrica não confirmada.' };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      reason: 'Não foi possível validar a biometria agora. Use o seu PIN de 4 dígitos.',
    };
  }
}
