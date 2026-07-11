# Database tables and session.

import uuid

from sqlalchemy import (
    Boolean,
    Column,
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
    # One assessment answer row.

    __tablename__ = "sessions"

    id = Column(UNIQUEIDENTIFIER, primary_key=True, default=lambda: str(uuid.uuid4()))
    income = Column(Numeric(12, 2), nullable=False)
    savings = Column(Numeric(12, 2), nullable=False)
    purchase_price = Column(Numeric(12, 2), nullable=False)
    monthly_living_expenses = Column(Numeric(12, 2), nullable=False, default=0)
    existing_debt_repayment = Column(Numeric(12, 2), nullable=False, default=0)
    location = Column(String(120), nullable=True)
    job_city_stability = Column(SmallInteger, nullable=False)
    time_horizon = Column(Numeric(4, 1), nullable=False)
    max_rent_utilities = Column(Numeric(12, 2), nullable=False)
    maintenance_buffer = Column(Boolean, nullable=False, default=False)
    risk_appetite = Column(SmallInteger, nullable=False)
    created_at = Column(DateTime, nullable=False, server_default=text("SYSUTCDATETIME()"))


class TransactionRow(Base):
    # Classified statement rows.

    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(
        UNIQUEIDENTIFIER, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False
    )
    description = Column(String(400), nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)
    category = Column(String(30), nullable=False)
    confidence = Column(Numeric(4, 3), nullable=False)
    source_tier = Column(String(20), nullable=False)


class ScoringRow(Base):
    # Saved score.

    __tablename__ = "scoring_results"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(
        UNIQUEIDENTIFIER, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False
    )
    verdict = Column(String(10), nullable=False)
    composite_score = Column(Numeric(5, 1), nullable=False)
    # Longest value is moderate-high.
    confidence_band = Column(String(20), nullable=False)
    factor_scores = Column(Text, nullable=False)


# API returns 503 without DB.
engine = create_engine(settings.database_url, pool_pre_ping=True) if settings.database_url else None
SessionLocal = (
    sessionmaker(bind=engine, autoflush=False, autocommit=False) if engine is not None else None
)
