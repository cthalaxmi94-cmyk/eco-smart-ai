import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, QrCode, X } from 'lucide-react';
import { encodeWasteRecordToShareUrl } from '../services/shareRecord';
import { WasteRecord } from '../types';

interface WasteRecordQrModalProps {
  record: WasteRecord;
  primaryColor: string;
  onClose: () => void;
  onPreviewShared: (record: WasteRecord) => void;
}

export const WasteRecordQrModal: React.FC<WasteRecordQrModalProps> = ({
  record,
  primaryColor,
  onClose,
  onPreviewShared,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const shareUrl = useMemo(() => encodeWasteRecordToShareUrl(record), [record]);

  useEffect(() => {
    let active = true;
    setQrError(null);

    QRCode.toDataURL(shareUrl, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f1f17',
        light: '#ffffff',
      },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrError('Unable to generate QR code for this record.');
      });

    return () => {
      active = false;
    };
  }, [shareUrl]);

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement('textarea');
        input.value = shareUrl;
        input.setAttribute('readonly', '');
        input.style.position = 'absolute';
        input.style.left = '-9999px';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setQrError('Could not copy link automatically. Select and copy the URL below.');
    }
  };

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const slug = record.itemName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'waste-record';

    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `ecosmart-qr-${slug}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-900 shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 truncate">Share Waste Record QR</h2>
              <p className="text-xs text-slate-500 truncate">{record.itemName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR share modal"
            className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col items-center text-center space-y-3">
          <div className="p-4 bg-white border border-slate-200 rounded-xl inline-flex items-center justify-center">
            {qrError ? (
              <p className="text-xs text-red-700 max-w-xs py-12">{qrError}</p>
            ) : qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for ${record.itemName}`}
                className="w-56 h-56 object-contain"
              />
            ) : (
              <div className="w-56 h-56 flex items-center justify-center text-xs text-slate-500">
                Generating QR code...
              </div>
            )}
          </div>

          <div className="text-xs text-slate-600 space-y-1">
            <p className="font-semibold text-slate-800">
              {record.category} · {record.binCategory}
            </p>
            <p>
              Scan this code with another phone or tablet to open full disposal, recycling, and reuse guidance immediately.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-[11px] font-semibold text-slate-500">Direct Share Link</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Shareable waste record URL"
              className="flex-1 px-3 py-2 text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-lg truncate"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => onPreviewShared(record)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Preview Shared Card
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={!qrDataUrl}
            style={{ backgroundColor: qrDataUrl ? primaryColor : undefined }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-95 disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download QR PNG
          </button>
        </div>
      </div>
    </div>
  );
};
