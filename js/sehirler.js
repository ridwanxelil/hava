/* Şehir ve bölge listesi (Hava Durumu - Bölgesel sayfasından): [ad, enlem, boylam] */
'use strict';

const METRO_CITIES = [
    ["İstanbul", 41.015, 28.979],
    ["Ankara", 39.92, 32.854],
    ["Diyarbakır", 37.91, 40.237]
];

const REGIONS = [
  { name: "Ege Bölgesi", cities: [
    ["İzmir", 38.423, 27.143],
    ["Muğla", 37.215, 28.363],
    ["Manisa", 38.619, 27.429],
    ["Aydın", 37.856, 27.845],
    ["Afyonkarahisar", 38.763, 30.54],
    ["Kütahya", 39.424, 29.984]
  ] },
  { name: "Marmara Bölgesi", cities: [
    ["Bursa", 40.183, 29.061],
    ["Balıkesir", 39.649, 27.885],
    ["Çanakkale", 40.155, 26.414],
    ["Kocaeli", 40.765, 29.941],
    ["Edirne", 41.677, 26.556],
    ["Kırklareli", 41.735, 27.225]
  ] },
  { name: "İç Anadolu", cities: [
    ["Kayseri", 38.732, 35.487],
    ["Çankırı", 40.601, 33.613],
    ["Konya", 37.874, 32.493],
    ["Sivas", 39.748, 37.015],
    ["Yozgat", 39.82, 34.808],
    ["Karaman", 37.181, 33.215]
  ] },
  { name: "Güneydoğu Anadolu 1", cities: [
    ["Şırnak", 37.519, 42.462],
    ["Gaziantep", 37.066, 37.383],
    ["Siirt", 37.933, 41.946],
    ["Mardin", 37.313, 40.734],
    ["Batman", 37.881, 41.133],
    ["Adıyaman", 37.764, 38.277]
  ] },
  { name: "Güneydoğu Anadolu 2", cities: [
    ["Şanlıurfa", 37.159, 38.796],
    ["Kilis", 36.719, 37.115]
  ] },
  { name: "Doğu Anadolu 1", cities: [
    ["Malatya", 38.355, 38.309],
    ["Erzurum", 39.905, 41.267],
    ["Tunceli", 39.108, 39.548],
    ["Bitlis", 38.401, 42.107],
    ["Ağrı", 39.719, 43.051],
    ["Bingöl", 38.885, 40.498]
  ] },
  { name: "Doğu Anadolu 2", cities: [
    ["Van", 38.494, 43.38],
    ["Muş", 38.727, 41.491],
    ["Kars", 40.608, 43.097],
    ["Elazığ", 38.674, 39.223],
    ["Hakkari", 37.574, 43.741]
  ] },
  { name: "Akdeniz Bölgesi", cities: [
    ["Adana", 37.0, 35.321],
    ["Mersin", 36.812, 34.641],
    ["Antalya", 36.897, 30.713],
    ["Hatay", 36.202, 36.16],
    ["Kahramanmaraş", 37.585, 36.937],
    ["Isparta", 37.764, 30.556]
  ] },
  { name: "Karadeniz Bölgesi", cities: [
    ["Trabzon", 41.005, 39.723],
    ["Samsun", 41.286, 36.33],
    ["Gümüşhane", 40.461, 39.481],
    ["Rize", 41.021, 40.523],
    ["Artvin", 41.182, 41.82],
    ["Ordu", 40.984, 37.879]
  ] },
  { name: "Ortadoğu", cities: [
    ["Hewler", 36.191, 44.009],
    ["Süleymaniye", 35.564, 45.431],
    ["Bağdat", 33.341, 44.401],
    ["Kamışlı", 37.051, 41.218],
    ["Şam", 33.51, 36.291],
    ["Tahran", 35.694, 51.421]
  ] },
];


/* Kanvasların yayın sırası: bölge adı veya tek şehir adı */
const SCENE_ORDER = [
  'Marmara Bölgesi', 'İç Anadolu', 'Doğu Anadolu 1', 'Doğu Anadolu 2',
  'Güneydoğu Anadolu 1', 'Güneydoğu Anadolu 2', 'Akdeniz Bölgesi', 'Ege Bölgesi',
  'Karadeniz Bölgesi', 'İstanbul', 'Ankara', 'Diyarbakır', 'Ortadoğu'
];
const ORDER_VERSION = 2;
