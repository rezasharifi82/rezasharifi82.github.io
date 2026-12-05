# Publications — Mohammadreza Sharifi

Six papers — first author on five. Canonical HTML: https://mrsharifi.me/publications.html

## Efficient Training of Deep Networks using Guided Spectral Data Selection: A Step Toward Learning What You Need

Authors: Mohammadreza Sharifi, Ahad Harati
Venue: Data Mining and Knowledge Discovery
Date: 2026
Status: Published — Q1 journal, DMKD 40(4), 2026
Topics: data-selection, efficiency, spectral
DOI: https://doi.org/10.1007/s10618-026-01215-w
arXiv: https://arxiv.org/abs/2507.04269
HTML: https://mrsharifi.me/publications/gstds.html

Up to 4× less training compute with no accuracy loss, by scoring each batch with a Fiedler-vector spectral criterion.

Abstract: GSTDS uses an off-the-shelf pre-trained reference model to score every training batch with a Fiedler-vector-based spectral criterion, then drops the filtered portion of each batch under a preset ratio. Across CIFAR-10, Oxford-IIIT Pet and Oxford-Flowers it cuts training compute by up to 4× without accuracy loss, and outperforms standard training and JEST when compute is limited.

## COC-IA: Governing LLM Agents Through Context Operational Control

Authors: Mohammadreza Sharifi
Venue: First National Conference of the Iranian Artificial Intelligence Association
Date: 2026-10
Status: Presented — Iranian AI Association, Oct 2026; DOI pending
Topics: llm-agents, governance, mcp
DOI: pending

HTML: https://mrsharifi.me/publications/coc-ia.html

Bounds what context an LLM agent may touch per action, pairing a protocol with a risk-aware RL policy; reduced technicians' debugging time in production.

Abstract: COC-IA defines a context operational control protocol for MCP-connected LLM agents, paired with a reinforcement-learned, risk-aware action policy. Built for agents that diagnose customers on shared-hosting servers, it bounds what context an agent may touch per action and reduced technicians' debugging time in production.

## Gateways Are a Set, Not a Vector: Permutation-Equivariant Reinforcement Learning for SLA-Differentiated Overlay Traffic Engineering

Authors: Mohammadreza Sharifi, Koroush Norouzi, Hossein Nikdel
Venue: International Conference on Computer and Knowledge Engineering (IEEE ICCKE 2026)
Date: 2026-10
Status: Presented — IEEE ICCKE 2026; DOI pending
Topics: deep-rl, networking, equivariance
DOI: pending

HTML: https://mrsharifi.me/publications/gateways.html

A permutation-equivariant RL policy for SLA-aware gateway selection cut VIP SLA violations from 7.75% to 0.0069% across 16 gateways.

Abstract: Multi-tenant overlay networks carry latency-critical VIP requests and latency-tolerant bulk transfers over one pool of ingress gateways. Production schedulers such as WCMP split traffic by capacity alone and cannot see per-class latency budgets, heterogeneous gateway delay, or gateway failure. We formulate SLA-differentiated gateway traffic engineering as a permutation-invariant Markov decision process and solve it with PPO using a DeepSets encoder (PPO-Invariant). Across 16 gateways under non-preemptive priority queuing, PPO-Invariant drops VIP SLA violations from 7.75% (WCMP) to 0.0069%, while an equivalent non-invariant baseline shows no significant gain.

## Transformer-Gather, Fuzzy-Reconsider: A Scalable Hybrid Framework for Entity Resolution

Authors: Mohammadreza Sharifi, Danial Ahmadzadeh
Venue: 2025 15th International Conference on Computer and Knowledge Engineering (IEEE ICCKE)
Date: 2025-10
Status: Published — IEEE ICCKE 2025
Topics: entity-resolution, production, hybrid-nlp
DOI: https://doi.org/10.1109/ICCKE68588.2025.11273830
arXiv: https://arxiv.org/abs/2509.17470
HTML: https://mrsharifi.me/publications/entity-resolution.html

A transformer gathers semantic candidates, fuzzy matching reconsiders them; deployed to reconcile a CRM and a live Kubernetes cluster at ≈0.97 recall on CPUs.

Abstract: A hybrid entity-resolution framework: a pre-trained language model encodes records into semantic embeddings and gathers candidates, then a fuzzy string-matching stage reconsiders the classification syntactically. Applied to linking a real user-management database with shared-hosting server records, it kept ~0.97 retrieval recall on standard CPUs.

## Optimizing Data Curation through Spectral Analysis and Joint Batch Selection (SALN)

Authors: Mohammadreza Sharifi
Venue: International Conference on Machine Learning and Knowledge Discovery (MLKD 2024)
Date: 2024-12
Status: Presented — MLKD 2024
Topics: data-selection, efficiency, spectral
DOI: https://doi.org/10.48550/ARXIV.2412.17069
arXiv: https://arxiv.org/abs/2412.17069
HTML: https://mrsharifi.me/publications/saln.html

Selects informative samples within each batch and batches jointly: up to 8× shorter training and up to 5% higher accuracy than standard training.

Abstract: SALN selects informative samples within each batch — rather than across the whole dataset — and selects batches jointly so their spectral signatures complement each other. Compared with standard training: up to 8× shorter training time and up to 5% higher accuracy; also faster than JEST.

## An Integrated Machine Learning and Reinforcement Learning Framework for Predictive and Prescriptive Energy Management in IoT-Enabled Smart Homes

Authors: Anita Ganji Moghadam, Mohammadreza Sharifi
Venue: 3rd International Conference on Management, Computer Science, and Artificial Intelligence (Civilica)
Date: 2026-10
Status: Published — Civilica, Oct 2026; co-author
Topics: energy, smart-home, rl
DOI: pending

HTML: https://mrsharifi.me/publications/energy.html

Co-authored: an ML + RL framework for predictive and prescriptive energy management in IoT-enabled smart homes.

Abstract: An integrated machine-learning and reinforcement-learning framework for predictive and prescriptive energy management in IoT-enabled smart homes. Second author.

## BibTeX

```bibtex
@article{sharifi2026gstds,
  author  = {Sharifi, Mohammadreza and Harati, Ahad},
  title   = {Efficient Training of Deep Networks using Guided Spectral Data Selection: A Step Toward Learning What You Need},
  journal = {Data Mining and Knowledge Discovery},
  volume  = {40},
  number  = {4},
  year    = {2026},
  doi     = {10.1007/s10618-026-01215-w}
}
@inproceedings{sharifi2026cocia,
  author    = {Sharifi, Mohammadreza and others},
  title     = {COC-IA: Governing LLM Agents Through Context Operational Control},
  booktitle = {First National Conference of the Iranian Artificial Intelligence Association},
  year      = {2026},
  month     = {oct}
}
@inproceedings{sharifi2026gateways,
  author    = {Sharifi, Mohammadreza and Norouzi, Koroush and Nikdel, Hossein},
  title     = {Gateways Are a Set, Not a Vector: Permutation-Equivariant Reinforcement Learning for SLA-Differentiated Overlay Traffic Engineering},
  booktitle = {International Conference on Computer and Knowledge Engineering (IEEE ICCKE)},
  year      = {2026},
  month     = {oct}
}
@inproceedings{sharifi2025entity,
  author    = {Sharifi, Mohammadreza and Ahmadzadeh, Danial},
  title     = {Transformer-Gather, Fuzzy-Reconsider: A Scalable Hybrid Framework for Entity Resolution},
  booktitle = {2025 15th International Conference on Computer and Knowledge Engineering (IEEE ICCKE)},
  year      = {2025},
  month     = {oct},
  doi       = {10.1109/ICCKE68588.2025.11273830}
}
@inproceedings{sharifi2024saln,
  author    = {Sharifi, Mohammadreza},
  title     = {Optimizing Data Curation through Spectral Analysis and Joint Batch Selection (SALN)},
  booktitle = {International Conference on Machine Learning and Knowledge Discovery (MLKD)},
  year      = {2024},
  month     = {dec},
  doi       = {10.48550/ARXIV.2412.17069}
}
@inproceedings{icmcai2026energy,
  author    = {Ganji Moghadam, Anita and Sharifi, Mohammadreza},
  title     = {An Integrated Machine Learning and Reinforcement Learning Framework for Predictive and Prescriptive Energy Management in IoT-Enabled Smart Homes},
  booktitle = {3rd International Conference on Management, Computer Science, and Artificial Intelligence},
  year      = {2026},
  url       = {https://civilica.com/doc/2769931}
}
```
