def test_health_checks_database_connection(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["database"] == "connected"


def test_buildings_floors_and_qr_read_endpoints(client, seed_location):
    seed_location()

    buildings = client.get("/api/buildings")
    assert buildings.status_code == 200
    assert buildings.json()[0]["id"] == "b1"

    floors = client.get("/api/buildings/b1/floors")
    assert floors.status_code == 200
    assert floors.json()[0]["id"] == "f1"

    qr = client.get("/api/qr/test-f1")
    assert qr.status_code == 200
    assert qr.json()["qr_code"] == "TEST-F1"
    assert qr.json()["floor"]["id"] == "f1"
    assert qr.json()["building"]["id"] == "b1"


def test_missing_building_and_qr_return_not_found(client):
    assert client.get("/api/buildings/missing").status_code == 404
    assert client.get("/api/qr/missing").status_code == 404
