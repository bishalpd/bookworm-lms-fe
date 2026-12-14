export function UnavailablePage({ title }: { title: string }) {
  return (
    <section className="state-panel">
      <h1>{title}</h1>
      <p>This module is not available yet.</p>
    </section>
  );
}
