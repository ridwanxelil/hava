/* Video metinlerini (şehir adları hariç) Excel'e aktarır ve geri alır */
'use strict';

const TextSheet = {
  SHEETS: { regions: 'Bölge Başlıkları', days: 'Günler' },
  TURKISH_DAYS: ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],

  regionKeys(project) {
    const used = project.scenes.map(s => s.region).filter(Boolean);
    return [...new Set([...Object.keys(REGION_NAMES), ...used])];
  },

  async export(project) {
    const book = new ExcelJS.Workbook();
    const sheet = (name, rows) => {
      const ws = book.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
      ws.addRow(['Türkçe (değiştirmeyin)', 'Zazaki', 'Kurmancî']);
      ws.addRows(rows);
      ws.columns.forEach(col => { col.width = 36; });
      ws.getRow(1).font = { bold: true };
    };
    sheet(this.SHEETS.regions, this.regionKeys(project)
      .map(key => [key, regionName(key, 'zazaki'), regionName(key, 'kurmanci')]));
    sheet(this.SHEETS.days, this.TURKISH_DAYS
      .map((day, i) => [day, dayNames('zazaki')[i], dayNames('kurmanci')[i]]));
    return new Blob([await book.xlsx.writeBuffer()],
      { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  },

  /* Boş hücreler eski metni korur. Değişen metin sayısını döndürür. */
  async import(project, file) {
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await file.arrayBuffer());
    const regions = book.getWorksheet(this.SHEETS.regions);
    const days = book.getWorksheet(this.SHEETS.days);
    if (!regions && !days) throw new Error('"Bölge Başlıkları" veya "Günler" sayfası bulunamadı.');

    const texts = structuredClone(project.texts || {});
    texts.regions ||= {};
    texts.days ||= {};
    let changedCount = 0;

    const read = (ws, keys, current, store) => ws?.eachRow((row, number) => {
      if (number === 1) return;
      const key = row.getCell(1).text.trim();
      const index = keys.indexOf(key);
      if (index < 0) return;
      Object.keys(LANGS).forEach((language, n) => {
        const value = row.getCell(n + 2).text.trim();
        if (value && value !== current(key, index, language)) {
          store(key, index, language, value);
          changedCount++;
        }
      });
    });

    read(regions, this.regionKeys(project),
      (key, i, language) => regionName(key, language),
      (key, i, language, value) => { (texts.regions[key] ||= {})[language] = value; });
    read(days, this.TURKISH_DAYS,
      (key, i, language) => dayNames(language)[i],
      (key, i, language, value) => { (texts.days[language] ||= [...dayNames(language)])[i] = value; });

    project.texts = texts;
    return changedCount;
  }
};
