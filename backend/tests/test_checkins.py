from datetime import datetime, timedelta

def test_check_in_duplicate_and_checkout(client, seed_location):
    seed_location()
    payload = {"qr_code": "test-f1", "session_id": "session-test-1"}

    created = client.post("/api/v1/check-ins", json=payload)
    assert created.status_code == 201
    assert created.json()["status"] == "active"

    duplicate = client.post("/api/v1/check-ins", json=payload)
    assert duplicate.status_code == 409

    check_in_id = created.json()["id"]
    checked_out = client.post(f"/api/v1/check-ins/{check_in_id}/checkout")
    assert checked_out.status_code == 200
    assert checked_out.json()["status"] == "checked_out"

    active = client.get("/api/v1/check-ins/active/session-test-1")
    assert active.status_code == 200
    assert active.json() is None


def test_unknown_and_disabled_qr_are_rejected(client, seed_location):
    seed_location()
    unknown = client.get("/api/v1/qr-locations/UNKNOWN")
    assert unknown.status_code == 404

    from app.db.session import get_db
    from app.main import app
    from app.models import QrLocation

    db = next(app.dependency_overrides[get_db]())
    db.query(QrLocation).filter_by(id="loc1").update({"is_enabled": False})
    db.commit()
    db.close()
    disabled = client.get("/api/v1/qr-locations/TEST-F1")
    assert disabled.status_code == 409


def test_expire_endpoint_removes_stale_check_in_from_active_crowd(client, seed_location):
    seed_location()
    created = client.post("/api/v1/check-ins", json={"qr_code": "TEST-F1", "session_id": "session-test-2"})
    assert created.status_code == 201

    from app.db.session import get_db
    from app.main import app
    from app.models import CheckIn

    db = next(app.dependency_overrides[get_db]())
    db.query(CheckIn).filter_by(id=created.json()["id"]).update({"expires_at": datetime.utcnow() - timedelta(minutes=1)})
    db.commit()
    db.close()

    expired = client.post("/api/v1/check-ins/expire")
    assert expired.status_code == 200
    assert expired.json()["expired"] == 1
    crowd = client.get("/api/v1/crowd/floors")
    assert crowd.status_code == 200
    assert crowd.json()[0]["active_check_ins"] == 0
