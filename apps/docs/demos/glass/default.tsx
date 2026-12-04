import { BrandImage, Glass } from '@brand-studio/ui';
import { cup } from '../assets';

export default function GlassDemo() {
  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: 560, aspectRatio: '3 / 2', overflow: 'hidden', borderRadius: 16 }}>
      <div style={{ position: 'absolute', inset: 0, display: 'grid' }}><BrandImage asset={cup} sizes="560px" /></div>
      <Glass as="nav" shape="pill" aria-label="Brew" style={{ position: 'absolute', top: 16, left: '50%', translate: '-50% 0', display: 'flex', gap: 4, padding: 4 }}>
        {['Beans', 'Brew', 'Cup'].map((label) => <a key={label} href="#glass" style={{ padding: '8px 14px', borderRadius: 999, fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>{label}</a>)}
      </Glass>
      <Glass depth="panel" style={{ position: 'absolute', left: 16, bottom: 16, width: 240, padding: 16 }}>
        <strong>Morning lot</strong>
        <p style={{ margin: '4px 0 0', fontSize: 14 }}>Washed, light roast. Bright and clean.</p>
      </Glass>
    </div>
  );
}
