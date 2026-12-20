import Link from 'next/link';
import {
  MessageSquare,
  ImageIcon,
  Clapperboard,
  Film,
  Wand2,
  Library,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Gauge,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const TOOLS = [
  {
    href: '/chat',
    label: 'Chat AI',
    desc: 'Percakapan dengan AI',
    detail: 'Tanya jawab, menulis, menerjemahkan, dan coding',
    icon: MessageSquare,
  },
  {
    href: '/image',
    label: 'Image Generator',
    desc: 'Buat gambar dengan AI',
    detail: 'Gaya realistis, anime, dan sinematik dari teks atau foto referensi',
    icon: ImageIcon,
  },
  {
    href: '/video',
    label: 'Video Generator',
    desc: 'Buat video dengan AI',
    detail: 'Video pendek dari deskripsi teks',
    icon: Clapperboard,
  },
  {
    href: '/image-to-video',
    label: 'Image to Video',
    desc: 'Animasi dari foto',
    detail: 'Hidupkan foto menjadi klip video',
    icon: Film,
  },
  {
    href: '/editor',
    label: 'Photo Editor',
    desc: 'Edit foto dengan AI',
    detail: 'Unggah dari galeri atau kamera, lalu tulis instruksi pengeditan',
    icon: Wand2,
  },
  {
    href: '/prompts',
    label: 'Prompt Library',
    desc: 'Kumpulan prompt tersimpan',
    detail: 'Prompt gambar, video, horor, aksi, dan cerita',
    icon: Library,
  },
];

export default function HomePage() {
  return (
    <div className="animate-fade-up space-y-10">
      <section className="space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          Dashboard AI pribadi
        </div>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          Halo, selamat datang
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Apa yang ingin kamu buat hari ini?
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link key={tool.href} href={tool.href} className="group">
              <Card className="h-full border-border/80 bg-card/70 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-lg group-hover:shadow-primary/5">
                <CardContent className="flex gap-4 p-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/20 transition-colors group-hover:bg-primary/20">
                    <Icon className="h-5 w-5 text-primary" />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold">{tool.label}</p>
                    <p className="text-xs text-primary/80">{tool.desc}</p>
                    <p className="text-sm text-muted-foreground">{tool.detail}</p>
                  </div>
                  <ArrowRight className="ml-auto mt-1 h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: ShieldCheck,
            title: 'Aman',
            text: 'API Key disimpan di server, tidak pernah ada di browser.',
          },
          {
            icon: Gauge,
            title: 'Hemat kuota',
            text: 'Generator hanya berjalan saat tombol ditekan, ada batas harian.',
          },
          {
            icon: Library,
            title: 'Pribadi',
            text: 'Riwayat chat dan prompt tersimpan, bisa dihapus kapan saja.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex gap-3 rounded-lg border border-border/60 bg-secondary/40 p-4"
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium">{item.title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{item.text}</p>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
