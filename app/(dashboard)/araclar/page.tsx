export const dynamic = 'force-dynamic'

const tools = [
  {
    title: 'Kiralama Getiri Hesaplayici',
    description:
      'Brut ve net kira getirisi, amortisman suresi ve masraf kalemlerini hesaba katan hesaplama modulu.',
    status: 'Yakinda',
  },
  {
    title: 'Maliyet Kalemi Planlayici',
    description:
      'Tapu harci, ekspertiz, kredi masrafi gibi kalemleri musterileriniz icin otomatik dagitacak tablo.',
    status: 'Planlaniyor',
  },
  {
    title: 'PDF Taslak Editoru',
    description:
      'Marka renkleri ile musterilere sunacaginiz PDF dokumanlarini ozellestirme araci.',
    status: 'Yakinda',
  },
]

export default function ToolsPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-purple-100/30 bg-white/80 p-6 text-purple-900 shadow-lg shadow-purple-200/40 backdrop-blur">
        <h1 className="text-2xl font-semibold text-purple-950">
          Arac Kutusu
        </h1>
        <p className="text-sm text-purple-500">
          Emlak danismanlari icin hazirlanan hesaplama ve otomasyon araclari burada listelenecek.
        </p>
      </section>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tools.map((tool) => (
          <article
            key={tool.title}
            className="rounded-3xl border border-purple-100 bg-white/70 px-5 py-6 text-purple-900 shadow-lg shadow-purple-200/40 backdrop-blur"
          >
            <h2 className="text-lg font-semibold text-purple-950">{tool.title}</h2>
            <p className="mt-2 text-sm text-purple-500">{tool.description}</p>
            <span className="mt-4 inline-flex rounded-full bg-gradient-to-r from-[#6c1dff] to-[#b517ff] px-3 py-1 text-xs font-semibold text-white shadow-lg shadow-purple-400/30">
              {tool.status}
            </span>
          </article>
        ))}
      </section>
    </div>
  )
}
