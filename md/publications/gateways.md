# Gateways Are a Set, Not a Vector: Permutation-Equivariant Reinforcement Learning for SLA-Differentiated Overlay Traffic Engineering

Authors: Mohammadreza Sharifi, Koroush Norouzi, Hossein Nikdel
Venue: International Conference on Computer and Knowledge Engineering (IEEE ICCKE 2026)
Date: 2026-10
Status: Presented — IEEE ICCKE 2026; DOI pending
Topics: deep-rl, networking, equivariance
DOI: pending

Canonical HTML: https://mrsharifi.me/publications/gateways.html

A permutation-equivariant RL policy for SLA-aware gateway selection cut VIP SLA violations from 7.75% to 0.0069% across 16 gateways.

Abstract: Multi-tenant overlay networks carry latency-critical VIP requests and latency-tolerant bulk transfers over one pool of ingress gateways. Production schedulers such as WCMP split traffic by capacity alone and cannot see per-class latency budgets, heterogeneous gateway delay, or gateway failure. We formulate SLA-differentiated gateway traffic engineering as a permutation-invariant Markov decision process and solve it with PPO using a DeepSets encoder (PPO-Invariant). Across 16 gateways under non-preemptive priority queuing, PPO-Invariant drops VIP SLA violations from 7.75% (WCMP) to 0.0069%, while an equivalent non-invariant baseline shows no significant gain.

```bibtex
@inproceedings{sharifi2026gateways,
  author    = {Sharifi, Mohammadreza and Norouzi, Koroush and Nikdel, Hossein},
  title     = {Gateways Are a Set, Not a Vector: Permutation-Equivariant Reinforcement Learning for SLA-Differentiated Overlay Traffic Engineering},
  booktitle = {International Conference on Computer and Knowledge Engineering (IEEE ICCKE)},
  year      = {2026},
  month     = {oct}
}
```
