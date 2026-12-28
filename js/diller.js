// js/diller.js
/* İKİ DİL: bölge başlıkları, gün ve şehir adları buradadır.
   Sıra her satırda aynıdır: [Zazaki, Kurmancî] */
'use strict';

const LANGS = { zazaki: { label: 'Zazaki', index: 0 }, kurmanci: { label: 'Kurmancî', index: 1 } };

const REGION_NAMES = {
  'Ege Bölgesi':          ['Ege',                           'Ege'],
  'Marmara Bölgesi':      ['Marmara',                       'Marmara'],
  'İç Anadolu':           ['Zerreyê Anadolu',               'Anadola Navîn'],
  'Güneydoğu Anadolu 1':  ['Verrocê Rocveteyê Anadolu',     'Anadola Başûrê Rojhilat'],
  'Güneydoğu Anadolu 2':  ['Verrocê Rocveteyê Anadolu',     'Anadola Başûrê Rojhilat'],
  'Doğu Anadolu 1':       ['Rocveteyê Anadolu',             'Anadola Rojhilat'],
  'Doğu Anadolu 2':       ['Rocveteyê Anadolu',             'Anadola Rojhilat'],
  'Akdeniz Bölgesi':      ['Dengızo Sıpi',                  'Deryaya Spî'],
  'Karadeniz Bölgesi':    ['Dengızo Siya',                  'Deryaya Reş'],
  'Ortadoğu':             ['Rocveteyo Miyanin',             'Rojhilata Navîn']
};

/* Pazar'dan Cumartesi'ye */
const DAY_NAMES = {
  zazaki:   ['Bazar', 'Dişeme', 'Sêşeme', 'Çarşeme', 'Panşeme', 'Yene', 'Şeme'],
  kurmanci: ['Yekşem', 'Duşem', 'Sêşem', 'Çarşem', 'Pêncşem', 'În', 'Şemî']
};

/* Kurmancîde i harfinin büyüğü noktasız I, Zazakide (Türk alfabesi gibi) İ'dir */
const upperIn = (value, language) =>
  language === 'kurmanci' ? value.toUpperCase() : value.toLocaleUpperCase('tr');

/* Videoda farklı yazılan şehirler (hava verisi için js/sehirler.js adları değişmez) */
const CITY_NAMES = {
  'HEWLER': 'HEWLÊR',
  'SÜLEYMANİYE': 'SILÊMANÎ',
  'BAĞDAT': 'BEXDA',
  'KAMIŞLI': 'QAMIŞLO',
  'ŞAM': 'ŞAM',
  'TAHRAN': 'TEHRAN'
};

/* Şehir adları Türkçe büyük harf kuralıyla yazılır; Excel'den dile göre değiştirilebilir */
const cityName = (name, language) => {
  const value = String(name).trim();
  const key = value.toLocaleUpperCase('tr');
  return (project.texts?.cities?.[key]?.[language] || CITY_NAMES[key] || value).toLocaleUpperCase('tr');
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
    title: own.title || (single ? cityName(scene.city, language) : region || ''),
    day1: own.day1 || (scene.date1 ? dayName(scene.date1, language) : ''),
    day2: own.day2 || (scene.date2 ? dayName(scene.date2, language) : ''),
    rows: scene.rows.map(r => ({ ...r, name: cityName(r.name, language) })),
    days: scene.days?.map(d => ({ ...d, name: d.date ? upperIn(dayName(d.date, language), language) : d.name }))
  };
}
