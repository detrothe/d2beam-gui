---
title: "First steps with d2beam"
lang: en
---

# What is this about?

You enter your first beam in d2beam, calculate it and compare the result with your hand calculation. You do not need to know d2beam.
From structural analysis, you should know the support reactions and internal forces of a simply supported beam.

**The task:** A simply supported beam with the length $L = 6$ m carries a uniform load $q = 10$ kN/m. It rests on a pinned support on
the left and on a roller support on the right. Find the support reactions, the shear force, the bending moment and the deflection.

This is what the finished beam looks like in d2beam:

![The simply supported beam you are about to enter](bilder/app_en/system.png){width=100%}

## The buttons you need

| Button | Name | What for? |
|:------:|:----------------|:----------------------------------------------|
| ![](bilder/knoepfe/stab.png){height=0.7cm} | Member | draw a member |
| ![](bilder/knoepfe/lager.png){height=0.7cm} | Support | place a support at a node |
| ![](bilder/knoepfe/elementlast.png){height=0.7cm} | Element load | put a load on a member |
| ![](bilder/knoepfe/rechnen_aktiv.png){height=0.7cm} | Calculate | calculate the system |
| ![](bilder/knoepfe/esc.png){height=0.7cm} | esc | end the current input |
| ![](bilder/knoepfe/select.png){height=0.7cm} | Select | change a member, support or load later |
| ![](bilder/knoepfe/loeschen.png){height=0.7cm} | Delete | delete a member, support or load |
| ![](bilder/knoepfe/undo.png){height=0.7cm} | Undo | take back the last step |

You find all of them in the **System** tab. Move the mouse over a button to see what it does. On a tablet, press and hold the button
instead.

> **Remember for every input:** press the button, click in the drawing, press **esc**. As long as a button is red, its input is still
> active. The text next to **esc** tells you what d2beam expects next.

# Entering the beam

## Step 1: Start a new system

Open d2beam with this link: [d2beam.fea-apps.de/?umfang=A&lang=en](https://d2beam.fea-apps.de/?umfang=A&lang=en).
It sets the **range of functions** to the smallest level, so you only see what you need here. You can show more functions later with
**edit**.

If you opened this tutorial from the welcome dialog of d2beam, you do not need the link: press **edit** next to the range of functions
there and choose “linear elastic, first-order theory”.

![Welcome dialog](bilder/app_en/willkommen.png){width=75%}

Click **New system**. In the next dialog, **Frame** is already selected, so just press **ok**.

![Dialog for a new system](bilder/app_en/neue_eingabe.png){width=60%}

d2beam switches to the **System** tab. You see a grid with a spacing of 1 m and the origin with the axes $x$ (to the right) and $z$
(downwards).

To the right of the buttons you see **Rectangle**. This is the cross-section of your member: 30 cm wide and 40 cm deep, with a modulus of
elasticity of 30000 MN/m². You can change it in the **Cross-sections** tab. For this example, leave it as it is.

## Step 2: Draw the member

1. Press the **Member** button.
2. Click the origin. This is where the member starts.
3. Move the mouse to the right to the sixth grid point. Click as soon as the blue square appears there.
4. Press **esc**.

![The blue square shows the grid point d2beam will use.](bilder/app_en/stab.png){width=100%}

You do not have to hit the point exactly. The length on the screen belongs to the crosshair, that is why it says 5.85 m. When you click,
d2beam takes the grid point with the blue square, and the member is exactly 6 m long.

> **With your finger:** The crosshair is shown beside your finger so that you can see it. Put your finger down, move the crosshair to the
> right place and lift your finger. Lifting it is the click.

## Step 3: Place the supports

1. Press the **Support** button, tap the picture **Pinned support** and press **ok**.
2. Click the left end of the member.
3. Press **esc**.

![Dialog for the support](bilder/app_en/lager.png){width=50%}

The checkboxes below the pictures show what the support restrains: for the pinned support these are the displacements in $x$ and $z$. The
rotation $\varphi$ remains free.

Do the same again for the right support, this time with the picture **Roller, moves horizontally** and a click on the right end. It only restrains
$z$. The gap between the triangle and the line shows that it can move sideways.

## Step 4: Apply the load

1. Press the **Element load** button. **Line loads** is already selected.
2. Enter `10` for both $p_a$ (start) and $p_e$ (end) and press **ok**.
3. Click anywhere on the member.
4. Press **esc**.

![Dialog for the line load](bilder/app_en/last.png){width=42%}

Leave the fields $x_a$ and $x_e$ as they are, then the load acts over the whole length. A positive load “perpendicular to the member”
points downwards for this member.

Now compare your beam with the picture at the beginning. If something looks different, take back the step with **Undo** and do it again.

# Calculating and comparing

## Step 5: Calculate by hand

Do the calculation yourself first, then you know what to expect. From symmetry, the support reactions are

$$
A = B = \frac{q\,L}{2} = \frac{10\cdot 6}{2} = 30\ \text{kN} .
$$

The shear force starts with $+30$ kN on the left and ends with $-30$ kN on the right. It is zero at midspan, where the moment is largest:

$$
\max M = \frac{q\,L^2}{8} = \frac{10\cdot 6^2}{8} = 45\ \text{kNm} .
$$

For the deflection you need the bending stiffness of the rectangle:

$$
I = \frac{b\,h^3}{12} = \frac{0.30\cdot 0.40^3}{12} = 0.0016\ \text{m}^4 , \qquad
EI = 30\cdot 10^6\cdot 0.0016 = 48000\ \text{kNm}^2 ,
$$

$$
\max w = \frac{5\,q\,L^4}{384\,EI} = \frac{5\cdot 10\cdot 6^4}{384\cdot 48000} = 0.00352\ \text{m} = 3.52\ \text{mm} .
$$

## Step 6: Calculate with d2beam

Press the blue **Calculate** button. d2beam switches to the **Results** tab and shows the load and the support reactions:

![Load and support reactions](bilder/app_en/nach_rechnen.png){width=100%}

Both supports show 30 kN, as in the hand calculation. There is no horizontal load, so the left support also shows 0.0 kN.

Choose what you want to see in the **Control panel** on the left. Tick **labels** and **moment**:

![Bending moment diagram](bilder/app_en/moment.png){width=100%}

The moment is a parabola with 45 kNm at midspan. The dashed line along the member is the **dashed fibre**. A positive moment causes
tension there. It is drawn on this side in blue, negative values are red.

Untick **moment** and tick **shear force**:

![Shear force diagram](bilder/app_en/querkraft.png){width=100%}

Tick **deformations** to see the deflection curve. It is strongly magnified, in reality the beam only deflects by 3.5 mm:

![Deflection curve](bilder/app_en/verformung.png){width=100%}

## Step 7: Read the numbers

You find more precise values in the **Output** tab. The internal forces are at the bottom in the table “Internal forces/moments and local
deformations”:

![Internal forces and deflection along the member](bilder/app_en/tabelle_schnitt.png){width=80%}

The column $w_{zL}$ contains the deflection.

| | by hand | d2beam |
|:-----------------------------|----------:|----------:|
| Support reactions $A = B$ [kN] | 30 | 30.00 |
| $\max M$ [kNm] | 45 | 45.00 |
| $\max w$ [mm] | 3.52 | 3.516 |

d2beam shows numbers in the format of your browser language, so you may see a comma instead of the decimal point.

The beam is also available as a file: [simply_supported_beam.d2beam](beispiele_en/simply_supported_beam.d2beam). You can open and save
files in the **Main** tab.

# Changing the beam

## Step 8: Add a point load

Add a point load $F = 20$ kN at midspan.

1. Go back to the **System** tab and press **Element load**.
2. Choose **Point loads** and enter $x = 3$ and $P_z = 20$.
3. Press **ok**, click the member and press **esc**.

![Dialog for the point load](bilder/app_en/einzellast.png){width=40%}

Before you calculate, think about what the result will be. You may add the contributions of both loads:

$$
\max M = \frac{q\,L^2}{8} + \frac{F\,L}{4} = 45 + \frac{20\cdot 6}{4} = 75\ \text{kNm} , \qquad A = B = 30 + 10 = 40\ \text{kN} .
$$

Press **Calculate**:

![Bending moment diagram with uniform load and point load](bilder/app_en/moment_2.png){width=100%}

The moment diagram now has a kink under the point load. The deflection increases to

$$
\max w = 3.516 + \frac{F\,L^3}{48\,EI} = 3.516 + 1.875 = 5.391\ \text{mm} .
$$

You also find this value in the **Output** tab. There, d2beam divides the member at the point load into the parts 1.1 and 1.2.

This beam is available as a file, too: [simply_supported_beam_point_load.d2beam](beispiele_en/simply_supported_beam_point_load.d2beam).

## Step 9: When a support is wrong

Remove the point load with **Undo** and make a mistake on purpose:

1. Press **Select** and click the **triangle** of the left support.
2. Tap **Roller, moves horizontally** in the dialog and press **ok**, then **esc**.
3. Press **Calculate**.

![d2beam shows how the beam can move.](bilder/app_en/kinematisch.png){width=100%}

Now no support holds the beam horizontally. Such a system is called a **mechanism**, and d2beam shows you how it can move. This is true
even if there is no horizontal load. Close the dialog with **ok** and take back the change with **Undo**.

## Try it yourself

Use **Select** to change the left support to a **Fixed support** and calculate again with the uniform load only. Then delete the right support, and you have a
cantilever. Estimate beforehand how the moment will change.

| System with $q = 10$ kN/m | $M$ at the fixed support [kNm] | largest span moment [kNm] | $A$ left [kN] | $B$ right [kN] |
|:-----------------------------|----------:|----------:|----------:|----------:|
| simply supported beam | – | 45.00 | 30.0 | 30.0 |
| fixed on the left, roller on the right | −45.00 | 25.31 | 37.5 | 22.5 |
| cantilever | −180.00 | – | 60.0 | – |

The free end of the cantilever deflects by $q L^4/(8\,EI) = 33.75$ mm, almost ten times as much as the simply supported beam.

# If something does not work

| What happens? | What helps? |
|:-------------------------------------|:-------------------------------------------------|
| A click does something you did not want. | A button is still red. Press **esc**. |
| The member is too long or too short. | **Undo**, then draw it again and watch the blue square. |
| The support cannot be placed. | Supports only go on member ends and other nodes. Draw the member first. |
| A load or support has wrong values. | **Select**, then click the support or the load. |
| The drawing has moved out of view. | Press the “reset view” button. |
| d2beam reports a mechanism. | Check the supports as in step 9. |

# What next?

- If you need several load cases, second-order theory or influence lines, click **edit** next to the range of functions in the **Main** tab.
- The documentation in the **Info** tab explains all buttons and dialogs.
- The [tutorial on mechanisms](Tutorial_Kinematik_deutsch.html) (in German) shows you how to find missing supports and wrong hinges.
- In the [tutorial on influence lines](Tutorial_Einflusslinien_deutsch.html) (in German), a load moves along the beam.
