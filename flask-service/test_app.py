import unittest
from app import app, compute_match


class TestFlaskMatchingService(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_health_endpoint(self):
        resp = self.client.get("/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertEqual(data["status"], "OK")

    def test_direct_swap_detection(self):
        prasad = {
            "skillsOffered": [{"skillName": "Python"}],
            "skillsWanted": [{"skillName": "React"}],
            "availability": [{"day": "Monday"}],
        }
        pranav = {
            "id": "u2",
            "skillsOffered": [{"skillName": "React"}],
            "skillsWanted": [{"skillName": "Python"}],
            "availability": [{"day": "Monday"}],
            "averageRating": 4.8,
        }
        match = compute_match(prasad, pranav)
        self.assertTrue(match["isDirectSwap"])
        self.assertEqual(match["matchedSkills"], ["react"])
        self.assertEqual(match["reciprocalSkills"], ["python"])
        self.assertGreaterEqual(match["compatibilityScore"], 80)

    def test_match_endpoint_handles_multiple_candidates(self):
        payload = {
            "currentUser": {
                "skillsOffered": [{"skillName": "Node.js"}],
                "skillsWanted": [{"skillName": "Figma"}],
            },
            "candidates": [
                {"id": "c1", "skillsOffered": [{"skillName": "Figma"}], "skillsWanted": []},
                {"id": "c2", "skillsOffered": [{"skillName": "Java"}], "skillsWanted": []},
            ],
        }
        resp = self.client.post("/match", json=payload)
        self.assertEqual(resp.status_code, 200)
        matches = resp.get_json()["matches"]
        self.assertEqual(len(matches), 2)
        self.assertGreater(matches[0]["compatibilityScore"], matches[1]["compatibilityScore"])


if __name__ == "__main__":
    unittest.main()
