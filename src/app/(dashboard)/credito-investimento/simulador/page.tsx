import { Suspense } from 'react';
import SimuladorClient from './SimuladorClient';

export default function SimuladorPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 animate-spin border-4 border-primary border-t-transparent rounded-full" />
      </div>
    }>
      <SimuladorClient />
    </Suspense>
  );
}