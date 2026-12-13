export type SupportedCurrency =
  | 'INR'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'AED'
  | 'SGD'
  | 'AUD'
  | 'CAD'
  | 'JPY';

export interface UserSettings {
  id: string;
  userId: string;
  currency: SupportedCurrency;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateSettingsInput {
  currency?: SupportedCurrency;
}
