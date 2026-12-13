import { Link } from 'react-router-dom';

export function BigTile({ to, icon: Icon, title, description, accentClass = 'bg-white border-[#C8A24A]/50 text-[#1F2A5C]' }) {
  return (
    <Link
      to={to}
      className={`group flex min-h-[132px] flex-col items-center justify-center rounded-2xl border-2 p-4 text-center shadow-vault transition duration-200 hover:-translate-y-0.5 hover:border-[#C8A24A] hover:shadow-lg active:scale-[0.98] sm:min-h-[156px] sm:rounded-3xl sm:p-6 ${accentClass}`}
    >
      <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1F2A5C]/10 text-[#1F2A5C] transition group-hover:bg-[#1F2A5C] group-hover:text-[#C8A24A] sm:mb-3 sm:h-16 sm:w-16">
        <Icon className="h-7 w-7 sm:h-9 sm:w-9" />
      </div>
      <div className="break-words font-display text-lg font-bold leading-snug sm:text-2xl">{title}</div>
      {description && <div className="mt-1 text-xs font-medium opacity-80 sm:text-sm">{description}</div>}
    </Link>
  );
}
