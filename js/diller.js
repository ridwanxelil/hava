// js/diller.js
/* İKİ DİL: bölge başlıkları ve gün adları buradadır. Şehir adları iki videoda da Türkçe yazılır.
   Sıra her satırda aynıdır: [Zazaki, Kurmancî] */
'use strict';

const LANGS = { zazaki: { label: 'Zazaki', index: 0 }, kurmanci: { label: 'Kurmancî', index: 1 } };

const REGION_NAMES = {
  'Ege Bölgesi':          ['Mıntıqaya Ege',                'Herêma Egeyê'],
  'Marmara Bölgesi':      ['Mıntıqaya Marmara',            'Herêma Marmarayê'],
  'İç Anadolu':           ['Anadoluyo Miyanên',            'Anatoliya Navîn'],
  'Güneydoğu Anadolu 1':  ['Verrocê Rocveteyê Anadolu',    'Başûrê Rojhilatê Anatoliyê'],
  'Güneydoğu Anadolu 2':  ['Verrocê Rocveteyê Anadolu',    'Başûrê Rojhilatê Anatoliyê'],
  'Doğu Anadolu 1':       ['Rocveteyê Anadolu',            'Rojhilatê Anatoliyê'],
  'Doğu Anadolu 2':       ['Rocveteyê Anadolu',            'Rojhilatê Anatoliyê'],
  'Akdeniz Bölgesi':      ['Mıntıqaya Deryayê Sıpêyî',     'Herêma Deryaya Spî'],
  'Karadeniz Bölgesi':    ['Mıntıqaya Deryayê Siyayî',     'Herêma Deryaya Reş'],
  'Ortadoğu':             ['Rocvetê Miyanênî',             'Rojhilata Navîn']
};

/* Pazar'dan Cumartesi'ye */
const DAY_NAMES = {
  zazaki:   ['Bazar', 'Dişeme', 'Sêşeme', 'Çarşeme', 'Panşeme', 'Yene', 'Şeme'],
  kurmanci: ['Yekşem', 'Duşem', 'Sêşem', 'Çarşem', 'Pêncşem', 'În', 'Şemî']
};

/* Kurmancîde i harfinin büyüğü noktasız I, Zazakide (Türk alfabesi gibi) İ'dir */
const upperIn = (value, language) =>
  language === 'kurmanci' ? value.toUpperCase() : value.toLocaleUpperCase('tr');

/* Listedeki adı Türkçe standarttan farklı olan şehirler */
const CITY_TR = { 'HEWLER': 'Erbil' };

/* Şehir adları her dilde Türkçe ve Türkçe büyük harf kuralıyla yazılır */
const cityName = name => {
  const value = String(name).trim();
  return (CITY_TR[value.toLocaleUpperCase('tr')] || value).toLocaleUpperCase('tr');
};

/* Excel'den alınan düzeltmeler (project.texts) varsayılanların önüne geçer */
const regionName = (key, language) =>
  project.texts?.regions?.[key]?.[language] || REGION_NAMES[key]?.[LANGS[language].index] || '';

const dayNames = language => project.texts?.days?.[language] || DAY_NAMES[language];

const dayName = (iso, language) => dayNames(language)[new Date(iso + 'T12:00:00').getDay()];

/* Kanvasın seçilen dildeki görünümü. Panelden elle yazılan metinler (scene.text) önceliklidir. */
function localize(scene, language) {
  const own = scene.text?.[language] || {};
  const single = scene.template === 'single';
  const region = regionName(scene.region, language);
  return {
    ...scene,
    title: own.title || (single ? cityName(scene.city) : region || ''),
    day1: own.day1 || (scene.date1 ? dayName(scene.date1, language) : ''),
    day2: own.day2 || (scene.date2 ? dayName(scene.date2, language) : ''),
    rows: scene.rows.map(r => ({ ...r, name: cityName(r.name) })),
    days: scene.days?.map(d => ({ ...d, name: d.date ? upperIn(dayName(d.date, language), language) : d.name }))
  };
}
