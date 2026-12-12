import { ReactNode } from 'react';

interface SectionHeaderProps {
  badge: string;
  heading: ReactNode;
  description?: string;
  /** extra wrapper className */
  className?: string;
  /** override marginBottom on the wrapper (default: used with spacing outside) */
  style?: React.CSSProperties;
}

/**
 * Reusable centered section header.
 * Spacing: Badge→Heading 14px | Heading→Description 18px
 * Max-width: 760px, center aligned.
 * H2: 48px / 700 / 1.15lh / slight Arabic letter-spacing
 * Subtitle: 18px / opacity .72 / 1.9lh
 */
export default function SectionHeader({ badge, heading, description, className, style }: SectionHeaderProps) {
  return (
    <div
      className={className}
      style={{
        textAlign:  'center',
        maxWidth:   760,
        margin:     '0 auto',
        ...style,
      }}
    >
      {/* Badge: a short line + the words, like the students' sections */}
      <div className="k-eyebrow" style={{ marginBottom: 14 }}>{badge}</div>

      {/* H2 — 48px / 900 / 1.15lh */}
      <h2 style={{
        fontFamily:    'var(--font-ar)',
        fontWeight:    900,
        fontSize:      'clamp(28px, 4vw, 48px)',
        color:         'rgb(var(--k-fg) / 0.96)',
        lineHeight:    1.15,
        margin:        0,
        letterSpacing: '0.012em',    /* subtle Arabic tracking */
      }}>
        {heading}
      </h2>

      {/* Description — 18px / .72 / 1.9lh */}
      {description && (
        <p style={{
          fontFamily: 'var(--font-ar)',
          fontWeight: 400,
          fontSize:   18,
          color:      'rgb(var(--k-fg) / 0.72)',
          lineHeight: 1.9,
          margin:     '18px 0 0',
          textAlign:  'center',
        }}>
          {description}
        </p>
      )}
    </div>
  );
}

/** Accent words inside a heading: the brand gradient (gold → honey → coral). */
export function Gold({ children }: { children: ReactNode }) {
  return <span className="k-grad-text">{children}</span>;
}
