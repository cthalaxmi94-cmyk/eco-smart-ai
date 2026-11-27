import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Copy, Info, Mail, Send, X } from 'lucide-react';
import {
  buildMailtoUri,
  EmailDraft,
  isValidEmailAddress,
} from '../services/emailReport';

interface EmailReportModalProps {
  draft: EmailDraft;
  primaryColor: string;
  onClose: () => void;
}

export const EmailReportModal: React.FC<EmailReportModalProps> = ({
  draft,
  primaryColor,
  onClose,
}) => {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [launchStatus, setLaunchStatus] = useState<{
    type: 'neutral' | 'unavailable';
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const recipientInputRef = useRef<HTMLInputElement>(null);
  const checkTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSubject(draft.subject);
    setBody(draft.body);
  }, [draft]);

  useEffect(() => {
    return () => {
      if (checkTimerRef.current !== null) {
        window.clearTimeout(checkTimerRef.current);
      }
    };
  }, []);

  const handleOpenMailClient = (e: React.FormEvent) => {
    e.preventDefault();
    setLaunchStatus(null);

    const trimmedEmail = recipientEmail.trim();
    if (!trimmedEmail) {
      setValidationError('Please enter a recipient email address.');
      recipientInputRef.current?.focus();
      return;
    }

    if (!isValidEmailAddress(trimmedEmail)) {
      setValidationError('Please enter a valid email address (for example, name@example.com).');
      recipientInputRef.current?.focus();
      return;
    }

    setValidationError(null);
    const mailtoUri = buildMailtoUri(trimmedEmail, subject, body);

    let clientResponded = false;
    const markResponded = () => {
      clientResponded = true;
    };

    window.addEventListener('blur', markResponded, { once: true });
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        clientResponded = true;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    try {
      const link = document.createElement('a');
      link.href = mailtoUri;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      window.removeEventListener('blur', markResponded);
      document.removeEventListener('visibilitychange', onVisibility);
      setLaunchStatus({
        type: 'unavailable',
        text: 'No default email application could be opened on this device. Copy the draft below and paste it into your email client.',
      });
      return;
    }

    if (checkTimerRef.current !== null) {
      window.clearTimeout(checkTimerRef.current);
    }

    checkTimerRef.current = window.setTimeout(() => {
      window.removeEventListener('blur', markResponded);
      document.removeEventListener('visibilitychange', onVisibility);

      if (clientResponded || !document.hasFocus()) {
        setLaunchStatus({
          type: 'neutral',
          text: 'Your default email application was requested with the pre-filled draft. Review and complete sending from your email client.',
        });
      } else {
        setLaunchStatus({
          type: 'unavailable',
          text: 'No email application responded. Your device or browser may not have a default email client configured—use "Copy Draft" below to paste into Gmail, Outlook, or your email provider.',
        });
      }
    }, 1200);
  };

  const handleCopyDraft = async () => {
    const formatted = [
      recipientEmail.trim() ? `To: ${recipientEmail.trim()}` : null,
      `Subject: ${subject}`,
      ``,
      body,
    ]
      .filter((line): line is string => line !== null)
      .join('\n');

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(formatted);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = formatted;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'absolute';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setLaunchStatus({
        type: 'unavailable',
        text: 'Unable to copy automatically. Select the subject and report text manually to copy.',
      });
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <form
        onSubmit={handleOpenMailClient}
        noValidate
        className="bg-white border border-slate-200 rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-900 shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900">Email Waste Analysis Report</h2>
              <p className="text-xs text-slate-500 truncate">{draft.sourceLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close email draft modal"
            className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <div>
            <label
              htmlFor="email-recipient-input"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Recipient Email Address <span className="text-red-600">*</span>
            </label>
            <input
              ref={recipientInputRef}
              id="email-recipient-input"
              type="email"
              value={recipientEmail}
              onChange={(e) => {
                setRecipientEmail(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="recipient@example.com"
              className={`w-full px-3.5 py-2 text-sm border rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 ${
                validationError
                  ? 'border-red-400 focus:ring-red-600'
                  : 'border-slate-200 focus:ring-emerald-700'
              }`}
            />
            {validationError && (
              <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                {validationError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="email-subject-input"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Subject
            </label>
            <input
              id="email-subject-input"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="email-body-textarea"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Email Body Preview
            </label>
            <textarea
              id="email-body-textarea"
              rows={9}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full px-3.5 py-2 text-xs font-mono leading-relaxed border border-slate-200 rounded-lg bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>
        </div>

        {launchStatus && (
          <div
            role="status"
            className={`rounded-lg p-3 text-xs flex items-start gap-2 border ${
              launchStatus.type === 'unavailable'
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {launchStatus.type === 'unavailable' ? (
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
            )}
            <span>{launchStatus.text}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => void handleCopyDraft()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied Draft' : 'Copy Draft'}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              style={{ backgroundColor: primaryColor }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-95 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Open Email App
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
