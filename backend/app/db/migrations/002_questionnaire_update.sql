-- Questionnaire update: employment type and the rate-rise question replace
-- job/city stability and the 1-5 risk scale. Run after 001, before deploying.

ALTER TABLE sessions ALTER COLUMN job_city_stability BIT NULL;
GO
ALTER TABLE sessions ALTER COLUMN risk_appetite TINYINT NULL;
GO
ALTER TABLE sessions ADD
    employment_type NVARCHAR(20) NULL,
    rate_rise_response NVARCHAR(20) NULL;
GO
