import { ExperienceShell } from '@/components/ExperienceShell';

/**
 * Home route. The entire experience is a client-side WebGL app, so the page is
 * a thin server component that mounts the {@link ExperienceShell}.
 */
export default function Page() {
  return <ExperienceShell />;
}
