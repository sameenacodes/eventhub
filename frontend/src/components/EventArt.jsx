import { Briefcase, Cpu, Music, Palette, Trophy, Utensils, CalendarDays } from 'lucide-react';
import { useState } from 'react';

const ART = {
  technology: [Cpu, 'from-indigo-600 to-blue-500'],
  music: [Music, 'from-violet-700 to-fuchsia-500'],
  sports: [Trophy, 'from-blue-700 to-cyan-500'],
  art: [Palette, 'from-purple-700 to-rose-400'],
  business: [Briefcase, 'from-slate-700 to-indigo-500'],
  food: [Utensils, 'from-indigo-700 to-amber-500'],
};

// The event's own image when it has one, otherwise artwork for its category.
export default function EventArt({ event, className = '' }) {
  const [broken, setBroken] = useState(false);
  if (event.imageUrl && !broken) {
    return <img src={event.imageUrl} alt="" onError={() => setBroken(true)} className={`w-full object-cover ${className}`} />;
  }
  const [Icon, colours] = ART[event.category.toLowerCase()] || [CalendarDays, 'from-indigo-600 to-violet-500'];
  return (
    <div aria-hidden className={`relative w-full overflow-hidden bg-gradient-to-br ${colours} ${className}`}>
      <Icon className="absolute -bottom-6 -right-4 h-40 w-40 text-white/20" strokeWidth={1.25} />
      <Icon className="absolute left-5 top-5 h-8 w-8 text-white" />
    </div>
  );
}
