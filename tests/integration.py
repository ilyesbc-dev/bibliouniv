"""HTTP integration checks. Run ONLY with the disposable CI fixture and loopback API."""
import http.cookiejar
import json
import os
import urllib.request
import urllib.error
import unittest

BASE = "http://127.0.0.1:8080/"
PASSWORD = os.environ.get("TEST_PASSWORD")
if os.environ.get("DB_NAME") != "bibliouniv_test" or os.environ.get("DB_HOST") != "127.0.0.1" or not PASSWORD:
    raise RuntimeError("Refusing to run outside the isolated test database.")

class Client:
    def __init__(self):
        self.cookies = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cookies))
    def request(self, path, expected=200, body=None, headers=None, method=None):
        request_headers = {"Accept": "application/json"}
        if body is not None:
            request_headers.update({"Content-Type": "application/json", "X-Biblio-Request": "1"})
        request_headers.update(headers or {})
        req = urllib.request.Request(BASE + path, data=json.dumps(body).encode() if body is not None else None,
                                     headers=request_headers, method=method)
        try:
            response = self.opener.open(req, timeout=15)
        except urllib.error.HTTPError as error:
            response = error
        with response:
            self.headers = response.headers
            data = json.load(response)
            assert response.status == expected, f"{path}: expected {expected}, got {response.status}: {data}"
            return data
    def login(self, email):
        data = self.request("auth/login.php", body={"email": email, "password": PASSWORD})
        assert data["success"]
        assert any(c.name == "PHPSESSID" for c in self.cookies)
        assert "mot_de_passe" not in data["user"]
        return data["user"]

class BiblioIntegration(unittest.TestCase):
    def test_01_public_catalogue(self):
        c = Client()
        self.assertEqual(c.request("health.php")["database"], "connected")
        result = c.request("ajax/books_search.php?q=Clean%20Code")
        self.assertEqual(result["pagination"]["total"], 1)
        self.assertIn("Clean Code", result["books"][0]["titre"])
        result = c.request("ajax/books_search.php?categorie_id=1&disponibilite=disponible&sort=title&limit=50")
        self.assertTrue(result["books"])
        self.assertTrue(all(b["categorie_id"] == 1 and b["nb_disponibles"] > 0 for b in result["books"]))
        self.assertEqual(c.request("ajax/books_search.php?q=%27%20OR%201%3D1")["pagination"]["total"], 0)
        self.assertTrue(c.request("ajax/book_detail.php?id=1")["success"])
    def test_02_auth_and_csrf(self):
        c = Client()
        c.request("admin/dashboard.php", expected=401)
        tls = Client()
        tls.request("auth/me.php", headers={"X-Forwarded-Proto":"https"})
        cookie = tls.headers.get("Set-Cookie", "").lower()
        self.assertIn("secure", cookie)
        self.assertIn("httponly", cookie)
        self.assertIn("samesite=lax", cookie)
        c.request("auth/login.php", expected=403, body={}, headers={"Origin": "https://evil.example"})
        c.request("auth/login.php", expected=403, body={}, headers={"X-Biblio-Request": ""})
        c.request("auth/login.php", expected=401, body={"email":"yasmine.amrani@univ.dz","password":"incorrect"})
        self.assertEqual(c.login("yasmine.amrani@univ.dz")["role"], "etudiant")
        self.assertTrue(c.request("auth/me.php")["authenticated"])
        c.request("admin/dashboard.php", expected=403)
        c.request("auth/logout.php", expected=405)
        c.request("auth/logout.php", body={})
        self.assertFalse(c.request("auth/me.php")["authenticated"])
    def test_03_reservation_and_admin_workflow(self):
        student, overdue, admin = Client(), Client(), Client()
        student.login("yasmine.amrani@univ.dz")
        overdue.login("mehdi.bouzid@univ.dz")
        admin.login("admin@bibliouniv.dz")
        self.assertTrue(admin.request("admin/dashboard.php")["success"])
        rid = student.request("ajax/reserve_book.php", expected=201, body={"livre_id":22})["reservation_id"]
        student.request("ajax/reserve_book.php", expected=409, body={"livre_id":22})
        student.request("ajax/reserve_book.php", expected=403, body={"livre_id":21})
        overdue.request("ajax/reserve_book.php", expected=403, body={"livre_id":21})
        overdue.request("ajax/cancel_reservation.php", expected=404, body={"reservation_id":rid})
        student.request("ajax/cancel_reservation.php", body={"reservation_id":rid})
        student.request("ajax/cancel_reservation.php", expected=409, body={"reservation_id":rid})
        rid = student.request("ajax/reserve_book.php", expected=201, body={"livre_id":22})["reservation_id"]
        admin.request("admin/reservations.php", body={"id":rid,"action":"validate"})
        admin.request("admin/reservations.php", expected=409, body={"id":rid,"action":"validate"})
        loans = admin.request("admin/emprunts.php?statut=en_cours")["loans"]
        loan = next(l for l in loans if int(l["livre_id"]) == 22 and int(l["utilisateur_id"]) == 2)
        admin.request("admin/emprunts.php", body={"id":loan["id"],"action":"return"})
        admin.request("admin/emprunts.php", expected=409, body={"id":loan["id"],"action":"return"})
        category = admin.request("admin/categories.php", expected=201, body={"action":"create","nom":"Isolated CI category"})["id"]
        admin.request("admin/categories.php", body={"action":"update","id":category,"nom":"Updated CI category"})
        self.assertTrue(any(int(c["id"]) == category and c["nom"] == "Updated CI category" for c in admin.request("admin/categories.php")["categories"]))
        # Disabling a user must invalidate their existing session. Restore fixture for subsequent checks.
        admin.request("admin/etudiants.php", body={"id":3,"actif":0})
        self.assertFalse(overdue.request("auth/me.php")["authenticated"])
        admin.request("admin/etudiants.php", body={"id":3,"actif":1})

if __name__ == "__main__":
    unittest.main(verbosity=2)
