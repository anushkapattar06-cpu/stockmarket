# Workspace instructions

- Frontend code lives in `frontend/` and uses React, Vite, JavaScript, and CSS.
- Backend code lives in `backend/` and uses Flask, SQLAlchemy, and the REST API under `/api`.
- Keep dashboard fixture values visibly labeled as sample data; never present fixtures as live prices or actual predictions.
- Forecast endpoints must require an uploaded dataset and a trained model. Keep the financial disclaimer and signal thresholds visible.
- Do not add sentiment analysis.
- Run backend tests with `python -m unittest discover -s tests -v` from `backend/` and validate the frontend with `npm run build` from `frontend/` when Node.js is available.
- Keep credentials in local `.env` files; do not commit them.
