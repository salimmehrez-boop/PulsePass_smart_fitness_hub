"""Create the v1.1 corporate-pilot baseline from the visually approved v1.0 DOCX.

This updater makes local paragraph-level substitutions while preserving the
existing document structure and formatting. It intentionally uses only the
Python standard library so the update remains reproducible in the workspace.
"""

from __future__ import annotations

import shutil
import tempfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
from xml.etree import ElementTree as ET


REPO_ROOT = Path(__file__).resolve().parents[1]
WORKSPACE_ROOT = REPO_ROOT.parent
SOURCE = REPO_ROOT / "docs/PulsePass Product Requirements Baseline - Corporate Pilot v1.0.docx"
OUTPUT_NAME = "PulsePass Product Requirements Baseline - Corporate Pilot v1.1.docx"
REPO_OUTPUT = REPO_ROOT / "docs" / OUTPUT_NAME
WORKSPACE_OUTPUT = WORKSPACE_ROOT / OUTPUT_NAME

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
NS = {"w": W_NS}


REPLACEMENTS = {
    "v1.0 — Release candidate": "v1.1 — Excel-backed pilot baseline",
    "19 July 2026": "25 July 2026",
    "Validated functional test — pre-commit": "Validated portals + source-backed gym catalog — pre-commit",
    (
        "Purpose  Freeze the business and product requirements represented by the "
        "successfully tested application before the final code commit. This document "
        "is the decision reference when older specifications conflict with the "
        "corporate-only model."
    ): (
        "Purpose  Freeze the corporate-pilot requirements represented by the tested "
        "application and the Excel-backed gym catalog before the final code commit. "
        "This document is the decision reference when older specifications conflict "
        "with the corporate-only model."
    ),
    (
        "Cancellation/refund rules, QR pass, wallet ledger, CMI flow, settlement states."
    ): (
        "Cancellation/refund rules, QR pass, wallet ledger, CMI flow, settlement "
        "states, and a traceable catalog sourced from the verified gym-market database."
    ),
    (
        "Règles métier : Only open, future, bookable inventory should be offered."
    ): (
        "Règles métier : Only open, future, bookable inventory should be offered. "
        "The pilot catalog is sourced from 54 Google Maps-verified market records; "
        "visibility in the demo does not represent a signed PulsePass partnership."
    ),
    "Facility information and location are visible.": (
        "Facility information and location are visible, with source-backed names, "
        "addresses and coordinates."
    ),
    "The validated demo gym owns only Iron Pulse Casablanca.": (
        "The validated demo gym owns only PLAY FITNESS (PP-GYM-0005), sourced from "
        "the Case Study V2 gym-market database."
    ),
    (
        "Règles métier : Seed assigns one corporate employee, one company administrator "
        "and one gym owner with isolated data."
    ): (
        "Règles métier : Seed assigns one corporate employee, one company administrator "
        "and one gym owner with isolated data. It loads 54 traceable, Maps-verified "
        "market leads from the committed Excel-derived snapshot; demo slots and "
        "ownership do not claim live partnerships."
    ),
    "The gym account owns exactly one demo facility.": (
        "The gym account owns exactly one demo facility: PLAY FITNESS (PP-GYM-0005)."
    ),
    "Current targeted result is 16/16 tests passed.": (
        "Current targeted result is 18/18 tests passed, including 2 gym-data "
        "traceability checks."
    ),
    (
        "Demo gym sees 1 owned facility, 2 own visits, MAD 30 received and MAD 30 forecast."
    ): (
        "Demo gym sees PLAY FITNESS as its single owned facility, 2 own visits, "
        "MAD 50 received and MAD 50 forecast."
    ),
    "Targeted API, Flutter and build verification results from 19 July 2026.": (
        "Targeted API, Flutter, gym-data and build verification results through "
        "25 July 2026."
    ),
    "PulsePass Corporate Business Plan in the workspace.": (
        "PulsePass Corporate Business Plan and Case Study V2 - Gym Market Database "
        "Updated.xlsx in the workspace; the committed snapshot selects 54 of 297 "
        "records using stable ID, name, city, address, coordinates and Google Maps "
        "verification."
    ),
    (
        "Where this document conflicts with older PRDs or specifications, this baseline "
        "governs the corporate pilot: corporate-only eligibility, invitation-based "
        "registration, simple combined employee balance, discretionary company "
        "co-financing with a monthly control threshold, and own-facility gym isolation. "
        "Older consumer, social or “super-app” descriptions are not launch requirements."
    ): (
        "Where this document conflicts with older PRDs or specifications, this baseline "
        "governs the corporate pilot: corporate-only eligibility, invitation-based "
        "registration, simple combined employee balance, discretionary company "
        "co-financing with a monthly control threshold, and own-facility gym isolation. "
        "The Excel-derived catalog is a market-prospect source, not proof of partnership; "
        "production activation requires commercial agreement, price, availability, "
        "contact and publication consent. Older consumer, social or “super-app” "
        "descriptions are not launch requirements."
    ),
    "Iron Pulse Casablanca: activity, slots, visits and payments.": (
        "PLAY FITNESS (PP-GYM-0005): activity, slots, visits and payments."
    ),
}


def paragraph_text(paragraph: ET.Element) -> str:
    return "".join(node.text or "" for node in paragraph.findall(".//w:t", NS))


def replace_paragraph_text(paragraph: ET.Element, new_text: str) -> None:
    text_nodes = paragraph.findall(".//w:t", NS)
    if not text_nodes:
        raise ValueError("Target paragraph has no text nodes")
    text_nodes[0].text = new_text
    text_nodes[0].set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
    for node in text_nodes[1:]:
        node.text = ""


def update_document_xml(xml_bytes: bytes) -> bytes:
    ET.register_namespace("w", W_NS)
    root = ET.fromstring(xml_bytes)
    remaining = dict(REPLACEMENTS)
    for paragraph in root.findall(".//w:p", NS):
        current = paragraph_text(paragraph)
        if current in remaining:
            replace_paragraph_text(paragraph, remaining.pop(current))
    if remaining:
        missing = "\n".join(f"- {text}" for text in remaining)
        raise ValueError(f"Could not find expected baseline paragraphs:\n{missing}")
    return ET.tostring(root, encoding="utf-8", xml_declaration=True)


def build_output(target: Path) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as temp_dir:
        temp_output = Path(temp_dir) / OUTPUT_NAME
        with ZipFile(SOURCE, "r") as source_zip, ZipFile(
            temp_output, "w", compression=ZIP_DEFLATED
        ) as output_zip:
            for item in source_zip.infolist():
                data = source_zip.read(item.filename)
                if item.filename == "word/document.xml":
                    data = update_document_xml(data)
                output_zip.writestr(item, data)
        shutil.copy2(temp_output, target)


def main() -> None:
    build_output(REPO_OUTPUT)
    shutil.copy2(REPO_OUTPUT, WORKSPACE_OUTPUT)
    print(REPO_OUTPUT)
    print(WORKSPACE_OUTPUT)


if __name__ == "__main__":
    main()
