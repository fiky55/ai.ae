'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  MessageSquare,
  ImageIcon,
  Clapperboard,
  Film,
  Wand2,
  Library,
  Camera,
  Sparkles,
  Menu,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/', label: 'Beranda', icon: Sparkles, desc: 'Halo, selamat datang' },
  { href: '/chat', label: 'Chat AI', icon: MessageSquare, desc: 'Percakapan dengan AI' },
  { href: '/image', label: 'Image Generator', icon: ImageIcon, desc: 'Buat gambar dengan AI' },
  { href: '/video', label: 'Video Generator', icon: Clapperboard, desc: 'Buat video dengan AI' },
  { href: '/image-to-video', label: 'Image to Video', icon: Film, desc: 'Animasi dari foto' },
  { href: '/editor', label: 'Photo Editor', icon: Wand2, desc: 'Edit foto dengan AI' },
  { href: '/prompts', label: 'Prompt Library', icon: Library, desc: 'Kumpulan prompt tersimpan' },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
              active
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
            )}
          >
            <Icon
              className={cn(
                'h-4.5 w-4.5 h-[18px] w-[18px] shrink-0 transition-transform group-hover:scale-110',
                active ? 'text-primary' : '',
              )}
            />
            <span className="flex flex-col leading-tight">
              <span className="font-medium">{item.label}</span>
              <span
                className={cn(
                  'text-[11px]',
                  active ? 'text-primary/70' : 'text-muted-foreground/60',
                )}
              >
                {item.desc}
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 ring-1 ring-primary/30">
        <Camera className="h-4.5 w-4.5 h-[18px] w-[18px] text-primary" />
      </span>
      <span className="text-lg font-bold tracking-tight">
        ai<span className="text-primary">.ae</span>
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-6 border-r border-border bg-card/60 px-4 py-5 backdrop-blur md:flex">
        <Brand />
        <NavLinks />
        <div className="mt-auto rounded-lg border border-border bg-secondary/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
          API Key tersimpan aman di server. Batas pemakaian harian aktif untuk menghemat kuota.
        </div>
      </aside>

      <div className="md:hidden">
        <Button
          variant="ghost"
          size="icon"
          className="fixed left-3 top-3 z-40"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Buka menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
        {mobileOpen && (
          <div
            className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-50 flex w-72 flex-col gap-6 border-r border-border bg-card px-4 py-5 transition-transform duration-200 md:hidden',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <Brand />
          <NavLinks onNavigate={() => setMobileOpen(false)} />
        </aside>
      </div>

      <main className="flex-1 md:pl-64">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 pt-16 md:px-8 md:py-10 md:pt-10">
          {children}
        </div>
      </main>
    </div>
  );
}
