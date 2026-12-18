---
layout: page
permalink: /projects/kansteer/
title: KANSteer
description: Non-linear activation steering in text-to-image models. Follow the curve of a concept, not a straight line.
img: assets/img/publication_preview/kansteer.jpg
importance: 0
palette_color: "#1f9e89"
venue: ICLR 2027
authors: <strong>Muhammad Atif Butt</strong>, Paweł Skierś, Joost van de Weijer, Kamil Deja
links:
  - { name: Paper, url: "https://arxiv.org/abs/2610.06945", icon: "fa-solid fa-file-lines" }
  - { name: Code, url: "https://github.com/moatifbutt/kansteer", icon: "fa-brands fa-github" }
  - { name: BibTeX, url: "/publications/#butt2026kansteer", icon: "fa-solid fa-quote-right" }
---

{% include project_header.liquid %}

<p class="ks__title">Beyond the Linear Representation Hypothesis: Non-Linear Activation Steering in Text-to-Image Models</p>

Activation steering usually adds one fixed direction to the activations of a model. Many visual concepts do not follow a straight line. Between a child and an elderly person there is an adult, and a fixed direction tends to skip it. It holds the source for most of the range and then jumps to the target. **KANSteer** learns a curve through the intermediate states of a concept and steers along it with a single scalar strength.

<div class="demo__title">Try it</div>
<div class="demo__hint">Drag the slider or press play to increase the steering strength. Both methods start from the same seed. All images are results from the paper (FLUX.1-schnell).</div>

{% include demo.liquid name="kansteer" data=site.data.demos.kansteer script="kansteer-demo.js" %}

<hr class="site-rule">

### Concepts bend in activation space

We prompt the model for five ordered attributes of a concept and look at the activations they produce. If the concept were a direction, the five clusters would line up between the two endpoints (dotted line). The intermediate attributes fall away from it instead.

<figure class="ks__figure">
  <img src="{{ '/assets/demos/kansteer/fig_pca.jpg' | relative_url }}" alt="PCA of activations for hair curliness and aging. The clusters of the intermediate attributes lie off the line between the endpoints." loading="lazy" data-zoomable>
  <figcaption>PCA of block-18 activations in FLUX.1. Each dot is one seed and each color is one attribute.</figcaption>
</figure>

### How it works

KANSteer fits two small Kolmogorov-Arnold Networks per concept. The **encoder** gives every activation a scalar coordinate <em>z</em>, its position along the concept. The **trajectory** maps <em>z</em> back to activation space, with one learned curve per channel. To steer, we shift the coordinate by a strength <em>α</em> and add the displacement along the curve.

<p class="ks__equation"><em>ν<sub>α</sub></em>(<em>x</em>) = <em>γ</em>(<em>z</em> + <em>α</em>) − <em>γ</em>(<em>z</em>), &nbsp; <em>z</em> = <em>e</em>(<em>x</em>)</p>

The steering vector therefore depends on where the activation currently is. When the trajectory is a straight line, this reduces to standard linear steering.

<figure class="ks__figure">
  <img src="{{ '/assets/demos/kansteer/fig_method.jpg' | relative_url }}" alt="Overview of KANSteer: generating ordered attributes, fitting the concept trajectory, and steering at inference." loading="lazy" data-zoomable>
</figure>

### One method, many concepts

We evaluate on 52 ordered concepts covering people, animals and plants, food, materials, environments, scenes and photography. Each clip sweeps the steering strength of KANSteer up and back on FLUX.1-schnell.

<div class="ks__motion">
{% assign clips = "dog|Dog aging,leaf|Leaf senescence,banana|Banana ripeness,pasta|Pasta portion,padlock|Iron corrosion,house|Building decay,dinosaur|Dinosaur to bird,climate|Tropical to polar,flood|Flood level,fog|Fog density,altitude|Altitude,motion_blur|Motion blur" | split: "," %}
{% for clip in clips %}{% assign c = clip | split: "|" %}
  <figure>
    <video src="{{ '/assets/demos/kansteer/motion/' | append: c[0] | append: '.mp4' | relative_url }}" poster="{{ '/assets/demos/kansteer/motion/' | append: c[0] | append: '.jpg' | relative_url }}" aria-label="{{ c[1] }}" autoplay muted loop playsinline preload="metadata"></video>
    <figcaption>{{ c[1] }}</figcaption>
  </figure>
{% endfor %}
</div>

### Results

KANSteer moves images further toward the target attribute (directional CLIP) while staying closest to the images the model generates when prompted directly (FID). CAA and Concept Sliders change the image least (LPIPS) because they hold the source over most of the range.

<div class="ks__table-wrap">
<table class="ks__table">
  <thead>
    <tr><th>Model</th><th>Method</th><th>dir-CLIP ↑</th><th>CLIP-I ↑</th><th>CLIP-T2I ↑</th><th>LPIPS ↓</th><th>FID ↓</th><th>FVU ↓</th></tr>
  </thead>
  <tbody>
    <tr><td>FLUX.1</td><td>CAA</td><td>0.036</td><td>0.824</td><td>0.532</td><td>0.172</td><td>39.78</td><td>0.781</td></tr>
    <tr><td></td><td>Concept Sliders</td><td>0.054</td><td>0.833</td><td>0.519</td><td><b>0.169</b></td><td>56.34</td><td>0.730</td></tr>
    <tr><td></td><td>LinEAS</td><td>0.088</td><td>0.829</td><td>0.527</td><td>0.320</td><td>28.66</td><td>0.694</td></tr>
    <tr><td></td><td>Linear</td><td>0.102</td><td>0.833</td><td>0.524</td><td>0.457</td><td>51.86</td><td>0.647</td></tr>
    <tr><td></td><td>Centroid spline</td><td>0.107</td><td>0.849</td><td>0.539</td><td>0.389</td><td>44.83</td><td>0.841</td></tr>
    <tr><td></td><td>MLP</td><td>0.109</td><td>0.837</td><td>0.545</td><td>0.413</td><td>39.51</td><td>0.583</td></tr>
    <tr><td></td><td>Polynomial curve</td><td>0.123</td><td>0.852</td><td>0.546</td><td>0.392</td><td>34.14</td><td>0.572</td></tr>
    <tr class="ks__ours"><td></td><td>KANSteer</td><td><b>0.137</b></td><td><b>0.853</b></td><td><b>0.561</b></td><td>0.397</td><td><b>27.15</b></td><td><b>0.491</b></td></tr>
    <tr class="ks__split"><td>SANA</td><td>CASteer</td><td>0.100</td><td>0.817</td><td>0.516</td><td>0.368</td><td>31.24</td><td>0.751</td></tr>
    <tr><td></td><td>Linear</td><td>0.091</td><td>0.849</td><td>0.539</td><td><b>0.313</b></td><td>32.82</td><td>0.745</td></tr>
    <tr><td></td><td>Centroid spline</td><td>0.099</td><td>0.876</td><td>0.560</td><td>0.366</td><td>35.38</td><td>0.859</td></tr>
    <tr><td></td><td>MLP</td><td>0.103</td><td>0.857</td><td>0.561</td><td>0.440</td><td>31.06</td><td>0.593</td></tr>
    <tr><td></td><td>Polynomial curve</td><td>0.114</td><td>0.890</td><td><b>0.577</b></td><td>0.355</td><td>32.13</td><td>0.536</td></tr>
    <tr class="ks__ours"><td></td><td>KANSteer</td><td><b>0.115</b></td><td><b>0.898</b></td><td>0.575</td><td>0.357</td><td><b>29.10</b></td><td><b>0.513</b></td></tr>
  </tbody>
</table>
</div>
<p class="ks__note">Averages over 52 concepts, 600 held-out seeds per attribute. Best in bold.</p>

**It extends beyond what it was fitted on.** Here both methods see only the first three attributes of each concept. At larger strengths, KANSteer continues to curly and coily hair, while linear steering drifts into artifacts.

<figure class="ks__figure">
  <img src="{{ '/assets/demos/kansteer/fig_extrapolation.jpg' | relative_url }}" alt="Extrapolation on hair curliness and cake decoration, linear steering compared with KANSteer." loading="lazy" data-zoomable>
</figure>

**It transfers without refitting.** A trajectory fitted on one-step FLUX.1-schnell works unchanged with four steps and on FLUX.1-dev, and improves over linear steering on every metric.
