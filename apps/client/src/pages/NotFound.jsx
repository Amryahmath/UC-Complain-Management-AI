import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-screen grid place-items-center px-6 text-center">
      <div>
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-md bg-primary-50 dark:bg-primary-500/10 text-primary-600">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </span>
        <p className="record mt-6 text-5xl font-semibold">404</p>
        <h1 className="display mt-3 text-2xl">This page doesn't exist</h1>
        <p className="mt-2 text-sm text-muted">
          The link may be out of date, or the page may have moved.
        </p>
        <Link to="/">
          <Button className="mt-6">Back to home</Button>
        </Link>
      </div>
    </div>
  );
}
