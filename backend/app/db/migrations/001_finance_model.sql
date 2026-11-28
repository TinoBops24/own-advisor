-- Finance model answers on an existing database


ALTER TABLE sessions ADD
    gross_income DECIMAL(12, 2) NULL,
    first_time_buyer BIT NULL,
    property_type NVARCHAR(20) NULL,
    monthly_levy DECIMAL(12, 2) NOT NULL CONSTRAINT df_sessions_monthly_levy DEFAULT 0,
    monthly_rates DECIMAL(12, 2) NULL;
GO
