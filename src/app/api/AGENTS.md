# API Backend Rules

## Context
This directory contains Next.js Route Handlers. They operate in a Node.js/Edge environment and serve as the backend API for MediScan AI.

## Guidelines
- **Authentication:** Always verify the user's Firebase Auth token using `firebase-admin` before processing requests.
- **Credit System:** Ensure credit deductions happen transactionally. Verify the user has sufficient credits before calling expensive external APIs (like Z.AI GLM or WhatsApp).
- **External Services:**
  - Z.AI GLM API (via OpenCode Zen): Used in `/predict` and `/chat`. Handle streaming responses correctly and enforce the Safety Intercept logic for high-risk clinical outputs.
  - WhatsApp: Handled in `/whatsapp`. Ensure payload structure matches the mock provider or real provider (e.g. Twilio) specs.
- **Error Handling:** Return proper HTTP status codes (401 for unauthorized, 402 for payment required/insufficient credits, 500 for internal errors) along with a JSON body containing an error message.
- **Data Mutation:** Use Firestore for data persistence. Ensure updates are batched or use transactions if multiple documents are updated simultaneously.

## Do Not Edit
- Do not expose raw API keys or secrets in the responses. Use environment variables exclusively.
