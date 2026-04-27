/**
 * Sri Lanka administrative divisions
 * 9 Provinces, 25 Districts
 */

export const PROVINCES = [
  { code: 'WP', name: 'Western Province', nameSi: 'බස්නාහිර පළාත', nameTa: 'மேல் மாகாணம்', capital: 'Colombo' },
  { code: 'CP', name: 'Central Province', nameSi: 'මධ්‍යම පළාත', nameTa: 'மத்திய மாகாணம்', capital: 'Kandy' },
  { code: 'SP', name: 'Southern Province', nameSi: 'දකුණු පළාත', nameTa: 'தென் மாகாணம்', capital: 'Galle' },
  { code: 'NP', name: 'Northern Province', nameSi: 'උතුරු පළාත', nameTa: 'வட மாகாணம்', capital: 'Jaffna' },
  { code: 'EP', name: 'Eastern Province', nameSi: 'නැගෙනහිර පළාත', nameTa: 'கிழக்கு மாகாணம்', capital: 'Trincomalee' },
  { code: 'NW', name: 'North Western Province', nameSi: 'වයඹ පළාත', nameTa: 'வட மேல் மாகாணம்', capital: 'Kurunegala' },
  { code: 'NC', name: 'North Central Province', nameSi: 'උතුරු මැද පළාත', nameTa: 'வட மத்திய மாகாணம்', capital: 'Anuradhapura' },
  { code: 'UV', name: 'Uva Province', nameSi: 'ඌව පළාත', nameTa: 'ஊவா மாகாணம்', capital: 'Badulla' },
  { code: 'SG', name: 'Sabaragamuwa Province', nameSi: 'සබරගමුව පළාත', nameTa: 'சபரகமுவ மாகாணம்', capital: 'Ratnapura' },
];

export const DISTRICTS = [
  // Western
  { code: 'COL', name: 'Colombo', provinceCode: 'WP' },
  { code: 'GAM', name: 'Gampaha', provinceCode: 'WP' },
  { code: 'KAL', name: 'Kalutara', provinceCode: 'WP' },
  // Central
  { code: 'KAN', name: 'Kandy', provinceCode: 'CP' },
  { code: 'MAT', name: 'Matale', provinceCode: 'CP' },
  { code: 'NUW', name: 'Nuwara Eliya', provinceCode: 'CP' },
  // Southern
  { code: 'GAL', name: 'Galle', provinceCode: 'SP' },
  { code: 'MTR', name: 'Matara', provinceCode: 'SP' },
  { code: 'HAM', name: 'Hambantota', provinceCode: 'SP' },
  // Northern
  { code: 'JAF', name: 'Jaffna', provinceCode: 'NP' },
  { code: 'KIL', name: 'Kilinochchi', provinceCode: 'NP' },
  { code: 'MAN', name: 'Mannar', provinceCode: 'NP' },
  { code: 'VAV', name: 'Vavuniya', provinceCode: 'NP' },
  { code: 'MUL', name: 'Mullaitivu', provinceCode: 'NP' },
  // Eastern
  { code: 'BAT', name: 'Batticaloa', provinceCode: 'EP' },
  { code: 'AMP', name: 'Ampara', provinceCode: 'EP' },
  { code: 'TRI', name: 'Trincomalee', provinceCode: 'EP' },
  // North Western
  { code: 'KUR', name: 'Kurunegala', provinceCode: 'NW' },
  { code: 'PUT', name: 'Puttalam', provinceCode: 'NW' },
  // North Central
  { code: 'ANU', name: 'Anuradhapura', provinceCode: 'NC' },
  { code: 'POL', name: 'Polonnaruwa', provinceCode: 'NC' },
  // Uva
  { code: 'BAD', name: 'Badulla', provinceCode: 'UV' },
  { code: 'MON', name: 'Moneragala', provinceCode: 'UV' },
  // Sabaragamuwa
  { code: 'RAT', name: 'Ratnapura', provinceCode: 'SG' },
  { code: 'KEG', name: 'Kegalle', provinceCode: 'SG' },
];

/**
 * District centre coordinates - used for generating realistic location pings
 */
export const DISTRICT_CENTRES = {
  COL: { lat: 6.9271, lng: 79.8612 },
  GAM: { lat: 7.0917, lng: 79.9999 },
  KAL: { lat: 6.5854, lng: 79.9607 },
  KAN: { lat: 7.2906, lng: 80.6337 },
  MAT: { lat: 7.4675, lng: 80.6234 },
  NUW: { lat: 6.9497, lng: 80.7891 },
  GAL: { lat: 6.0535, lng: 80.2210 },
  MTR: { lat: 5.9549, lng: 80.5550 },
  HAM: { lat: 6.1241, lng: 81.1185 },
  JAF: { lat: 9.6615, lng: 80.0255 },
  KIL: { lat: 9.3961, lng: 80.4036 },
  MAN: { lat: 8.9810, lng: 79.9044 },
  VAV: { lat: 8.7514, lng: 80.4971 },
  MUL: { lat: 9.2671, lng: 80.8142 },
  BAT: { lat: 7.7170, lng: 81.7000 },
  AMP: { lat: 7.2978, lng: 81.6747 },
  TRI: { lat: 8.5874, lng: 81.2152 },
  KUR: { lat: 7.4863, lng: 80.3623 },
  PUT: { lat: 8.0362, lng: 79.8283 },
  ANU: { lat: 8.3114, lng: 80.4037 },
  POL: { lat: 7.9403, lng: 81.0188 },
  BAD: { lat: 6.9934, lng: 81.0550 },
  MON: { lat: 6.8728, lng: 81.3506 },
  RAT: { lat: 6.6828, lng: 80.4036 },
  KEG: { lat: 7.2513, lng: 80.3464 },
};
