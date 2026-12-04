import { useState, useEffect, useCallback } from 'react';
import { Delete, Fingerprint, Lock, X } from 'lucide-react';
import { SecuritySettings } from '../types';
import { verifyBiometricPasskey } from '../utils/webauthn';

interface ParentAuthModalProps {
  isOpen: boolean;
  reason?: string;
  security: SecuritySettings;
  onClose: () => void;
  onUnlockSuccess: () => void;
}

export function ParentAuthModal({
  isOpen,
  reason,
  security,
  onClose,
  onUnlockSuccess,
}: ParentAuthModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isCheckingBio, setIsCheckingBio] = useState(false);

  const resetAndClose = useCallback(() => {
    setPinInput('');
    setErrorMessage('');
    onClose();
  }, [onClose]);

  const submitPin = useCallback(
    (candidate: string) => {
      if (candidate === security.pin) {
        setPinInput('');
        setErrorMessage('');
        onUnlockSuccess();
      } else {
        setErrorMessage('PIN incorreto. Tente novamente.');
        setPinInput('');
      }
    },
    [onUnlockSuccess, security.pin]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      setErrorMessage('');
      setPinInput((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          setTimeout(() => submitPin(next), 90);
        }
        return next;
      });
    },
    [submitPin]
  );

  const handleBackspace = useCallback(() => {
    setErrorMessage('');
    setPinInput((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        resetAndClose();
      } else if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, resetAndClose, handleDigit, handleBackspace]);

  const handleBiometricAuth = async () => {
    if (!security.biometricCredentialId) return;
    setIsCheckingBio(true);
    setErrorMessage('');
    const result = await verifyBiometricPasskey(security.biometricCredentialId);
    setIsCheckingBio(false);
    if (result.ok) {
      setPinInput('');
      onUnlockSuccess();
    } else {
      setErrorMessage(result.reason);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-auth-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-sm p-6 sm:p-7 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-900">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="parent-auth-title"
                className="font-display text-lg font-semibold text-slate-900"
              >
                Acesso dos Responsáveis
              </h2>
              <p className="text-xs text-slate-500">
                {reason || 'Digite o PIN de 4 dígitos para editar'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Fechar janela de autenticação"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* 4-dot PIN indicator */}
        <div className="my-6 flex items-center justify-center gap-4">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pinInput.length;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full border-2 transition-colors ${
                  filled
                    ? 'bg-slate-900 border-slate-900'
                    : 'bg-white border-slate-300'
                }`}
              />
            );
          })}
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="text-xs text-center font-medium text-rose-600 mb-4"
          >
            {errorMessage}
          </p>
        )}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-12 rounded-xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 font-mono text-lg font-semibold text-slate-900 transition-colors"
            >
              {digit}
            </button>
          ))}

          {security.biometricEnabled && security.biometricCredentialId ? (
            <button
              type="button"
              onClick={handleBiometricAuth}
              disabled={isCheckingBio}
              aria-label="Desbloquear com biometria"
              className="h-12 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 flex items-center justify-center transition-colors"
            >
              <Fingerprint className="w-5 h-5" aria-hidden="true" />
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-12 rounded-xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 font-mono text-lg font-semibold text-slate-900 transition-colors"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Apagar último dígito"
            className="h-12 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors"
          >
            <Delete className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {security.biometricEnabled && security.biometricCredentialId && (
          <button
            type="button"
            onClick={handleBiometricAuth}
            disabled={isCheckingBio}
            className="mt-4 w-full py-2.5 px-4 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors min-h-[42px]"
          >
            <Fingerprint className="w-4 h-4" aria-hidden="true" />
            <span>
              {isCheckingBio
                ? 'Aguardando biometria...'
                : 'Usar Biometria do Dispositivo'}
            </span>
          </button>
        )}

        {security.isDefaultPin && (
          <p className="mt-4 text-center text-xs text-slate-500">
            PIN padrão inicial: <span className="font-mono font-semibold text-slate-700">1234</span> (altere nas configurações após entrar)
          </p>
        )}
      </div>
    </div>
  );
}
