from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect

from app.core.config import get_settings


def test_alembic_initial_migration_creates_all_12_tables(tmp_path: Path, monkeypatch) -> None:
    db_file = tmp_path / "alembic_test.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file}")
    get_settings.cache_clear()

    backend_dir = Path(__file__).resolve().parents[1]
    alembic_cfg = Config(str(backend_dir / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(backend_dir / "migrations"))

    command.upgrade(alembic_cfg, "head")

    engine = create_engine(f"sqlite:///{db_file}")
    tables = set(inspect(engine).get_table_names())
    expected = {
        "users",
        "caregiver_links",
        "routines",
        "medications",
        "medication_logs",
        "check_ins",
        "alerts",
        "approvals",
        "conversations",
        "messages",
        "activity_logs",
        "agent_traces",
    }
    assert expected.issubset(tables)
    get_settings.cache_clear()
