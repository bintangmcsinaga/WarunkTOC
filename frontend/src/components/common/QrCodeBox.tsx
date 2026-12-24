import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Clipboard, Download } from 'lucide-react';

interface QrCodeBoxProps {
  value: string;
  size?: number;
  filename?: string;
  title?: string;
  subtitle?: string;
  showUrl?: boolean;
  showActions?: boolean;
  compact?: boolean;
  className?: string;
}

export function QrCodeBox({
  value,
  size = 200,
  filename = 'warung-toc-qr.png',
  title,
  subtitle,
  showUrl = true,
  showActions = true,
  compact = false,
  className = '',
}: QrCodeBoxProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!value) {
      setDataUrl('');
      setSvgMarkup('');
      return;
    }

    const highResSize = Math.max(size * 3, 720);

    Promise.all([
      QRCode.toDataURL(value, {
        width: highResSize,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#29251F',
          light: '#FFFFFF',
        },
      }),
      QRCode.toString(value, {
        type: 'svg',
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#29251F',
          light: '#FFFFFF',
        },
      }),
    ])
      .then(([pngUrl, svg]) => {
        if (!active) return;
        setDataUrl(pngUrl);
        setSvgMarkup(svg);
        setError('');
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal membuat QR Code.');
      });

    return () => {
      active = false;
    };
  }, [value, size]);

  const handleDownloadPng = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.replace(/\.png$/i, '') + '.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyUrl = () => {
    if (!value) return;
    navigator.clipboard?.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div
      className={`rounded-lg border border-[#E5DFD3] bg-[#FAF8F3] ${
        compact ? 'p-3.5' : 'p-5'
      } flex flex-col items-center text-center ${className}`}
    >
      {title && (
        <div className="font-bold text-sm text-[#29251F]">{title}</div>
      )}
      {subtitle && (
        <p className="text-xs text-[#6E675E] mt-0.5 max-w-xs leading-relaxed">
          {subtitle}
        </p>
      )}

      <div
        className={`${title || subtitle ? 'mt-3' : ''} rounded-md bg-white p-2.5 border border-[#E5DFD3] inline-flex items-center justify-center`}
      >
        {error ? (
          <div
            style={{ width: size, height: size }}
            className="flex items-center justify-center text-xs text-[#B64036] px-3"
          >
            {error}
          </div>
        ) : dataUrl ? (
          <img
            src={dataUrl}
            alt={title || 'QR Code Warung TOC'}
            width={size}
            height={size}
            style={{ width: size, height: size }}
            className="block rounded-sm"
          />
        ) : (
          <div
            style={{ width: size, height: size }}
            className="bg-[#EFEAE0] animate-pulse rounded-sm"
          />
        )}
      </div>

      {showUrl && value && (
        <div className="mt-2.5 w-full max-w-full overflow-hidden text-ellipsis whitespace-nowrap rounded bg-white border border-[#EFEAE0] px-2.5 py-1 font-mono text-[11px] text-[#57514A]">
          {value}
        </div>
      )}

      {showActions && dataUrl && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-3 py-1.5 text-xs font-semibold transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Simpan PNG
          </button>

          {!compact && (
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D0C1] bg-white hover:bg-[#EFEAE0] text-[#29251F] px-3 py-1.5 text-xs font-semibold transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              SVG
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D0C1] bg-white hover:bg-[#EFEAE0] text-[#29251F] px-3 py-1.5 text-xs font-semibold transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#39734A]" />
                Link Disalin
              </>
            ) : (
              <>
                <Clipboard className="h-3.5 w-3.5" />
                Salin Link
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
