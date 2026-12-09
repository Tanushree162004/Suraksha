import secrets

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.care import CheckIn, Medication, Routine
from app.models.user import CaregiverLink, User

DEMO_PARENT_EMAIL = "demo.parent@example.com"
DEMO_CAREGIVER_EMAIL = "demo.caregiver@example.com"


def ensure_demo_accounts(db: Session) -> tuple[User, User]:
    """
    Idempotently create synthetic, non-personal demo accounts so evaluators
    can test both Parent and Caregiver journeys without local setup.
    """
    parent = db.scalars(select(User).where(User.email == DEMO_PARENT_EMAIL)).first()
    if not parent:
        parent = User(
            full_name="Demo Parent (Asha)",
            email=DEMO_PARENT_EMAIL,
            hashed_password=hash_password(secrets.token_urlsafe(24)),
            role="parent",
            preferred_language="en",
            emergency_contact_name="Demo Caregiver (Rohan)",
            emergency_contact_phone="+91-00000-00000",
        )
        db.add(parent)
        db.flush()

        db.add_all(
            [
                Routine(
                    parent_id=parent.id,
                    title="Morning Walk & Sunlight",
                    description="15 minutes easy walk on the terrace or park.",
                    scheduled_time="07:30",
                    frequency="daily",
                ),
                Routine(
                    parent_id=parent.id,
                    title="Afternoon Hydration Check",
                    description="Drink a full glass of water.",
                    scheduled_time="15:00",
                    frequency="daily",
                ),
                Medication(
                    parent_id=parent.id,
                    name="Vitamin D3 Supplement (Sample)",
                    dosage="1 capsule after breakfast",
                    schedule_time="09:00",
                    instructions="Sample wellness item for demo purposes.",
                ),
                CheckIn(
                    parent_id=parent.id,
                    mood="good",
                    energy_level=4,
                    notes="Feeling rested after morning tea.",
                ),
            ]
        )

    caregiver = db.scalars(select(User).where(User.email == DEMO_CAREGIVER_EMAIL)).first()
    if not caregiver:
        caregiver = User(
            full_name="Demo Caregiver (Rohan)",
            email=DEMO_CAREGIVER_EMAIL,
            hashed_password=hash_password(secrets.token_urlsafe(24)),
            role="caregiver",
            preferred_language="en",
        )
        db.add(caregiver)
        db.flush()

    existing_link = db.scalars(
        select(CaregiverLink).where(
            CaregiverLink.parent_id == parent.id,
            CaregiverLink.caregiver_id == caregiver.id,
            CaregiverLink.status == "active",
        )
    ).first()
    if not existing_link:
        db.add(
            CaregiverLink(
                parent_id=parent.id,
                caregiver_id=caregiver.id,
                relationship_label="Family Caregiver (Demo)",
                invite_code="SURAKSHA-DEMO1",
                status="active",
                can_approve_actions=True,
            )
        )

    db.commit()
    db.refresh(parent)
    db.refresh(caregiver)
    return parent, caregiver
