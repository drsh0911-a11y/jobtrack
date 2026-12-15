from conftest import auth_header


def test_register_login_and_duplicate(client):
    auth_header(client)
    r = client.post("/api/auth/register", json={"email": "A@test.com", "password": "password123"})
    assert r.status_code == 409
    r = client.post("/api/auth/login", data={"username": "a@test.com", "password": "password123"})
    assert r.status_code == 200 and r.json()["access_token"]
    r = client.post("/api/auth/login", data={"username": "a@test.com", "password": "wrong-pass"})
    assert r.status_code == 401


def test_requires_token(client):
    assert client.get("/api/applications").status_code == 401
    bad = {"Authorization": "Bearer not-a-token"}
    assert client.get("/api/applications", headers=bad).status_code == 401


def test_crud_flow(client):
    h = auth_header(client)
    r = client.post("/api/applications", headers=h, json={"company": "Acme", "role": "Backend Intern"})
    assert r.status_code == 201
    app_id = r.json()["id"]
    assert r.json()["status"] == "applied"

    r = client.patch(f"/api/applications/{app_id}", headers=h, json={"status": "interview"})
    assert r.json()["status"] == "interview"

    assert client.get(f"/api/applications/{app_id}", headers=h).status_code == 200
    assert client.delete(f"/api/applications/{app_id}", headers=h).status_code == 204
    assert client.get(f"/api/applications/{app_id}", headers=h).status_code == 404


def test_users_cannot_see_each_others_data(client):
    h1 = auth_header(client, "one@test.com")
    h2 = auth_header(client, "two@test.com")
    app_id = client.post("/api/applications", headers=h1, json={"company": "A", "role": "R"}).json()["id"]
    assert client.get(f"/api/applications/{app_id}", headers=h2).status_code == 404
    assert client.delete(f"/api/applications/{app_id}", headers=h2).status_code == 404
    assert client.get("/api/applications", headers=h2).json()["total"] == 0


def test_filter_search_pagination(client):
    h = auth_header(client)
    for i in range(5):
        client.post("/api/applications", headers=h, json={"company": f"Co{i}", "role": "Data Engineer"})
    client.post("/api/applications", headers=h, json={"company": "Zeta", "role": "QA", "status": "rejected"})

    assert client.get("/api/applications?status=rejected", headers=h).json()["total"] == 1
    assert client.get("/api/applications?q=data", headers=h).json()["total"] == 5
    page = client.get("/api/applications?size=2&page=3", headers=h).json()
    assert page["total"] == 6 and len(page["items"]) == 2


def test_stats(client):
    h = auth_header(client)
    for st in ["wishlist", "applied", "applied", "interview", "rejected"]:
        client.post("/api/applications", headers=h, json={"company": "C", "role": "R", "status": st})
    s = client.get("/api/applications/stats", headers=h).json()
    assert s["total"] == 5
    assert s["by_status"]["applied"] == 2
    assert s["response_rate"] == 0.5  # 2 answered out of 4 sent


def test_validation(client):
    h = auth_header(client)
    assert client.post("/api/applications", headers=h, json={"company": "", "role": "R"}).status_code == 422
    assert client.post("/api/auth/register", json={"email": "bad", "password": "password123"}).status_code == 422
    assert client.post("/api/auth/register", json={"email": "x@y.com", "password": "short"}).status_code == 422
