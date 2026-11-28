# Database tables and session

import uuid

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    SmallInteger,
    String,
    Text,
    create_engine,
    text,
)
from sqlalchemy.dialects.mssql import UNIQUEIDENTIFIER
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import settings


class Base(DeclarativeBase):
    pass


class SessionRow(Base):
    # One assessment answer row

    __tablename__ = "sessions"

    id = Column(UNIQUEIDENTIFIER, primary_key=True, default=lambda: str(uuid.uuid4()))
    income = Column(Numeric(12, 2), nullable=False)
    savings = Column(Numeric(12, 2), nullable=False)
    purchase_price = Column(Numeric(12, 2), nullable=False)
    monthly_living_expenses = Column(Numeric(12, 2), nullable=False, default=0)
    current_housing_cost = Column(Numeric(12, 2), nullable=False, default=0)
    living_arrangement = Column(String(30), nullable=False)
    location = Column(String(120), nullable=True)
    # Replaced by employment_type and rate_rise_response; kept so older sessions still load
    job_city_stability = Column(Boolean, nullable=True)
    time_horizon = Column(Numeric(4, 1), nullable=False)
    max_rent_utilities = Column(Numeric(12, 2), nullable=False)
    risk_appetite = Column(SmallInteger, nullable=True)
    employment_type = Column(String(20), nullable=True)
    rate_rise_response = Column(String(20), nullable=True)
    # Finance model answers; nullable so sessions from before them still load
    gross_income = Column(Numeric(12, 2), nullable=True)
    first_time_buyer = Column(Boolean, nullable=True)
    property_type = Column(String(20), nullable=True)
    monthly_levy = Column(Numeric(12, 2), nullable=False, default=0)
    monthly_rates = Column(Numeric(12, 2), nullable=True)
    # Statement header period
    statement_period_start = Column(Date, nullable=True)
    statement_period_end = Column(Date, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=text("SYSUTCDATETIME()"))


class DebtRow(Base):
    __tablename__ = "debts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(
        UNIQUEIDENTIFIER, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False
    )
    debt_type = Column(String(30), nullable=False)
    monthly_repayment = Column(Numeric(12, 2), nullable=False)
    remaining_months = Column(SmallInteger, nullable=True)
    ongoing = Column(Boolean, nullable=False, default=False)


class TransactionRow(Base):
    # Classified statement rows

    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(
        UNIQUEIDENTIFIER, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False
    )
    description = Column(String(400), nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)
    txn_date = Column(Date, nullable=True)
    is_credit = Column(Boolean, nullable=False, default=False)
    category = Column(String(30), nullable=False)
    confidence = Column(Numeric(4, 3), nullable=False)
    source_tier = Column(String(20), nullable=False)


class ScoringRow(Base):
    # Saved score

    __tablename__ = "scoring_results"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(
        UNIQUEIDENTIFIER, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False
    )
    verdict = Column(String(10), nullable=False)
    composite_score = Column(Numeric(5, 1), nullable=False)
    factor_scores = Column(Text, nullable=False)


# Give paused Azure SQL databases time to wake up
# Replace dropped pooled connections before use
RESUME_TIMEOUT_SECONDS = 90

# API returns 503 without DB
engine = (
    create_engine(
        settings.database_url,
        pool_pre_ping=True,
        connect_args={"timeout": RESUME_TIMEOUT_SECONDS},
    )
    if settings.database_url
    else None
)
SessionLocal = (
    sessionmaker(bind=engine, autoflush=False, autocommit=False) if engine is not None else None
)
