# Gateways Are a Set, Not a Vector — Paper & Slides Downloads

**Authors:** Mohammadreza Sharifi, Koroush Norouzi, Hossein Nikdel  
**Venue:** International Conference on Computer and Knowledge Engineering (IEEE ICCKE 2026) · October 2026  
**Award:** First Place Best Paper Award, ICCKE 2026  
**Canonical paper page:** https://mrsharifi.me/publications/gateways.html  
**Downloads page:** https://mrsharifi.me/papers/netbird-rl.html

## Downloads
- [Conference Paper PDF (1.4 MB)](https://mrsharifi.me/assets/papers/netbird-rl/short_conf_paper.pdf)
- [Presentation Slides PDF (3.8 MB)](https://mrsharifi.me/assets/papers/netbird-rl/presentation.pdf)
- [Blog companion](https://mrsharifi.me/blog/posts/2026-11-27-gateways-are-a-set.html)
- [Best Paper Award post](https://mrsharifi.me/blog/posts/2026-12-23-best-paper-award.html)

## Abstract
Multi-tenant overlay networks carry latency-critical requests bound by strict SLAs and latency-tolerant bulk transfers over one pool of ingress gateways. Production schedulers such as Weighted Cost Multipathing (WCMP) split traffic by capacity alone and are blind to per-class latency budgets, heterogeneous gateway delay, and gateway failure.

We formulate SLA-differentiated gateway traffic engineering as a permutation-invariant Markov decision process and solve it with PPO and a DeepSets encoder (`PPO-Invariant`). Across 16 gateways under non-preemptive priority queuing, it cuts VIP SLA violations from **7.75%** (WCMP) to **0.0069%**; an equivalent non-invariant baseline shows no significant gain.

## Core Contributions
- **Formalization:** SLA-differentiated overlay traffic engineering across heterogeneous WireGuard gateways as a permutation-invariant MDP, with a multi-objective reward balancing throughput against per-class SLA adherence.
- **Architecture:** A DeepSets-style encoder over unordered gateway feature sets so permuting gateway indices permutes action probabilities equivariantly.
- **Findings:** VIP SLA violations fall from 7.75% to 0.0069% across 16 gateways, routing around high-latency gateways without retraining under topology churn.

## BibTeX
```bibtex
@inproceedings{sharifi2026gateways,
  author    = {Sharifi, Mohammadreza and Norouzi, Koroush and Nikdel, Hossein},
  title     = {Gateways Are a Set, Not a Vector: Permutation-Equivariant Reinforcement Learning for SLA-Differentiated Overlay Traffic Engineering},
  booktitle = {International Conference on Computer and Knowledge Engineering (IEEE ICCKE)},
  year      = {2026},
  month     = {oct}
}
```
