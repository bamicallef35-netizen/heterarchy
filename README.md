# Heterarchy

**Three desert houses with nothing on top.** No main beam, no master battery, no controller in charge. Each part rests on the next, and the last rests on the first.

[![The court of the circle house at dusk](renders/houses/circle-house-court-at-dusk.jpg)](https://bamicallef35-netizen.github.io/heterarchy/)

**[Move the houses yourself](https://bamicallef35-netizen.github.io/heterarchy/)**: three levers, three control loops, three houses in 3D.

## The idea

In 1943 Warren McCulloch and Walter Pitts described a nerve cell as a small piece of logic. In 1945 McCulloch wired such cells into a net that chose A over B, B over C, and C over A. Every choice was definite, and together they had no highest value. He called it a heterarchy.

I use his circle as a building rule. Preference in his net becomes bearing in mine. Wherever three parts of these buildings meet, each one carries, feeds or overrides the next.

| The circle | A over B over C over A | What it does |
|---|---|---|
| **In the steel** | Three beams, each ending on the side of the next | No main beam. Any one unbolts and lifts out while props hold the other two |
| **In the power** | Three batteries on three 48 V buses, tied in a ring | Voltage is the only message. Cut one tie and all three are still joined |
| **In the control** | Three loops of relays and thermostats, each overriding one other | No computer, and no loop that always wins |

![Three beams, each ending on the side of the next](renders/joint/three-beam-joint.jpg)

## What the code found

The control rule reads simply: Ground overrides People, People overrides Climate, Climate overrides Ground. How it is wired decides whether it works.

- **Stop each loop with its neighbour's output**, and three requests at once make a ring of three inverters. No setting satisfies all of them. The relays chase each other round the circle and the house hunts for ever.
- **Stop each loop with its neighbour's request**, and nothing feeds back. One request gets its state. Of two, the overriding one wins. When all three ask, none gets out, and the house holds where it stands until a person decides.

[`web/loops.js`](web/loops.js) writes each loop as a McCulloch-Pitts unit, and [the tests](test/loops.test.js) check all eight cases from every starting position and in every order the relays can move. They also try all six ways of ranking the three loops. None reproduces the three choices, which is McCulloch's result.

This settles the relays alone. A room warms slowly and a thermostat answers late, so a house could still hunt through its own air. That proof is still missing.

[`web/joint.js`](web/joint.js) works out the price of having no main beam: every joint passes on 2.01 times the load on its beam. [`web/ring.js`](web/ring.js) shows the three batteries levelling with no master, and still levelling with any one tie cut.

```
npm test
```

## The houses

Every house has three states. **A** is closed against wind and cold, **B** opens to the breeze, **C** opens to the court for supper.

### Circle house

![The circle house in its three states](renders/houses/circle-house-states.webp)

Three round rooms, 120 m² inside. Each roof ring rests on an arm held out from the next drum. The outer walls turn: 14.8 tonnes, 22 newtons on the crank with the power off.

### Rectangle-triangle house

![The rectangle-triangle house in its three states](renders/houses/rectangle-triangle-house-states.webp)

Twelve rooms in three wings, 138 m² inside. Nine rooms roll on rails. One of 16 tonnes moves a bay in ten and a half minutes.

![The shared kitchen in the court of the rectangle-triangle house](renders/houses/rectangle-triangle-house-court-at-dusk.jpg)

### Tent house

![The tent house at dusk](renders/houses/tent-house-at-dusk-C-supper.jpg)

Three wings under canvas, 179 m² inside. Three leaning masts and nine ties, stiff only as a whole.

## The furniture

Five pieces, each with three uses and no first one.

| | A | B | C |
|---|---|---|---|
| **Chair** | ![](renders/furniture/chair-A-eating.jpg) eating | ![](renders/furniture/chair-B-working.jpg) working | ![](renders/furniture/chair-C-resting.jpg) resting |
| **Table** | ![](renders/furniture/table-A-eating.jpg) eating | ![](renders/furniture/table-B-drawing.jpg) drawing | ![](renders/furniture/table-C-showing.jpg) showing |
| **Cabinet** | ![](renders/furniture/cabinet-A-storing.jpg) storing | ![](renders/furniture/cabinet-B-showing.jpg) showing | ![](renders/furniture/cabinet-C-serving.jpg) serving |
| **Bed** | ![](renders/furniture/bed-A-sleeping.jpg) sleeping | ![](renders/furniture/bed-B-sitting.jpg) sitting | ![](renders/furniture/bed-C-storing.jpg) storing |
| **Bench** | ![](renders/furniture/workshop-A-designing.jpg) designing | ![](renders/furniture/workshop-B-making.jpg) making | ![](renders/furniture/workshop-C-testing.jpg) testing |

## Round the houses

| | | | |
|---|---|---|---|
| ![](renders/site/wind-tower-hero-B.jpg) Wind tower | ![](renders/site/shade-canopy-hero-A.jpg) Shade canopy | ![](renders/site/water-court-hero-A.jpg) Water court | ![](renders/site/bridge-hero-A.jpg) Bridge |
| ![](renders/site/sky-room-hero-A.jpg) Sky room | ![](renders/site/garden-hero-A.jpg) Garden | ![](renders/units/kitchen-unit-hero-A.jpg) Kitchen unit | ![](renders/units/bathroom-unit-hero-A.jpg) Bathroom unit |

## What is in here

| Folder | |
|---|---|
| [`models/`](models) | Fourteen Blender files, real size in metres, with parts lists. Open one in Blender 5.3 and press the space bar: it runs through A, B and C in 240 frames |
| [`drawings/`](drawings) | [Specification](drawings/specification.pdf) (105 pages), [the two main houses](drawings/houses-52-sheets.pdf) (52 sheets), [tent house and structures](drawings/tent-house-and-structures-66-sheets.pdf) (66), [furniture](drawings/furniture-2-sheets.pdf) (2), [joint and power ring](drawings/bolts-and-voltage-7-sheets.pdf) (7), [first sums](drawings/first-sums.txt) |
| [`renders/`](renders) | The pictures, 1920 by 1080 |
| [`film/`](film) | Two short films of earlier versions of the houses |
| [`web/`](web) | The page, its three models, and the code for the loops, the ring and the joint |
| [`tools/`](tools) | The script that turns a Blender model into a 3 MB web model |

The files call the rectangle-triangle house the "square house", its first name.

## Where it stands

Concept design. Nothing is built. **No engineer or architect has checked it, and it is not for permit or construction.** The site would be Wonder Valley, east of Twentynine Palms, California. No plot is chosen. Still open, among other things: a load test of the joint, the converters of the power ring running together, and the control loops with the slow building in the circuit.

I set the brief, the rule and the materials and made every choice. The models were built by script in Blender. The drawings, pictures and first sums were produced from the models with Claude, an AI model made by Anthropic, working to my direction.

## Sources

- W. S. McCulloch and W. Pitts, "A Logical Calculus of the Ideas Immanent in Nervous Activity", *Bulletin of Mathematical Biophysics* 5 (1943), 115-133.
- W. S. McCulloch, "A Heterarchy of Values Determined by the Topology of Nervous Nets", *Bulletin of Mathematical Biophysics* 7 (1945), 89-93.

Design, drawings, models and pictures copyright Ben Micallef, 2026, all rights reserved. Code under MIT. See [LICENSE](LICENSE).
