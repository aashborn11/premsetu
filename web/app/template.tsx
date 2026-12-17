import { ViewTransition } from "react";

// Re-mounted on every navigation (unlike the layout), so each page fades in as the last one fades out.
// The header and phone tab bar have their own transition names and stay still; see globals.css.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
