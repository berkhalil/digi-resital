/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
const outputDir = path.join(__dirname, '..', 'public', 'data');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

function readCsv(fileName) {
  const filePath = path.join(dataDir, fileName);
  const content = fs.readFileSync(filePath, 'utf8');
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseSimpleCsv(lines) {
  const headers = lines[0]
    .split(',')
    .map((item) => item.replace(/"/g, '').trim());
  return lines.slice(1).map((line) => {
    const values = line
      .split(',')
      .map((item) => item.replace(/"/g, '').trim());
    const entry = {};
    headers.forEach((header, index) => {
      entry[header] = values[index];
    });
    return entry;
  });
}

const normalizeText = (value) => {
  if (!value) return '';
  return value.normalize('NFC');
};

const provincesRaw = parseSimpleCsv(readCsv('iller.csv'));
const districtsRaw = parseSimpleCsv(readCsv('ilceler.csv'));
const neighborhoodsRaw = parseSimpleCsv(readCsv('mahalleler_ve_koyler.csv'));

const provincesMap = new Map();

provincesRaw.forEach(({ id, plate, name }) => {
  provincesMap.set(id, {
    id: Number(id),
    plate: (plate || '').padStart(2, '0'),
    name: normalizeText(name),
    districts: [],
  });
});

const districtsMap = new Map();

districtsRaw.forEach(({ id, city_id, name }) => {
  const province = provincesMap.get(city_id);
  if (!province) return;
  const district = {
    id: Number(id),
    name: normalizeText(name),
    neighborhoods: [],
  };
  province.districts.push(district);
  districtsMap.set(id, district);
});

neighborhoodsRaw.forEach(({ id, county_id, name }) => {
  const district = districtsMap.get(county_id);
  if (!district) return;
  district.neighborhoods.push({
    id: Number(id),
    name: normalizeText(name),
  });
});

const provinces = Array.from(provincesMap.values())
  .map((province) => ({
    ...province,
    districts: province.districts
      .map((district) => ({
        ...district,
        neighborhoods: district.neighborhoods.sort((a, b) => a.name.localeCompare(b.name, 'tr-TR')),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'tr-TR')),
  }))
  .sort((a, b) => a.name.localeCompare(b.name, 'tr-TR'));

const outputPath = path.join(outputDir, 'turkey-locations.json');
fs.writeFileSync(outputPath, JSON.stringify({ provinces }, null, 2), 'utf8');

console.log(`Created ${outputPath}`);
