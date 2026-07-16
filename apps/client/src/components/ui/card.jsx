import { cn } from '@/lib/utils';

export function Card({ className, hover = false, ...props }) {
  return (
    <div
      className={cn(
        'surface-card',
        hover && 'transition-transform duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]',
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }) {
  return <div className={cn('p-5 pb-3', className)} {...props} />;
}

export function CardTitle({ className, ...props }) {
  return <h3 className={cn('text-base font-semibold', className)} {...props} />;
}

export function CardDescription({ className, ...props }) {
  return <p className={cn('text-sm text-muted mt-1', className)} {...props} />;
}

export function CardContent({ className, ...props }) {
  return <div className={cn('p-5 pt-0', className)} {...props} />;
}

export function CardFooter({ className, ...props }) {
  return <div className={cn('p-5 pt-0 flex items-center gap-2', className)} {...props} />;
}
