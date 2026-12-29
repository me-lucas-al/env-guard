export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6">
      <div className="rounded-lg border bg-[var(--bg-surface)] p-8 text-center">
        <h1 className="text-xl font-bold tracking-tight">ENV GUARD</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Encrypted .env &amp; secrets vault API is ready.
        </p>
      </div>
    </main>
  );
}
