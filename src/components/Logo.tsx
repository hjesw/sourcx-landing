import logo from '@/assets/sourcx-logo.png';

/** Official SourcX logo (from the company's logo file), optionally with the wordmark. */
export default function Logo({ size = 36, withWordmark = false }: { size?: number; withWordmark?: boolean }) {
  return (
    <span className="logo" aria-label="SourcX">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo.src} width={size} height={size} alt="" draggable={false} />
      {withWordmark && <span className="logo__word">SourcX</span>}
    </span>
  );
}
