# Learning What You Need: SALN to GSTDS

4 December 2026 · 8 min · #data-selection, #efficiency, #spectral

Canonical HTML: https://mrsharifi.me/blog/posts/2026-12-04-learning-what-you-need.html

The DMKD paper that just came out — GSTDS, with my advisor Ahad Harati — did not start as a journal project. It started as a complaint about my own GPU bill in 2023, became a conference paper called SALN in 2024, and only then grew into the general algorithm the journal version describes. This post is the map between the two.

The question both papers ask is the same: when you train a deep network on a batch of data, most of the gradient is redundant. Some points teach the model something; most repeat what it already knows; a few actively hurt. If you could tell the three apart — cheaply, per batch — you could train on a fraction of the data and lose nothing. The catch is that “tell the three apart” is itself a hard problem, and any selection machinery you add has to cost less than the compute it saves.

## SALN (MLKD 2024): select within the batch, select batches jointly

SALN made two bets. First, selection should happen *within* each batch rather than across the whole dataset — scoring a global pool of millions of points is expensive and stale by the time training has moved on. Second, batches should be selected *jointly*: if two batches carry the same spectral signature, training on both buys almost nothing. A spectral-analysis heuristic scores the informative points, and the reported results were up to 8× shorter training time and up to 5% higher accuracy against standard training — and faster than DeepMind's JEST on the same footing.

![Illustrative scatter of training points where a spectral score selects an informative subset.](/assets/blog/learning-what-you-need/fig-1.png)

*Figure 1 — an illustration, not a result: a spectral score keeps the points whose structure carries signal and drops the redundant mass. The paper's real curves are on CIFAR-10, Oxford-IIIT Pet and Oxford-Flowers.*

## GSTDS (DMKD 2026): a reference model does the scoring

The journal version's step forward is a cleaner answer to “who scores the points?” SALN's heuristic was self-contained; GSTDS outsources the judgment to an off-the-shelf pre-trained reference model, which scores every incoming batch through a Fiedler-vector-based spectral criterion. Under a preset filtering ratio, the dropped portion of each batch never reaches the gradient. Because the reference model is trained once and reused, the per-batch cost is small — and unlike a self-scored criterion, it doesn't drift as the training model changes underneath it.

The headline numbers from the paper: up to 4× compute reduction without performance loss, stronger accuracy than alternatives when compute is genuinely limited, and consistent wins over both standard training and JEST across three benchmark families. The full evaluation — CIFAR-10, Oxford-IIIT Pet, Oxford-Flowers — is in [the journal paper](https://doi.org/10.1007/s10618-026-01215-w), and the code is public at [github.com/rezasharifi82/GSTDS](https://github.com/rezasharifi82/GSTDS).

## What changed in my thinking between the two

**An imperfect judge you can afford beats a perfect one you can't.** My first instinct was to make the scorer ever more accurate. The experiments kept saying the scorer only needs to be good enough and *cheap* — selection runs every batch, so its cost multiplies by the whole run.

**Ratios are a feature, not a compromise.** A preset filtering ratio sounds like a hyperparameter someone will tune forever. In practice it became the control knob that made runs comparable: fix the ratio, sweep everything else, and the compute savings are interpretable.

**Spectral structure was the durable idea.** Architectures and scorers came and went between SALN and GSTDS; the eigenstructure of the batch stayed informative throughout. Both papers are really the same observation at two price points.

## Where this line goes next

The obvious extension is reference models that are themselves trained on-shift — scoring data for a domain the reference never saw. The humbler one is calibration: knowing when the Fiedler criterion is *uncertain*, and falling back to full batches on those steps. I'm interested in both; if you're working on either, that's a conversation I'd like to have.

---

SALN: “Optimizing Data Curation through Spectral Analysis and Joint Batch Selection,” MLKD 2024, Amirkabir University of Technology ([arXiv:2412.17069](https://arxiv.org/abs/2412.17069)). GSTDS: “Efficient Training of Deep Networks using Guided Spectral Data Selection,” [Data Mining and Knowledge Discovery 40(4), 2026](https://doi.org/10.1007/s10618-026-01215-w), with Ahad Harati.
