import { Camera, Download, HardDriveDownload, Share2, UploadCloud } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export function Help() {
  const { t } = useTranslation();

  const sections = [
    {
      title: t('help.uploadTitle'),
      icon: UploadCloud,
      badgeIcon: Camera,
      color: 'bg-[#FFF8E6] border-[#C8A24A]',
      steps: t('help.uploadSteps', { returnObjects: true }),
    },
    {
      title: t('help.downloadTitle'),
      icon: Download,
      badgeIcon: HardDriveDownload,
      color: 'bg-white border-indigo-200',
      steps: t('help.downloadSteps', { returnObjects: true }),
    },
    {
      title: t('help.whatsappTitle'),
      icon: Share2,
      badgeIcon: Share2,
      color: 'bg-emerald-50 border-emerald-300',
      steps: t('help.whatsappSteps', { returnObjects: true }),
    },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-[#1F2A5C]">{t('help.title')}</h1>
        <p className="mt-1 text-lg text-slate-700">{t('help.subtitle')}</p>
      </div>

      <div className="space-y-5">
        {sections.map((section) => {
          const MainIcon = section.icon;
          return (
            <section
              key={section.title}
              className={`rounded-3xl border-2 p-6 shadow-sm ${section.color}`}
            >
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#1F2A5C] text-[#C8A24A]">
                  <MainIcon className="h-7 w-7" />
                </div>
                <h2 className="font-display text-2xl font-bold text-[#1F2A5C]">
                  {section.title}
                </h2>
              </div>

              <ol className="space-y-3">
                {Array.isArray(section.steps) &&
                  section.steps.map((step, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 rounded-2xl bg-white/90 p-3.5 text-base font-medium text-slate-800 shadow-sm"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#C8A24A] text-sm font-bold text-[#1F2A5C]">
                        {index + 1}
                      </span>
                      <span className="pt-0.5">{step}</span>
                    </li>
                  ))}
              </ol>
            </section>
          );
        })}
      </div>

      <div className="mt-6">
        <Link
          to="/upload"
          className="touch-target inline-flex items-center gap-2 rounded-2xl bg-[#1F2A5C] px-6 py-4 text-lg font-bold text-white"
        >
          <UploadCloud className="h-6 w-6 text-[#C8A24A]" />
          <span>{t('home.tileUpload')}</span>
        </Link>
      </div>
    </div>
  );
}
