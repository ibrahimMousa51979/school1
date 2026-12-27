# Al Rawda School System

This is the standalone school project. It has its own backend, frontend, MongoDB database, and school staff accounts; Blog uses a separate backend and database configuration.

## Start the school system

1. Make sure MongoDB is running on this computer.
2. In `backend`, run `npm install`, copy `.env.example` to `.env`, and set the JWT secret and first administrator details.
3. In `backend`, run `npm run seed:admin` once, then `npm run dev`.
4. In `frontend`, run `npm install`, then `npm run dev`.
5. Open `http://localhost:5174`. The API uses `http://localhost:3100`.

The backend defaults to its own database, `alrawda-school`. School users and records are separate from Blog data. Existing records in the previous database are not copied automatically.

See [backend setup](backend/README.md), [frontend setup](frontend/README.md), and [school operations guide](SCHOOL_SYSTEM.md).
