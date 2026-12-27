"""Closed vocabulary router. No model, network, tools or account state."""

from typing import TypedDict
from langgraph.graph import StateGraph, START, END


class State(TypedDict, total=False):
    question: str
    page: str
    age_only: bool


def plan(state):
    words = state["question"].strip().casefold()
    for page, allowed in {
        "share": ("share", "age", "share age", "பகிர்", "வயது"),
        "history": ("revoke", "history", "ரத்து", "வரலாறு"),
        "security": ("alerts", "guardian", "எச்சரிக்கை", "உதவியாளர்"),
    }.items():
        if words in allowed:
            return {"page": page}
    return {"page": ""}


def minimize(state):
    return {"age_only": state["page"] == "share" and
            state["question"].strip().casefold() in ("age", "share age", "வயது")}


graph = StateGraph(State)
graph.add_node("plan", plan)
graph.add_node("minimize", minimize)
graph.add_edge(START, "plan")
graph.add_edge("plan", "minimize")
graph.add_edge("minimize", END)
guide = graph.compile()
