import {
  BookOpenCheck,
  Building2,
  ClipboardCheck,
  Code2,
  Trophy,
} from 'lucide-react';

const platformFeatures = [
  {
    title: 'CPython 3.11 WASM In-Browser Execution',
    description: 'Eksekusi Python langsung di browser melalui sandbox WebAssembly.',
    Icon: Code2,
  },
  {
    title: 'Evaluasi Test Case Otomatis',
    description: 'Umpan balik terukur melalui pengujian public dan hidden test case.',
    Icon: ClipboardCheck,
  },
  {
    title: 'Kurikulum Dasar Python TIF UTU',
    description: 'Materi latihan disusun mengikuti dasar pemrograman Python.',
    Icon: BookOpenCheck,
  },
  {
    title: 'Guided Learning & Live Leaderboard',
    description: 'Panduan belajar mandiri dan progres kelas yang mudah dipantau.',
    Icon: Trophy,
  },
];

export function AcademicSupportSection() {
  return (
    <section
      aria-labelledby="academic-support-title"
      className="rounded-[2rem] border border-[#e6e8ec] bg-[#f7f9fc] px-5 py-8 sm:px-8 sm:py-10 lg:px-12"
    >
      <div className="mb-7 flex flex-col gap-5 border-b border-[#dce3ed] pb-6 sm:flex-row sm:items-center">
        <span className="inline-flex w-fit shrink-0 items-center rounded-lg bg-white px-3 py-2 shadow-sm">
          <img
            src="/logo-utu.jpg"
            alt="Logo Universitas Teuku Umar"
            className="h-9 w-auto max-w-[150px] object-contain"
          />
        </span>
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-[#2563c9]">
            <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Afiliasi Akademik
          </div>
          <h2 id="academic-support-title" className="text-lg font-semibold text-[#0f2f63] sm:text-xl">
            Program Studi Teknologi Informasi
          </h2>
          <p className="text-sm leading-relaxed text-[#52637a]">
            Fakultas Teknik · Universitas Teuku Umar
          </p>
        </div>
      </div>

      <div className="mb-4">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#64748b]">
          Komponen Pendukung Platform
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {platformFeatures.map(({ title, description, Icon }) => (
          <article
            key={title}
            className="min-w-0 rounded-2xl border border-[#e6e8ec] bg-white p-4 shadow-sm sm:p-5"
          >
            <span className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#eaf1fd] text-[#2563c9]">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="text-sm font-semibold leading-snug text-[#0f2f63]">{title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#64748b]">{description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
