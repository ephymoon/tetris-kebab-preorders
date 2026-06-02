# Tetris Kebab Preorders

Production-like MVP for Telegram preorder pickup at one Tetris Kebab location.

## Accepted Assumptions

- Pickup only, no delivery and no other messenger platforms.
- Payment and receipt integrations are working mocks. They keep the final interfaces isolated for future acquiring, SBP, card payments, and online cash register integration.
- Prices and availability are rechecked at checkout. The order stores item and modifier snapshots.
- A paid order is visible to the cashier; unpaid draft orders are not pushed into work.
- Slot reservations expire automatically when checkout/payment is not completed.

## Project Tree

```text
prisma/
  schema.prisma
  seed.ts
src/
  adapters/telegram/
  application/
  common/
  domain/
  infrastructure/
  presentation/http/
```

## Architecture

The app is a modular monolith. `domain` owns enums and rules, `application` owns use cases, `infrastructure` owns Prisma plus mock providers, and `presentation`/`adapters` expose HTTP and Telegram entry points. Telegram handlers only translate user actions into service calls and render responses.

## Run

1. Copy `.env.example` to `.env`.
2. Start PostgreSQL: `docker compose up -d postgres`.
3. Install dependencies: `npm install`.
4. Generate Prisma client: `npm run prisma:generate`.
5. Apply migrations: `npm run prisma:migrate -- --name init`.
6. Seed data: `npm run seed`.
7. Start API: `npm run start:dev`.

## Docker

```bash
cp .env.example .env
docker compose up --build
```

## Mock Payment Check

1. Create a cart through the Telegram bot or HTTP endpoints.
2. Checkout creates an `awaiting_payment` order and a mock payment URL.
3. Open `POST /payments/mock/:paymentId/confirm` to mark the payment as paid.
4. The order moves to `paid`, a placeholder receipt is created, and admins can accept it.

## Useful HTTP Endpoints

- `GET /health`
- `GET /menu`
- `PATCH /admin/menu/items/:id`
- `GET /admin/orders`
- `PATCH /admin/orders/:id/status`
- `GET /pickup-slots/available`
- `POST /payments/mock/:paymentId/confirm`

## MVP Limitations

- Real acquiring, SBP, card payments, fiscal receipts, and webhooks are represented by mock providers.
- Telegram admin authentication uses configured Telegram IDs.
- No customer-facing web UI is included; the primary channel is Telegram.
