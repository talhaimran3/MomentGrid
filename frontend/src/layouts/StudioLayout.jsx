import './studio-layout.css';

export default function StudioLayout({ toolbar, library, preview, inspector, timeline }) {
  return (
    <main className="studio-shell">
      {toolbar}
      <div className="studio-workspace">
        {library}
        {preview}
        {inspector}
      </div>
      {timeline}
    </main>
  );
}
