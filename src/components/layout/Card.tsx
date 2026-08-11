import type { ReactNode } from 'react';

interface CardProps {
  title: string;
  subtitle?: string;
  toolbar?: ReactNode;
  span: 4 | 5 | 6 | 7 | 8 | 12;
  children: ReactNode;
}

export function Card({ title, subtitle, toolbar, span, children }: CardProps) {
  return (
    <section className={`card span-${span}`} aria-label={title}>
      <div className="card-header">
        <div className="card-title-group">
          <h2 className="card-title">{title}</h2>
          {subtitle && <p className="card-subtitle">{subtitle}</p>}
        </div>
        {toolbar && <div className="card-toolbar">{toolbar}</div>}
      </div>
      <div className="card-body">{children}</div>
    </section>
  );
}
