import { cn } from '@/lib/utils';

export function Card({ className, hover = false, ...props }) {
  return (
    <div
      className={cn(
        'surface-card',
        // Records sit flat on the desk; hover firms the edge rather than lifting.
        hover && 'transition-colors duration-150 hover:border-primary-300 dark:hover:border-primary-700',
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
