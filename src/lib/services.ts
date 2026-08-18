export const SERVICE_CODES = [
  "DMT",
  "AEPS",
  "UTILITY_BILL",
  "RECHARGE",
  "INSURANCE",
  "LENDING_REFERRAL",
  "FASTAG",
  "CREDIT_CARD_REFERRAL",
  "FOREX",
  "TRAVEL_BOOKING",
  "OTHER",
] as const;

export type ServiceCode = (typeof SERVICE_CODES)[number];

export const SERVICE_LABELS: Record<ServiceCode, string> = {
  DMT: "Domestic Money Transfer",
  AEPS: "Aadhaar-Enabled Payment System",
  UTILITY_BILL: "Utility Bill Payments",
  RECHARGE: "Mobile / DTH Recharge",
  INSURANCE: "Insurance",
  LENDING_REFERRAL: "Lending Referral",
  FASTAG: "FASTag",
  CREDIT_CARD_REFERRAL: "Credit Card Referral",
  FOREX: "Forex",
  TRAVEL_BOOKING: "Travel Booking",
  OTHER: "Other Services",
};

export function serviceLabel(code: string): string {
  return SERVICE_LABELS[code as ServiceCode] || code;
}

export const COMMISSION_RATE: Record<string, number> = {
  DMT: 0.006,
  AEPS: 0.004,
  UTILITY_BILL: 0.012,
  RECHARGE: 0.02,
  INSURANCE: 0.15,
  LENDING_REFERRAL: 0.3,
  FASTAG: 0.01,
  CREDIT_CARD_REFERRAL: 0.5,
  FOREX: 0.008,
  TRAVEL_BOOKING: 0.05,
  OTHER: 0.01,
};

export const INDIAN_STATES = [
  "Maharashtra",
  "Gujarat",
  "Uttar Pradesh",
  "Bihar",
  "West Bengal",
  "Rajasthan",
  "Madhya Pradesh",
  "Tamil Nadu",
  "Karnataka",
  "Telangana",
  "Delhi",
  "Punjab",
  "Haryana",
  "Odisha",
  "Assam",
  "Jharkhand",
  "Kerala",
  "Chhattisgarh",
];

export const MERCHANT_CATEGORIES = [
  "Kirana Store",
  "Mobile Recharge Outlet",
  "CSC (Common Service Center)",
  "Electronics Store",
  "Medical Store",
  "General Store",
  "Mobile Shop",
  "Stationery Shop",
  "Travel Agency",
  "Cyber Cafe",
];
