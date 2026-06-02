export interface AppConfig {
  DATABASE_URL: string;
  PORT: number;
  TELEGRAM_BOT_TOKEN?: string;
  ADMIN_TELEGRAM_IDS: string;
  MOCK_PAYMENT_BASE_URL: string;
  SLOT_RESERVATION_MINUTES: number;
}

export function validateConfig(config: Record<string, unknown>): AppConfig {
  if (!config.DATABASE_URL) {
    throw new Error('DATABASE_URL is required');
  }

  return {
    DATABASE_URL: String(config.DATABASE_URL),
    PORT: Number(config.PORT ?? 3000),
    TELEGRAM_BOT_TOKEN: config.TELEGRAM_BOT_TOKEN ? String(config.TELEGRAM_BOT_TOKEN) : undefined,
    ADMIN_TELEGRAM_IDS: String(config.ADMIN_TELEGRAM_IDS ?? ''),
    MOCK_PAYMENT_BASE_URL: String(config.MOCK_PAYMENT_BASE_URL ?? 'http://localhost:3000/payments/mock'),
    SLOT_RESERVATION_MINUTES: Number(config.SLOT_RESERVATION_MINUTES ?? 10),
  };
}
