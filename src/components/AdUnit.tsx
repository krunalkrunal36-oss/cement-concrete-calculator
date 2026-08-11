import React, { useEffect, useRef } from 'react';

interface AdUnitProps {
  slot?: string;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal';
  responsive?: boolean;
  className?: string;
  label?: string;
}

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

export const AdUnit: React.FC<AdUnitProps> = ({
  slot = '9287959002',
  format = 'auto',
  responsive = true,
  className = '',
  label = 'Advertisement'
}) => {
  const adRef = useRef<HTMLModElement>(null);
  const isLoaded = useRef(false);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && adRef.current) {
        if (!isLoaded.current) {
          (window.adsbygoogle = window.adsbygoogle || []).push({});
          isLoaded.current = true;
        }
      }
    } catch (e) {
      console.log('AdSense init notice:', e);
    }
  }, []);

  return (
    <div className={`my-4 overflow-hidden rounded-xl border border-slate-200/60 bg-slate-50 p-2 text-center transition-all ${className}`}>
      <div className="mb-1 flex items-center justify-center text-[9px] font-semibold uppercase tracking-widest text-slate-400">
        <span>{label}</span>
      </div>
      
      <div className="flex min-h-[90px] w-full items-center justify-center overflow-hidden rounded-lg bg-white">
        <ins
          ref={adRef}
          className="adsbygoogle"
          style={{ display: 'block', width: '100%', minHeight: '90px' }}
          data-ad-client="ca-pub-9616095780084968"
          data-ad-slot={slot}
          data-ad-format={format}
          data-full-width-responsive={responsive ? 'true' : 'false'}
        ></ins>
      </div>
    </div>
  );
};
