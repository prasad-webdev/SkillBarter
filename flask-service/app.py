"""SkillBarter Python + Flask Skill Compatibility & Matching Service."""
import os
from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)


def _norm(items, key="skillName"):
    out = set()
    for item in items or []:
        if isinstance(item, dict):
            val = str(item.get(key, "")).strip().lower()
        else:
            val = str(item).strip().lower()
        if val:
            out.add(val)
    return out


def compute_match(current_user: dict, candidate: dict) -> dict:
    my_offer = _norm(current_user.get("skillsOffered"))
    my_want = _norm(current_user.get("skillsWanted"))
    my_days = _norm(current_user.get("availability"), key="day")

    cand_offer = _norm(candidate.get("skillsOffered"))
    cand_want = _norm(candidate.get("skillsWanted"))
    cand_days = _norm(candidate.get("availability"), key="day")

    # Skills they can teach me + skills I can teach them
    they_teach_me = sorted(my_want & cand_offer)
    i_teach_them = sorted(my_offer & cand_want)
    is_direct_swap = bool(they_teach_me and i_teach_them)

    # Compatibility formula aligned with Synopsis:
    # skill_overlap * 0.4 + availability_overlap * 0.3 + rating_score * 0.2 + swap_possible * 0.1
    want_denom = max(len(my_want), 1)
    offer_denom = max(len(cand_want), 1)
    skill_score = (len(they_teach_me) / want_denom) * 0.6 + (len(i_teach_them) / offer_denom) * 0.4
    skill_score = min(skill_score, 1.0)

    avail_overlap = len(my_days & cand_days) / max(len(my_days), 1) if my_days and cand_days else 0.5
    avg_rating = float(candidate.get("averageRating") or 0)
    rating_score = (avg_rating / 5.0) if avg_rating > 0 else 0.7
    swap_score = 1.0 if is_direct_swap else 0.0

    total = round((skill_score * 0.4 + avail_overlap * 0.3 + rating_score * 0.2 + swap_score * 0.1) * 100)
    total = max(10, min(total, 100))

    return {
        "userId": candidate.get("id"),
        "compatibilityScore": total,
        "isDirectSwap": is_direct_swap,
        "matchedSkills": they_teach_me,
        "reciprocalSkills": i_teach_them,
    }


@app.get("/health")
def health():
    return jsonify({"status": "OK", "service": "SkillBarter Flask Matching Engine"})


@app.post("/match")
def match_users():
    payload = request.get_json(silent=True) or {}
    current_user = payload.get("currentUser") or {}
    candidates = payload.get("candidates") or []
    results = [compute_match(current_user, cand) for cand in candidates]
    return jsonify({"matches": results})


if __name__ == "__main__":
    port = int(os.environ.get("FLASK_PORT", 5001))
    print(f"🐍 Flask Matching Service running on http://localhost:{port}")
    app.run(host="0.0.0.0", port=port, debug=False)
