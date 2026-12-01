"""Engine 3: Autonomous Multi-Agent Negotiation & Game-Theoretic Pareto-Optimal Council.

Resolves the structural conflict between:
  - Agronomist Agent (maximizes yield t/ha)
  - Financier 1C Agent (maximizes Net Profit USD)
  - Water/Geo Agent (maximizes water savings % & salinity reduction)
  - Export/Eco Agent (maximizes EU MRL compliance score)

Identifies the mathematically non-dominated Pareto Frontier and selects the
Nash Bargaining equilibrium strategy.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any

from engines.causal_digital_twin import CausalSimulationResult


@dataclass
class AgentBid:
    scenario_id: str
    label: str
    u_agronomist: float
    u_financier: float
    u_water: float
    u_export: float
    is_pareto_optimal: bool
    nash_product: float
    weighted_score: float

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def _normalize(values: list[float]) -> list[float]:
    lo, hi = min(values), max(values)
    if hi - lo < 1e-9:
        return [1.0 for _ in values]
    return [round((v - lo) / (hi - lo), 4) for v in values]


def _dominates(a: tuple[float, ...], b: tuple[float, ...]) -> bool:
    """Return True if utility vector a Pareto-dominates vector b."""
    return all(x >= y for x, y in zip(a, b)) and any(x > y for x, y in zip(a, b))


def run_pareto_multi_agent_council(
    simulations: list[CausalSimulationResult],
    *,
    mode: str = "farmer",
) -> dict[str, Any]:
    """Run 4-agent Game-Theoretic negotiation over What-If simulation scenarios."""
    if not simulations:
        raise ValueError("No causal simulation scenarios provided to Pareto council")

    u_agro = _normalize([s.projected_yield_t_ha for s in simulations])
    u_fin = _normalize([s.net_profit_usd for s in simulations])
    u_water = _normalize([s.water_saved_pct for s in simulations])
    u_export = _normalize([s.eu_mrl_compliance_score for s in simulations])

    # Mode-specific council weights (sum = 1.0)
    weights = {
        "farmer": (0.25, 0.35, 0.20, 0.20),
        "ministry": (0.25, 0.20, 0.35, 0.20),
        "bank": (0.20, 0.45, 0.15, 0.20),
    }.get(mode, (0.25, 0.35, 0.20, 0.20))

    vectors = list(zip(u_agro, u_fin, u_water, u_export))
    bids: list[AgentBid] = []

    for idx, sim in enumerate(simulations):
        vec = vectors[idx]
        dominated = any(
            _dominates(other, vec) for j, other in enumerate(vectors) if j != idx
        )
        # Nash Bargaining Product with 0.05 floor to avoid zero-collapse
        nash = round(
            (vec[0] + 0.05) * (vec[1] + 0.05) * (vec[2] + 0.05) * (vec[3] + 0.05), 5
        )
        weighted = round(
            sum(w * u for w, u in zip(weights, vec)), 4
        )
        bids.append(
            AgentBid(
                scenario_id=sim.scenario_id,
                label=sim.label,
                u_agronomist=vec[0],
                u_financier=vec[1],
                u_water=vec[2],
                u_export=vec[3],
                is_pareto_optimal=not dominated,
                nash_product=nash,
                weighted_score=weighted,
            )
        )

    pareto_set = [b for b in bids if b.is_pareto_optimal]
    winner_bid = max(pareto_set, key=lambda b: (b.nash_product * 0.5 + b.weighted_score * 0.5))
    winner_sim = next(s for s in simulations if s.scenario_id == winner_bid.scenario_id)

    debate_log = [
        f"Agronomist Agent favors highest yield: {max(simulations, key=lambda s: s.projected_yield_t_ha).scenario_id} ({max(s.projected_yield_t_ha for s in simulations)} t/ha).",
        f"Financier 1C Agent favors highest Net Profit: {max(simulations, key=lambda s: s.net_profit_usd).scenario_id} (${max(s.net_profit_usd for s in simulations):,.2f}).",
        f"Water/Geo Agent favors max water conservation: {max(simulations, key=lambda s: s.water_saved_pct).scenario_id} ({max(s.water_saved_pct for s in simulations)}% saved).",
        f"Export/Eco Agent favors cleanest EU MRL compliance: {max(simulations, key=lambda s: s.eu_mrl_compliance_score).scenario_id} (score={max(s.eu_mrl_compliance_score for s in simulations)}).",
        f"PARETO EQUILIBRIUM SELECTED ({mode} mode): '{winner_bid.scenario_id}' (Nash={winner_bid.nash_product}, Net Profit=${winner_sim.net_profit_usd:,.2f}, Water Saved={winner_sim.water_saved_pct}%, EU MRL={winner_sim.eu_mrl_compliance_score}).",
    ]

    return {
        "mode": mode,
        "pareto_frontier_ids": [b.scenario_id for b in pareto_set],
        "selected_scenario_id": winner_bid.scenario_id,
        "selected_scenario": winner_sim.to_dict(),
        "selected_utilities": winner_bid.to_dict(),
        "all_bids": [b.to_dict() for b in bids],
        "debate_log": debate_log,
    }
