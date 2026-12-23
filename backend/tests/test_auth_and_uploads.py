import uuid

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32


def _register(client, admin_code=None, password="a-strong-password"):
    body = {"username": f"user_{uuid.uuid4().hex[:8]}", "password": password}
    if admin_code is not None:
        body["admin_code"] = admin_code
    return client.post("/api/auth/register", json=body)


def _auth(response):
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_register_login_and_me(client):
    r = _register(client)
    assert r.status_code == 200
    me = client.get("/api/auth/me", headers=_auth(r))
    assert me.status_code == 200
    assert me.json()["role"] == "public"


def test_wrong_admin_code_gives_public_user(client):
    r = _register(client, admin_code="guess")
    assert r.json()["user"]["role"] == "public"


def test_right_admin_code_gives_admin(client):
    r = _register(client, admin_code="test-admin-code")
    assert r.json()["user"]["role"] == "admin"


def test_short_password_rejected(client):
    assert _register(client, password="short").status_code == 422


def test_forged_token_rejected(client):
    r = client.get("/api/auth/me", headers={"Authorization": "Bearer not-a-real-token"})
    assert r.status_code == 401


def test_real_png_upload_accepted(client):
    headers = _auth(_register(client))
    r = client.post("/api/uploads", headers=headers, files={"file": ("a.png", PNG, "image/png")})
    assert r.status_code == 200
    assert r.json()["image_url"].endswith(".png")


def test_fake_image_rejected(client):
    headers = _auth(_register(client))
    r = client.post(
        "/api/uploads", headers=headers, files={"file": ("evil.png", b"<script>alert(1)</script>", "image/png")}
    )
    assert r.status_code == 400


def test_upload_needs_login(client):
    r = client.post("/api/uploads", files={"file": ("a.png", PNG, "image/png")})
    assert r.status_code == 401
