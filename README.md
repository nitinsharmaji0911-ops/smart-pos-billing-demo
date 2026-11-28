# Café POS v1

A runnable café billing/POS starter with:

- Menu and categories
- Dine-in/takeaway/delivery
- Tables
- POS cart
- GST calculation
- Cash/UPI/card recording
- Orders and invoices
- Kitchen display / KOT status
- Customer phone capture
- Daily dashboard
- Optional WhatsApp Cloud API receipt sending
- SQLite database

## Requirements

Node.js 18+ recommended.

## Run

```bash
npm install
cp .env.example .env
npm start
```

Open:

http://localhost:3000

On Windows PowerShell, copy `.env.example` to `.env` manually if `cp` is unavailable.

## WhatsApp

This project intentionally uses the official WhatsApp Business Cloud API rather than unofficial WhatsApp Web automation.

Put these in `.env`:

WHATSAPP_TOKEN=your_access_token
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_API_VERSION=v23.0

The current implementation sends a text receipt. For production, use approved WhatsApp message templates where required by Meta's messaging rules, and add webhook handling, delivery status, retry handling and message logs.

## Production upgrades

Before commercial deployment add:
- Authentication and role permissions
- PostgreSQL
- Multi-branch tenancy
- Proper GST invoice fields and numbering
- Audit logs
- Printer integration
- Inventory/recipes/purchases
- Expense module
- QR ordering
- Backup/restore
- Webhook verification
- WhatsApp templates
- Rate limiting
- Input validation
- HTTPS
- Automated tests
