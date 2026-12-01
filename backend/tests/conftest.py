import pytest
from backend.app.database import reset_database_tables, init_db
from backend.app.seed_data import seed_project_data

@pytest.fixture(autouse=True)
def reset_db_state():
    reset_database_tables()
    init_db()
    seed_project_data()
    yield
