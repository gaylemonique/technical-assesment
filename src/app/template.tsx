// Unlike layout.tsx, a template re-mounts on every navigation, so each page
// gets one soft entrance (a 6px fade-up; a plain fade with reduced motion).
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
