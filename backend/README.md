# Al Rawda School Backend

Independent API and MongoDB database for Al Rawda Al Muhammadiyah International School.

1. Install Node.js and MongoDB.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set a private JWT secret and administrator credentials.
4. Run `npm run seed:admin` once to create the first administrator.
5. Run `npm run dev`. The API defaults to `http://localhost:3100`.

The school API is under `/school`; sign-in is `POST /auth/sign-in`. Attendance devices use the separate `ATTENDANCE_DEVICE_TOKEN` setting.

## SAP Business One

The optional SAP connector uses the SAP Business One Service Layer (OData v2/v4 REST interface). Copy the `SAP_*` values from `.env.sap.example` into the private backend `.env` file and fill them using your SAP administrator's Service Layer URL, company database, integration user, and chart-of-accounts codes. Never commit `.env` or share passwords in chat. Restart the backend after configuration. In School Management > Accounting > SAP Integration, test the connection and select finance transactions to export as balanced JournalEntries. Test on a SAP test company first and have your accountant confirm the clearing, income, and expense account mapping. The app records export status to avoid sending an already confirmed transaction again.

## Password recovery (email and SMS)

The login page supports password reset by email, SMS, or both. Codes expire after 10 minutes, allow five attempts, and changing a password invalidates existing sign-in tokens. Configure at least one delivery method in the backend `.env`:

- Email: `RESEND_API_KEY` and `PASSWORD_RESET_FROM` (a sender address verified with Resend).
- SMS: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and either `TWILIO_FROM` or `TWILIO_MESSAGING_SERVICE_SID`.

You may configure both. The user can choose email, SMS, or both on the forgot-password screen. Parent accounts use the phone number attached to the guardian record. Keep provider secrets only in the backend `.env`, never in the frontend or source control. Restart the backend after configuration. SMS provider charges and trial recipient-verification requirements depend on the provider account.
