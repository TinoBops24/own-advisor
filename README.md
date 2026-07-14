# Buy or Rent Advisor

Buy or Rent Advisor is a South African financial decision-support application that helps users compare the affordability of buying and renting a home. It evaluates the user’s financial position and personal circumstances to provide a buy or rent recommendation. Once the evaluation is complete, the user receives an AI-generated explanation of the recommendation in plain language.

## Technology Stack

* FastAPI
* Next.js
* Tailwind CSS
* Azure SQL
* Azure AI Document Intelligence

## Running Locally

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The application requires the relevant environment variables to be configured in `backend/.env`.

> Buy or Rent Advisor is a decision-support tool and does not constitute financial advice or home-loan approval.
