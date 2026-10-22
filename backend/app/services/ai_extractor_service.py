import re
import json
from typing import Dict, Any, List

# Vernacular keywords mapping
ACTIVITY_KEYWORDS = {
    "shuttering": ["shuttering", "formwork", "shutter", "staging", "centring", "stripping"],
    "reinforcement": ["reinforcement", "rebar", "steel", "binding", "saria", "tying", "cage"],
    "concrete": ["concrete", "concreting", "casting", "pour", "rcc", "dhalai", "dalai"],
    "drilling": ["drilling", "boring", "piling", "excavation", "rig", "hole"],
    "pile cap": ["pile cap", "cap casting", "cap shuttering", "cap rebar"],
    "pier cap": ["pier cap", "hammerhead", "pedestal"],
    "bearing": ["bearing", "elastomeric", "pot-ptfe", "pedestal bearing"],
    "girder": ["girder", "beam", "segment", "erection", "launching"],
    "deck": ["deck slab", "deck", "driving slab"],
    "wearing coat": ["wearing coat", "asphalt", "bituminous", "tarring", "surface"]
}

STATUS_KEYWORDS = {
    "COMPLETED": ["complete", "completed", "ho gaya", "khatam", "done", "finished", "poora hua", "nipta diya"],
    "IN_PROGRESS": ["started", "shuru", "in progress", "chalu", "chal raha hai", "ongoing", "underway"],
    "STOPPED": ["stopped", "ruka", "rok diya", "bandh", "delayed", "nahi hua", "stuck", "hold"]
}

HINDRANCE_KEYWORDS = {
    "Rain": ["rain", "baarish", "barish", "heavy shower", "waterlogging", "wet site"],
    "Equipment Breakdown": ["breakdown", "rig kharab", "crane breakdown", "pump fail", "mixer fault", "mechanical failure"],
    "Material Shortage": ["material shortage", "cement nahi aaya", "rebar shortage", "sand shortage", "diesel shortage"],
    "Safety Stop": ["safety stop", "harness", "danger", "accident", "unsafe", "stop work"],
    "Site Access / Obstruction": ["traffic", "jam", "access road", "encroachment", "utility line", "obstruction"]
}

def extract_entities_from_text(raw_text: str) -> Dict[str, Any]:
    text_lower = raw_text.lower()

    # 1. Location / Spatial extraction
    location = None
    loc_patterns = [
        r'(pier\s*[-_#]?\s*\d+)',
        r'(p\s*[-_#]?\s*\d+)',
        r'(pile\s*[-_#]?\s*[a-z0-9]+)',
        r'(span\s*[-_#]?\s*\d+)',
        r'(abutment\s*[-_#]?\s*[a-z0-9]+)',
        r'(ch\s*\d+\+\d+)',
        r'(deck\s*slab)',
        r'(girder\s*[a-z0-9]+)'
    ]
    for pattern in loc_patterns:
        m = re.search(pattern, text_lower)
        if m:
            raw_match = m.group(1).title()
            # Normalize P14 -> Pier 14
            if re.match(r'P\s*[-_#]?\s*(\d+)', raw_match, re.IGNORECASE):
                num = re.search(r'\d+', raw_match).group(0)
                location = f"Pier {num}"
            else:
                location = raw_match
            break

    # 2. Activity Extraction
    activity = None
    for act_norm, synonyms in ACTIVITY_KEYWORDS.items():
        for syn in synonyms:
            if syn in text_lower:
                activity = act_norm.title()
                break
        if activity:
            break

    # 3. Status Extraction (check primary clause containing the main activity first)
    clauses = re.split(r'[,;]|\blekin\b|\bbut\b|\bwajah se\b', text_lower)
    primary_clause = clauses[0] if clauses else text_lower

    status = "IN_PROGRESS"
    status_found = False
    for st_norm in ["COMPLETED", "STOPPED", "IN_PROGRESS"]:
        for syn in STATUS_KEYWORDS[st_norm]:
            if syn in primary_clause:
                status = st_norm
                status_found = True
                break
        if status_found:
            break

    if not status_found:
        for st_norm in ["COMPLETED", "STOPPED", "IN_PROGRESS"]:
            for syn in STATUS_KEYWORDS[st_norm]:
                if syn in text_lower:
                    status = st_norm
                    status_found = True
                    break
            if status_found:
                break

    # 4. Time Extraction
    time_val = None
    time_patterns = [
        r'(\d{1,2}\s*(?:baje|pm|am|hours|hrs|:00))',
        r'(\d{1,2}:\d{2}\s*(?:am|pm)?)'
    ]
    for pattern in time_patterns:
        tm = re.search(pattern, text_lower)
        if tm:
            raw_time = tm.group(1).strip()
            # Convert "4 baje" to 16:00 if context suggests afternoon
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

    # 6. Next Activity Extraction (e.g. "rain ki wajah se concrete nahi hua")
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

    # 7. Quantity Extraction (e.g. "40 m3", "50 cu.m", "25 MT", "80%")
    quantity = None
    unit = None
    qty_match = re.search(r'(\d+(?:\.\d+)?)\s*(m3|cu\.m|cum|mt|bags|nos|%|meters|rm)', text_lower)
    if qty_match:
        quantity = float(qty_match.group(1))
        unit = qty_match.group(2).upper()
        if unit in ('CU.M', 'CUM'):
            unit = 'm³'
    else:
        # Check simple percentage e.g. "half done", "complete"
        if status == "COMPLETED":
            quantity = 100.0
            unit = "%"

    return {
        "location": location,
        "activity": activity,
        "status": status,
        "time": time_val or "16:00",
        "hindrance": hindrance,
        "next_activity": next_activity,
        "quantity": quantity,
        "unit": unit
    }

def rank_wbs_candidates(extracted: Dict[str, Any], project_activities: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Ranks candidate schedule activities based on extracted entities:
    - Exact location match (Pier 14 against spatial_tag 'Pier 14')
    - Activity type match ('Shuttering' in activity title/code)
    - Returns candidates sorted by confidence score (0.0 to 1.0)
    """
    target_loc = (extracted.get("location") or "").lower().replace(" ", "").replace("-", "")
    target_act = (extracted.get("activity") or "").lower()

    candidates = []

    for act in project_activities:
        score = 0.0
        reasons = []

        act_title = act.get("title", "").lower()
        act_code = act.get("code", "").lower()
        spatial_tag = (act.get("spatial_tag") or "").lower().replace(" ", "").replace("-", "")
        wbs_title = (act.get("wbs_title") or "").lower()

        # 1. Spatial Match (High weight: up to 0.45)
        if target_loc and (target_loc in spatial_tag or target_loc in act_title or target_loc in act_code):
            score += 0.45
            reasons.append(f"Spatial match on '{act.get('spatial_tag') or act_title}'")
        elif target_loc and (re.search(r'\d+', target_loc) and re.search(r'\d+', target_loc).group(0) in (spatial_tag + act_title)):
            score += 0.30
            reasons.append(f"Partial pier number match")

        # 2. Activity keyword match (High weight: up to 0.45)
        if target_act:
            if target_act in act_title or target_act in act_code:
                score += 0.45
                reasons.append(f"Direct activity keyword match on '{target_act}'")
            else:
                # Check synonyms
                synonyms = ACTIVITY_KEYWORDS.get(target_act.lower(), [])
                for s in synonyms:
                    if s in act_title or s in act_code:
                        score += 0.35
                        reasons.append(f"Synonym match '{s}' for '{target_act}'")
                        break

        # 3. Status synergy bonus (0.05)
        if act.get("status") == "IN_PROGRESS" and extracted.get("status") in ("COMPLETED", "IN_PROGRESS"):
            score += 0.05
            reasons.append("Activity is currently IN_PROGRESS")

        # Confidence bounds
        final_confidence = min(round(score, 2), 0.98)

        if final_confidence >= 0.20:
            candidates.append({
                "activity_id": act["activity_id"],
                "code": act["code"],
                "title": act["title"],
                "spatial_tag": act.get("spatial_tag"),
                "wbs_title": act.get("wbs_title"),
                "planned_start": act["planned_start"],
                "planned_finish": act["planned_finish"],
                "measurement_method": act["measurement_method"],
                "planned_quantity": act.get("planned_quantity", 100.0),
                "quantity_unit": act.get("quantity_unit", "%"),
                "current_progress": act.get("actual_progress_percentage", 0.0),
                "confidence_score": final_confidence,
                "matching_reasons": reasons
            })

    # Sort descending by confidence
    candidates.sort(key=lambda x: x["confidence_score"], reverse=True)
    return candidates
