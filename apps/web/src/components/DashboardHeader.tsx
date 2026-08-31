import Link from 'next/link';

export function DashboardHeader({ links }: { links: { href: string; label: string }[] }) {
  return (
    <header className="flex items-center justify-between bg-surface-dark px-6 py-4">
      <Link href="/" className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-surface-dark">
          S
        </span>
        <span className="text-lg font-bold text-white">SpotBook</span>
      </Link>
      <nav className="flex gap-5">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="text-sm font-medium text-ink-subtle transition-colors hover:text-white"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
