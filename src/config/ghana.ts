export type Region =
  | 'Greater Accra'
  | 'Ashanti'
  | 'Western'
  | 'Central'
  | 'Eastern'
  | 'Volta'
  | 'Northern'
  | 'Upper East'
  | 'Upper West'
  | 'Bono'
  | 'Bono East'
  | 'Ahafo'
  | 'Western North'
  | 'Oti'
  | 'North East'
  | 'Savannah';

export const GHANA_REGIONS: Region[] = [
  'Greater Accra',
  'Ashanti',
  'Western',
  'Central',
  'Eastern',
  'Volta',
  'Northern',
  'Upper East',
  'Upper West',
  'Bono',
  'Bono East',
  'Ahafo',
  'Western North',
  'Oti',
  'North East',
  'Savannah',
];

export const CATEGORIES = [
  'Smartphones',
  'Laptops & Computers',
  'TVs & Audio',
  'Home Appliances',
  'Power & Solar',
  'Networking & Accessories',
  'Cameras & Photography',
  'Gaming',
  'Health & Fitness',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const BRANDS = [
  'Samsung',
  'Apple',
  'Tecno',
  'Infinix',
  'Itel',
  'Huawei',
  'Xiaomi',
  'LG',
  'Sony',
  'Hisense',
  'TCL',
  'Beko',
  'Von',
  'Ramtons',
  'Generic',
] as const;

export const CURRENCY = 'GHS';
export const CURRENCY_SYMBOL = 'GH₵';
