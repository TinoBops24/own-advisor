-- Azure SQL schema
-- Anonymous session

CREATE TABLE sessions (
    id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
    income DECIMAL(12, 2) NOT NULL,
    savings DECIMAL(12, 2) NOT NULL,
    purchase_price DECIMAL(12, 2) NOT NULL,
    monthly_living_expenses DECIMAL(12, 2) NOT NULL DEFAULT 0,
    current_housing_cost DECIMAL(12, 2) NOT NULL DEFAULT 0,
    living_arrangement NVARCHAR(30) NOT NULL,
    location NVARCHAR(120) NULL,
    job_city_stability BIT NULL,
    time_horizon DECIMAL(4, 1) NOT NULL,
    max_rent_utilities DECIMAL(12, 2) NOT NULL,
    risk_appetite TINYINT NULL,
    employment_type NVARCHAR(20) NULL,
    rate_rise_response NVARCHAR(20) NULL,
    gross_income DECIMAL(12, 2) NULL,
    first_time_buyer BIT NULL,
    property_type NVARCHAR(20) NULL,
    monthly_levy DECIMAL(12, 2) NOT NULL DEFAULT 0,
    monthly_rates DECIMAL(12, 2) NULL,
    statement_period_start DATE NULL,
    statement_period_end DATE NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

CREATE TABLE debts (
    id INT IDENTITY PRIMARY KEY,
    session_id UNIQUEIDENTIFIER NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
    debt_type NVARCHAR(30) NOT NULL,
    monthly_repayment DECIMAL(12, 2) NOT NULL CHECK (monthly_repayment > 0),
    remaining_months SMALLINT NULL,
    ongoing BIT NOT NULL DEFAULT 0,
    CHECK (
        (ongoing = 1 AND remaining_months IS NULL)
        OR (ongoing = 0 AND remaining_months BETWEEN 1 AND 600)
    )
);
GO

-- Classified rows
CREATE TABLE transactions (
    id INT IDENTITY PRIMARY KEY,
    session_id UNIQUEIDENTIFIER NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
    description NVARCHAR(400) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    txn_date DATE NULL,
    is_credit BIT NOT NULL DEFAULT 0,
    category NVARCHAR(30) NOT NULL,
    confidence DECIMAL(4, 3) NOT NULL,
    source_tier NVARCHAR(20) NOT NULL
);
GO

-- Saved score
CREATE TABLE scoring_results (
    id INT IDENTITY PRIMARY KEY,
    session_id UNIQUEIDENTIFIER NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
    verdict NVARCHAR(10) NOT NULL,
    composite_score DECIMAL(5, 1) NOT NULL,
    factor_scores NVARCHAR(MAX) NOT NULL
);
GO

-- Purge lookup
CREATE INDEX ix_sessions_created_at ON sessions (created_at);
GO

-- Expired sessions are swept by the API when a new assessment starts,
-- so a sleeping serverless database is not woken just to purge
