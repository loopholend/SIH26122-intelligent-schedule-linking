import re
from typing import Dict, Any, List, Optional

# Vernacular keywords mapping
ACTIVITY_KEYWORDS = {
    "shuttering": ["shuttering", "formwork", "shutter", "staging", "centring", "stripping"],
    "reinforcement": ["reinforcement", "rebar", "steel", "binding", "saria", "tying", "cage"],
    "concrete": ["concrete", "concreting", "casting", "pour", "rcc", "dhalai", "dalai", "tremie"],
    "drilling": ["drilling", "boring", "piling", "excavation", "rig", "hole"],
    "pile cap": ["pile cap", "cap casting", "cap shuttering", "cap rebar"],
    "pier cap": ["pier cap", "hammerhead", "pedestal"],
    "bearing": ["bearing", "elastomeric", "pot-ptfe", "pedestal bearing"],
    "girder": ["girder", "beam", "segment", "erection", "launching"],
    "deck": ["deck slab", "deck", "driving slab"],
    "wearing coat": ["wearing coat", "asphalt", "bituminous", "tarring", "surface"],
    "electrical": ["electrical", "cable", "lighting", "illumination", "substation", "conduit", "duct", "tray", "scada", "earthing", "luminaire", "transformer", "lightning"],
    "expansion joint": ["expansion joint", "joint", "barrier", "handrail", "drainage", "waterproofing"],
    "testing": ["testing", "test", "sensor", "deflection", "cctv", "signage", "audit", "ultrasonic", "sonic", "core extraction", "post-tensioning"],
}

STATUS_KEYWORDS = {
    "COMPLETED": ["completed", "complete", "ho gaya", "khatam", "done", "finished", "poora hua", "nipta diya"],
    "IN_PROGRESS": ["started", "shuru", "in progress", "chalu", "chal raha hai", "ongoing", "underway"],
    "STOPPED": ["stopped", "ruka", "rok diya", "bandh", "delayed", "nahi hua", "stuck", "hold"],
}

HINDRANCE_KEYWORDS = {
    "Rain": ["rain", "baarish", "barish", "heavy shower", "waterlogging", "wet site"],
    "Equipment Breakdown": ["breakdown", "rig kharab", "crane breakdown", "pump fail", "mixer fault", "mechanical failure"],
    "Material Shortage": ["material shortage", "cement nahi aaya", "rebar shortage", "sand shortage", "diesel shortage"],
    "Safety Stop": ["safety stop", "harness", "danger", "accident", "unsafe", "stop work"],
    "Site Access / Obstruction": ["traffic", "jam", "access road", "encroachment", "utility line", "obstruction"],
}

_STOPWORDS = {
    "aaj", "kal", "ka", "ke", "ki", "ko", "se", "me", "hai", "ho", "gaya", "hui", "hua",
    "complete", "completed", "done", "finished", "started", "ongoing", "stopped", "delayed",
    "the", "and", "for", "of", "in", "on", "to", "is", "was", "were", "with", "today",
    "work", "task", "activity", "status", "report", "around", "about", "approx", "passed",
    "quality", "check", "by", "team",
}


def _extract_location(text_lower: str) -> Optional[str]:
    loc_patterns = [
        r'\b(pier\s*[-_#]?\s*\d+)\b',
        r'\b(p\s*[-_#]?\s*\d+)\b',
        r'\b(pile\s*[-_#]?\s*[a-z0-9]+)\b',
        r'\b(span\s*[-_#]?\s*\d+)\b',
        r'\b(abutment\s*[-_#]?\s*[a-z0-9]+)\b',
        r'\b(ch\s*\d+\+\d+)\b',
        r'\b(deck\s*slab)\b',
        r'\b(girder\s*[a-z0-9]+)\b',
    ]
    for pattern in loc_patterns:
        m = re.search(pattern, text_lower)
        if m:
            raw_match = m.group(1).title()
            if re.match(r'^P\s*[-_#]?\s*(\d+)$', raw_match, re.IGNORECASE):
                num = re.search(r'\d+', raw_match).group(0)
                return f"Pier {num}"
            return raw_match
    return None


def _tokenize_meaningful(text: str) -> set:
    tokens = set(re.findall(r'[a-z0-9]+', text.lower()))
    return {t for t in tokens if len(t) >= 2 and t not in _STOPWORDS and not re.match(r'^\d+$', t)}


def extract_entities_from_text(raw_text: str) -> Dict[str, Any]:
    text_lower = raw_text.lower()

    # 0. Explicit Activity Code extraction (e.g. ACT-001, ACT-SP14-SHUT)
    code_match = re.search(r'\b(ACT-[A-Z0-9-]+)\b', raw_text, re.IGNORECASE)
    activity_code = code_match.group(1).upper() if code_match else None

    # 1. Location / Spatial extraction
    location = _extract_location(text_lower)

    # 2. Activity Keyword Extraction
    activity = None
    for act_norm, synonyms in ACTIVITY_KEYWORDS.items():
        for syn in synonyms:
            if syn in text_lower:
                activity = act_norm.title()
                break
        if activity:
            break

    # 3. Status Extraction (check primary clause first)
    clauses = re.split(r'[,;]|\blekin\b|\bbut\b|\bwajah se\b', text_lower)
    primary_clause = clauses[0] if clauses else text_lower

    status = "IN_PROGRESS"
    status_found = False
    for st_norm in ["COMPLETED", "STOPPED", "IN_PROGRESS"]:
        for syn in STATUS_KEYWORDS[st_norm]:
            if re.search(rf'\b{re.escape(syn)}\b', primary_clause) or (len(syn.split()) > 1 and syn in primary_clause):
                status = st_norm
                status_found = True
                break
        if status_found:
            break

    if not status_found:
        for st_norm in ["COMPLETED", "STOPPED", "IN_PROGRESS"]:
            for syn in STATUS_KEYWORDS[st_norm]:
                if re.search(rf'\b{re.escape(syn)}\b', text_lower) or (len(syn.split()) > 1 and syn in text_lower):
                    status = st_norm
                    status_found = True
                    break
            if status_found:
                break

    # 4. Time Extraction
    time_val = None
    time_patterns = [
        r'(\d{1,2}\s*(?:baje|pm|am|hours|hrs|:00))',
        r'(\d{1,2}:\d{2}\s*(?:am|pm)?)',
    ]
    for pattern in time_patterns:
        tm = re.search(pattern, text_lower)
        if tm:
            raw_time = tm.group(1).strip()
            if "baje" in raw_time:
                num = int(re.search(r'\d+', raw_time).group(0))
                time_val = f"{num + 12 if num < 7 else num}:00"
            else:
                time_val = raw_time
            break

    # 5. Hindrance Extraction
    hindrance = None
    for hind_norm, synonyms in HINDRANCE_KEYWORDS.items():
        for syn in synonyms:
            if syn in text_lower:
                hindrance = hind_norm
                break
        if hindrance:
            break

    # 6. Next Activity Extraction
    next_activity = None
    if "nahi hua" in text_lower or "postponed" in text_lower or "next" in text_lower or "could not" in text_lower:
        for act_norm, synonyms in ACTIVITY_KEYWORDS.items():
            if act_norm.title() != activity:
                for syn in synonyms:
                    if syn in text_lower:
                        next_activity = act_norm.title()
                        break
            if next_activity:
                break

    # 7. Quantity Extraction
    quantity = None
    unit = None
    qty_match = re.search(r'(\d+(?:\.\d+)?)\s*(m3|cu\.m|cum|m³|mt|bags|nos|%|meters|rm)\b', text_lower)
    if qty_match:
        quantity = float(qty_match.group(1))
        unit = qty_match.group(2).upper()
        if unit in ('CU.M', 'CUM', 'M3'):
            unit = 'm³'
    elif status == "COMPLETED":
        quantity = 100.0
        unit = "%"

    primary_tokens = _tokenize_meaningful(primary_clause) or _tokenize_meaningful(raw_text)

    return {
        "activity_code": activity_code,
        "location": location,
        "activity": activity,
        "status": status,
        "time": time_val or "16:00",
        "hindrance": hindrance,
        "next_activity": next_activity,
        "quantity": quantity,
        "unit": unit,
        "raw_tokens": sorted(primary_tokens),
    }


def _matches_location_token(target_loc: str, text: str) -> bool:
    """Boundary-safe location check so 'pier 1' / 'p1' does NOT falsely match 'p11' or 'pier 14'."""
    num_m = re.search(r'\d+', target_loc)
    text_low = text.lower()
    if num_m:
        num = num_m.group(0)
        if re.search(rf'\b(?:pier|p|pile|span)\s*[-_#]?\s*{num}\b', text_low):
            return True
    norm_target = target_loc.lower().replace(" ", "").replace("-", "")
    norm_text = text_low.replace(" ", "").replace("-", "")
    return len(norm_target) >= 4 and norm_target in norm_text


def rank_wbs_candidates(extracted: Dict[str, Any], project_activities: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Ranks candidate schedule activities across all 100 weighted tasks using:
    - Exact activity code match (ACT-001 -> 0.85)
    - Spatial / Pier number boundary match (up to 0.45)
    - Activity domain keyword match (up to 0.38)
    - Primary-clause title token overlap across all 4 departments
    """
    target_code = (extracted.get("activity_code") or "").upper()
    target_loc = (extracted.get("location") or "").lower().strip()
    target_act = (extracted.get("activity") or "").lower()
    query_tokens = set(extracted.get("raw_tokens") or [])

    candidates = []

    for act in project_activities:
        score = 0.0
        reasons = []

        act_title = act.get("title", "")
        act_title_low = act_title.lower()
        act_code = (act.get("code") or "").upper()
        act_code_low = act_code.lower()
        spatial_tag = act.get("spatial_tag") or ""
        wbs_title = act.get("wbs_title") or ""

        # 0. Exact activity code match
        if target_code and act_code == target_code:
            score += 0.85
            reasons.append(f"Exact task code match '{act_code}'")

        # 1. Spatial Match (boundary-safe!)
        if target_loc:
            if _matches_location_token(target_loc, f"{act_title} {act_code} {spatial_tag}"):
                score += 0.40
                reasons.append(f"Spatial match on '{spatial_tag or act_title}'")
                if _matches_location_token(target_loc, f"{act_title} {act_code}"):
                    score += 0.05
                    reasons.append("Exact location in task title/code")

        # 2. Activity keyword match
        if target_act:
            if target_act in act_title_low or target_act in act_code_low:
                score += 0.38
                reasons.append(f"Direct activity keyword match '{target_act}'")
            else:
                for s in ACTIVITY_KEYWORDS.get(target_act, []):
                    if s in act_title_low or s in act_code_low:
                        score += 0.32
                        reasons.append(f"Synonym match '{s}' for '{target_act}'")
                        break

        # 3. Title token similarity (handles ALL 100 tasks across Civil/Electrical/Structural/HSE!)
        if query_tokens:
            title_tokens = _tokenize_meaningful(f"{act_title} {wbs_title}")
            if title_tokens:
                overlap = query_tokens & title_tokens
                union_count = max(len(query_tokens | title_tokens), 1)
                jaccard = len(overlap) / union_count
                overlap_cap = 0.14 if (target_loc or target_code) else 0.50
                if len(overlap) >= 2 or (len(overlap) == 1 and len(title_tokens) <= 3):
                    token_bonus = round(jaccard * overlap_cap, 2)
                    score += token_bonus
                    reasons.append(f"Title term match: {', '.join(sorted(overlap))}")

        # 4. Status synergy bonus
        if act.get("status") == "IN_PROGRESS" and extracted.get("status") in ("COMPLETED", "IN_PROGRESS"):
            score += 0.03
            reasons.append("Activity currently IN_PROGRESS")

        final_confidence = min(round(score, 2), 0.99)

        if final_confidence >= 0.25:
            candidates.append({
                "activity_id": act["activity_id"],
                "wbs_node_id": act.get("wbs_node_id"),
                "code": act["code"],
                "title": act["title"],
                "department": act.get("department", "Civil"),
                "weight_percentage": act.get("weight_percentage", 1.0),
                "spatial_tag": act.get("spatial_tag"),
                "wbs_title": act.get("wbs_title"),
                "planned_start": act["planned_start"],
                "planned_finish": act["planned_finish"],
                "measurement_method": act["measurement_method"],
                "planned_quantity": act.get("planned_quantity", 100.0),
                "quantity_unit": act.get("quantity_unit", "%"),
                "current_progress": act.get("actual_progress_percentage", 0.0),
                "confidence_score": final_confidence,
                "matching_reasons": reasons,
            })

    candidates.sort(key=lambda x: x["confidence_score"], reverse=True)
    return candidates
