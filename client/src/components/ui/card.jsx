import { cn } from '../../lib/utils';

function Card({ className, ...props }) {
  return <div className={cn('rounded-3xl border border-ink-100/80 bg-white text-ink-900 shadow-card', className)} {...props} />;
}

function CardHeader({ className, ...props }) {
  return <div className={cn('flex flex-col gap-1.5 p-6', className)} {...props} />;
}

function CardTitle({ className, ...props }) {
  return <h3 className={cn('font-display text-xl font-semibold tracking-tight', className)} {...props} />;
}

function CardDescription({ className, ...props }) {
  return <p className={cn('text-sm leading-6 text-ink-500', className)} {...props} />;
}

function CardContent({ className, ...props }) {
  return <div className={cn('px-6 pb-6', className)} {...props} />;
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent };
