export const events = [
  {
    id: 'cata-cafe-especial',
    title: 'Cata de Café Especial & Maridaje',
    category: 'cafe',
    categoryLabel: 'Cata & Café',
    categoryClass: 'bg-blue-100 text-blue-900',
    accent: 'from-primary to-primary-container',
    date: '2025-12-20T15:30:00-05:00',
    location: 'Hacienda El Ocaso, Salento',
    description:
      'Una inmersión en cafés de especialidad del Quindío. Cata guiada por baristas Q-Grader con maridaje de repostería artesanal.',
    unitPrice: 75000,
    spotsLeft: 12,
    heroImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBrC1r57CH8EUiaCuou--jWnQbteuEKiZnpQ2Praoi6g48GXIbkKQsCIVzwM-K-aRqZiscOM_stHERQXZrYc_EmGYKpN7hQnAMduKrWY0jZHAo2_jR5ZCI1bLaSmskoOPprFu5m9JZsczeoXA6xy0BFgj6FVYCCQhObLidkA9DtougttTY68uW1zhyNx43sa_Ow6l4ix2DdS0DsM4V4iGdfV1EiLK50j0nItKzPC74QGHAgnVT_cgZKlA',
  },
  {
    id: 'atardecer-acustico',
    title: 'Atardecer Acústico entre Cafetales',
    category: 'musica',
    categoryLabel: 'Música',
    categoryClass: 'bg-purple-100 text-purple-900',
    accent: 'from-secondary to-tertiary-container',
    date: '2025-12-22T17:00:00-05:00',
    location: 'Mirador de Filandia, Quindío',
    description:
      'Cuerdas andinas, jazz acústico y café Chemex frente al cañón del Quindío.',
    unitPrice: 90000,
    spotsLeft: 6,
    heroImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBYeoy_q4XWUZGGIfnz7416sDJQLYQKPluQk8rikrt4BnwZXQdYQT1RhIUi-Og_A8QSs3otQyIBj32OYDzdZ5Lalp80jjSUImHVwSY2P-9aa_5r1E5QU3U9vfoynREk6x6ydEagyRXXZwUk9Yme4WxpTPpslg9T-ja_CoJyK49XwweBnYxzcOavfTX5UaiNXRXMgAwn4ZitstYYx3pxf7jU5mlhcrlqBkX5S_bnq1hSXTVl8s5SknKCDA',
  },
  {
    id: 'agrotech-ia',
    title: 'Encuentro Tech, AgroTech & IA Cafetera',
    category: 'tech',
    categoryLabel: 'Tech & Agro',
    categoryClass: 'bg-emerald-100 text-emerald-900',
    accent: 'from-emerald-500 to-primary',
    date: '2025-12-29T18:30:00-05:00',
    location: 'Hub de Innovación Quindío, Armenia',
    description:
      'IA, sensores IoT y monitoreo satelital aplicados al campo cafetero.',
    unitPrice: 0,
    spotsLeft: 45,
    heroImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAVJTxhXNa2pTDPNZjL8obeuQf6SI2HNacFUsEN7HYaL429xABgQnsIusEYaB3TE8mlErwVJSoiD47RPfdQK2H0jcGhKhjewkBCtkxaDWrGCkfl2tKggboOQFpMiI9YV6DTYHTbMPDXa3O5eb1AapvdTbG4CdfdTkyx0M_ZNuRn8AZSeBrqak3HIpyUzgR2QJIjG4JhfNucXZtS2aofh8zmFsf1KIjtSNzLQPhf6MNlsml28n01OzHESQ',
  },
];

export const categories = [
  { value: 'all', label: 'Todas' },
  { value: 'cafe', label: 'Café' },
  { value: 'musica', label: 'Música' },
  { value: 'tech', label: 'Tech' },
];

export const DEFAULT_HERO_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBrC1r57CH8EUiaCuou--jWnQbteuEKiZnpQ2Praoi6g48GXIbkKQsCIVzwM-K-aRqZiscOM_stHERQXZrYc_EmGYKpN7hQnAMduKrWY0jZHAo2_jR5ZCI1bLaSmskoOPprFu5m9JZsczeoXA6xy0BFgj6FVYCCQhObLidkA9DtougttTY68uW1zhyNx43sa_Ow6l4ix2DdS0DsM4V4iGdfV1EiLK50j0nItKzPC74QGHAgnVT_cgZKlA';

export const generateId = () => crypto.randomUUID();

export function getCategoryClass(category) {
  const map = {
    cafe: 'bg-blue-100 text-blue-900',
    musica: 'bg-purple-100 text-purple-900',
    tech: 'bg-emerald-100 text-emerald-900',
  };
  return map[category] || 'bg-gray-100 text-gray-900';
}

export function getCategoryAccent(category) {
  const map = {
    cafe: 'from-primary to-primary-container',
    musica: 'from-secondary to-tertiary-container',
    tech: 'from-emerald-500 to-primary',
  };
  return map[category] || 'from-gray-400 to-gray-600';
}

export const formatCOP = (amount) => {
  const n = Number(amount) || 0;
  if (n === 0) return 'Gratis';
  return '$ ' + n.toLocaleString('es-CO') + ' COP';
};

export const formatDateShort = (iso) => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const datePart = new Intl.DateTimeFormat('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(d);
  const timePart = new Intl.DateTimeFormat('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
  return (
    datePart.charAt(0).toUpperCase() +
    datePart.slice(1).replace(/\./g, '') +
    ' · ' +
    timePart
  );
};