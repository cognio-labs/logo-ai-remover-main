/** Re-mounts on every navigation, replaying the silky page entrance & satin sheen curtain. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-page">
      <div className="lux-silk-curtain" aria-hidden="true" />
      {children}
    </div>
  );
}
