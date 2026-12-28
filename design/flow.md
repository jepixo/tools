# Flow, states and clips

Design for how slides, and every other page, behave while they are shown.
Status: **draft, nothing built.** Written 2026-12-27 from the user's description.

Second round 2026-12-27: library node, entry and exit, frames, logic and formula nodes. Compared with Rive (section 4, "Next to Rive"). Third round: all variables global, Set, Router, Split timeline, numbers that count up. Fourth round: priority and Override, markers, Random.

Marks used below: **[you]** the user asked for it. **[mine]** a suggestion or a gap I filled, open to change.

## 1. The idea in short

- **Flow** shows the order of states, not time. Slides are tracks, one below the other, in a ladder. [you]
- The **state graph** holds the behaviour: which states a page or layer can be in, and what takes it from one to another. [you]
- **Events** say: when *this* happens, on *this*, while *this window* is open, do *that*. [you] They are the arrows of the graph.
- **Clips** are blocks of animation with their own length and their own timeline. Events play them. [you]
- A clip begins from **wherever things are at that moment**, not from a fixed start. [you]
- A **transition** between slides is a clip too, with presets that can be edited, kept and reused. [you]

All of it sits on pages, layers and groups, so it works on any canvas with pages, not only in Slides.

## 2. Panels, one job each

| Panel | Job | Change |
| --- | --- | --- |
| Flow | The order: slides, their in and out, events, transitions. A layered view of the state graph | New. Replaces Presenting |
| States | The graph of the selected page, group or layer | New [you] |
| Events | The settings of the node or arrow selected in Flow or States | New [you] |
| Timeline | The inside of **one clip**: layers, points, easing | The existing one, pointed at a clip |
| Properties | Everything else about the selection, as today | "Begins" and slide transition settings move out |

**One truth, several views.** Behaviour is stored once, as the graph. Flow reads and writes that same graph, so the two cannot disagree. Simple work (add a fade in, add a tap) never needs the graph; it is written there for you.

Selecting something in one panel selects it in all of them.

## 3. Flow

```
              | Slide 1                      |
Slide 1    v  | In |  waiting / during | Out |
  Events   v  |    [Tap: play "Grow"]        |
                       [Swipe: next slide]
  Title       | Fade |  Sway (endless)  |Fade|
  Button      | Pop  |                  |    |
                                         <> transition
Slide 2    >                             | In |  5 s  | Out |
Slide 3    >                                           | In | ...
```

- Each slide is a strip that starts where the one above ends. They never overlap. [you]
- A slide has a length ("5 s, then on") or none, in which case it waits for an event. Both take up a clickable width. **Width is not time**; a length is written on the strip as text. [you]
- Unfolding a slide shows an **Events** track, then its layers. Groups unfold too. [you]
- Each layer has **In**, **During** and **Out**. The slide has In and Out. [you] The slide also gets During, for a background that keeps moving. [mine]
- The view fits the active slide, and follows when the slide changes. A button fits the whole flow. [you / mine]
- Blocks are placed by what they depend on: something that waits for A is drawn to the right of A. An early start (-1 s) shows as a small overlap with the number on it. [mine]
- Jumps ("go to slide 7") are drawn as thin arrows from the event to that slide, shown for the active slide only. [mine]
- Dragging a slide's track up or down reorders the slides. Skipped slides stay as faint rungs. [mine]

## 4. State graph

Not the effect nodes. Those are a stream: a picture goes in, a picture comes out, every frame. A state graph is a map: one is in one place on it, and something has to happen to get to the next. [you] It is therefore its own system with its own look, though the drawing surface underneath (moving, zooming, wiring) may be shared.

### Pieces

| Piece | What it is |
| --- | --- |
| **State** (node) | How things are: "Opening", "Content", "Menu open". It holds timelines: on arriving, while there, on leaving. It may hold none and only wait |
| **Arrow** | What takes one from a state to another: trigger, window, wait, condition. An arrow without a trigger is taken when the state's timeline has ended |
| **Noodle** | Carries a value from a socket to a socket. Never moves the state. Looks different from an arrow [you] |
| **Frame** | Several states with one name, see below [you] |
| **Router** | Sends the state out of **true** or **false** by conditions, see below [you] |
| **Random** | Several ways out, each with how likely it is, see below [you] |
| **Set** | Gives a variable a new value: "Set count to 5" [you] |
| **Split timeline** | One timeline in named parts, in a frame of its own, see below [you] |
| **Logic** | Not, and, or, equals, greater, less [you]: these take no time. Repeat [you] takes as long as what it repeats |
| **Formula** | A formula as a node, see "Values" [you] |
| **Library** (working name) | Brings in things from elsewhere in the file, see below [you] |
| **Do** | Something done in passing: go to a slide, open a link, start a sound |
| **Entry**, **Exit** | Slide graphs only [you] |
| **From anywhere** | Arrows that work whichever state one is in |

**Every state and timeline has a name** [you], filled in when it is made ("Fade in 2") and changeable. Others refer to it by an id underneath, so renaming breaks nothing. Deleting something that is used elsewhere says where first; what is left behind is marked, not silently dropped. [mine]

### Entry and Exit [you]

```
 Entry                                                              Exit
 | Start          o--+                                             | Slide 4 |
 | from Slide 2   o--+--> [Set x to 5] --> Router                  | Slide 7 |
 | from Slide 7   o--+                    | visits = 1            |
 | anywhere else  o--+                    |   true  o--> [In] --> [Content] --> Exit
                                          |   false o-------------^
```

- **Entry** lists every slide that leads here, one arrow socket each. The first slide also has **Start**. **Exit** lists where one can go.
- **Every entry goes into the Router by default** [you], new ones too. To treat one slide differently, its entry is wired elsewhere, or a timeline is put between it and the Router (the transition from that slide).
- A timeline before an exit tailors that way out.
- The ordinary way stays: choosing an In animation writes that timeline behind the Router; an Out animation writes one before the exit.
- The rows are filled in from the slide order and the links; nobody keeps them by hand. *Anywhere else* covers a jump from the slide list, where no arrow exists. A slide nothing leads to is marked. [mine]

### Router [you]

- One condition or several, and two ways out: **true** and **false**. What passes goes one way, everything else the other, so the state can never get stuck.
- A condition is picked from drop-downs: *what* (came from slide, visits, came by Next / Back / link, a variable, a value of an element, time) - *is, is not, more than, less than, one of* - *value*. "Came from - is not - Slide 1" is one row. Several are joined with *and* / *or*, or a formula is typed instead. [mine]
- For more than two ways, routers follow one another. The same node works anywhere in a graph, so there is no separate If. [mine]

### What is not played is skipped [you]

A timeline that the state goes around counts as **skipped**, by itself; nothing needs wiring. Whatever listens to it works as if it had played: it has begun, passed its markers and ended.

In detail: [mine]

- It holds when the way taken goes **straight past** the timeline. Elements then stand where it would have left them.
- If the way taken has a timeline **of its own**, that is a choice, not a skip: with "right answer" on true and "wrong answer" on false, what listens to "right answer" must stay quiet when the answer was wrong. The same goes for the ways out of Random.
- What should follow either of them listens to a **frame** around both.
- A timeline that only plays on a tap is not skipped by this; it simply has not happened.

### Random [you]

- Several ways out, each with a number for how likely it is: blink 70, look around 20, wave 10. The numbers need not add up to 100. [mine]
- *Not the same twice in a row*, and *each once before any comes again*, for a quiz. [mine]

### Markers [you]

- A point on a timeline with a name ("logo lands"). It can be referred to through the library node and in the after / before list, from any slide.
- On the same slide, *after* a marker means after it was passed **on this visit**. For another slide it means since the deck was started. [mine]

### Split timeline [you]

Two timelines are never triggered together. The one way to have parts that run at the same time is to split one timeline.

- **Split** on a timeline node opens a list of its layers; one picks which go into the new part. The result is a frame, "Split timeline", with two parts. The frame and each part have a name, and each can be referred to: a button can listen *after "Second part" begins*.
- A state triggers the whole frame, never a part by itself.
- **A layer is in exactly one part**, so two parts can never move the same thing. A part does not offer the other's layers. A group takes the layers inside it along. [mine]
- Parts can be split again, and **joined** back into one timeline. [mine]
- **Begins** means the first keyframe in that part, not the start of the frame. [you] That is also the moment at which the part takes up where its elements are, so if a tap has moved one of them in the meantime, it goes on from there. [you / mine]
- A frame offers *begins*, *first part ended*, *all ended*. Endless loops are left out of *all ended*. [mine]
- A split separates layers; a moment inside a movement is a marker, see above. Both are wanted. [you]

### Frames [you]

- States can also be put in an ordinary frame and get one name. Exactly one inside is active at a time; it is for order and for referring to all of them as one. Frames can hold frames. An arrow from the edge works from every state inside. [mine]

### Timelines in the graph

- A timeline is dragged into the graph and becomes a state that plays it. Dropped on an existing state, it joins that state. [you]
- Pictures and other things that have no behaviour cannot be dropped. [you] An element comes in through the library node, as something to refer to, not as a state.
- Double-click opens it in the Timeline panel, if that is open, or in the Video Studio. [you] Both ways edit the same timeline. The two studios keep timelines in different forms today (points on layers here, clips on tracks there), so opening one in the Video Studio is a piece of work of its own. [mine]

### Whose graph

Every slide has its own, and every element has its own. [you] They run side by side. There is no single giant graph. An element's graph is empty until it is needed.

- **An element's graph has no Entry and Exit** [you], only windows: *after* "The reveal", listen for taps, for the rest of its life or *before* something else. It starts when its slide arrives and ends when the slide has left. [mine]
- The slide's graph need not contain its elements. What it needs of them comes in through the library node. [you]
- This keeps graphs small. A button with normal, pointed at and pressed, on a page with five states, would need 15 nodes in one graph; with two graphs it is 3 and 5.
- **Two graphs, one element:** a slide's timeline and the element's own can want the same element at the same time. See "Priority".

The top level shows the slides themselves as nodes, joined by their links. Double-click goes in, a path at the top leads back out. **Flow is that same level, laid out in order.**

### Priority [you]

1. **A running animation comes first.** Anything else that wants to move the same element waits until it has ended, and then plays.
2. **Override**, a switch on anything that triggers something, turns that round: the element leaves the animation at once, from wherever it is, and does what the trigger asks.

What this needs to hold: [mine]

- **Only movement waits, and only on the same elements.** Setting a variable happens at once, so a counter tapped three times counts three. Other elements are not held up.
- **Endless loops do not count as running**, or a tap on a swaying button would wait for ever. They are added on top (section 6).
- **One waits, not a queue:** five impatient taps play the last one, not five in a row.
- **An element taken out by Override stays out** of that animation until it is next started. Otherwise its later keyframes would snatch it back. The other elements play on, and the animation ends when it would have.
- **Two overrides:** the later one wins.
- **Pointer over and pressed have Override on from the start**, since a button that answers late feels broken.
- **Next is the exception:** it skips, see below.

### Next skips by default [you]

```
From anywhere --Next, or a tap on the empty page--> <Skip>
```

- Every new slide's graph has this arrow from the start. It can be seen, changed, or removed, for a slide that should not be hurried.
- A press skips what is running to its end. If another animation follows, the next press skips that one, and so on. If nothing is running, Next goes on as usual. Click, click, click gets through everything.
- Skip is an ordinary action, so a button can do it as well. [mine]
- What is skipped has happened: its markers are passed, its variables are set, and a number that is counting jumps to its last value. [mine]
- Endless loops are not running in this sense; Next does not get stuck on them. A split timeline is skipped as a whole. [mine]
- A tap on a button belongs to the button and does not skip. [mine]

### Coming back to a slide [you]

- Coming back from another slide changes no variable. They hold what they hold.
- The slide's graph starts at Entry again, and the Router decides: play the intro, or skip it. How the slide looked when it was left is not stored.
- By default the intro plays each time. "Skip the intro when coming back" is one row in the Router (`visits - more than - 1`).
- A variable that should start again each time gets a **Set** node behind Entry. No setting on the variable.
- Refreshing, or starting again, clears everything, variables too.

### Four buttons, one square

```
From anywhere --tap Button 1--> [At B]
              --tap Button 2--> [At C]
              --tap Button 3--> [At D]
              --tap Button 4--> [At E]
```

Each state's clip begins where the square is. With Override on, a tap in the middle of a move turns the square round at once; without, it finishes first. Four nodes and four arrows, instead of twenty for every way from one place to another.

### Values, and the formula engine

- Conditions are **formulas**, in the same language as everywhere else: `=visits > 1`, `=AND(Red.taps > 0, Blue.taps > 0)`. Its `IF`, `AND`, `OR` and `SWITCH` exist already.
- The graph **gives values to** the formula engine: `visits`, `from` (the slide one came from), `came` (next, back, link), `state`, `time` in the state, and `taps` on a layer. Any field anywhere can use them.
- **A number can drive a clip** instead of time: scroll, drag, a slider, any formula. Scrubbing is then nothing special: a state whose clip follows a number. A mix of two clips works the same way.
- **Formulas are both a text field and nodes** [you]: `a + b * 2` can be typed, or built from nodes with sockets. They are two views of **one** formula, so they cannot disagree. Right-click, **Break into nodes** [you], and the way back, **Fold into a formula**. [mine]

### Variables [you]

- **All variables are global.** One name, one value at any moment, the same on every slide. It is whatever the flow of states has made of it.
- A node makes a new one, anywhere, in any graph. No global variables node, no "initialization" frame.
- **Never undefined:** each has a starting value (0, empty or no if left alone), and all are set before the first slide appears. Starting values that are formulas are worked out in order of what they need; a circle is `#LOOP`. [mine]
- **Any graph can read and change any variable**, brought in through the library node. Picking one in a Set node brings it in by itself. [you / mine]
- **Set** takes a fixed value or a formula: `count + 1`.
- **No two variables share a name.** [you] A second `count` is offered as "use the one there" or `count 2`. [mine]
- **A control writes into a variable**, made along with it or picked from those there. **A copy of it uses the same variable** by default; **New variable** beside it gives the copy one of its own. [you] This goes for sliders as well: copies move together until told otherwise. [mine]

### Numbers that count up [you]

A Set, or an arrow with a duration, need not jump. "Set month to 12, over 5 s, ease in and out" passes through every value on the way, and all that hangs on `month` (revenue, margins, charts) is worked out live along with it.

- Dials: how long, the easing curve, and beside it a list: **whole numbers** or **decimals**. [you] A formula takes 3.4 like any other number, but no table has a month 3.4, so whole numbers are the default when both ends are whole. [mine]
- No animation of the digits themselves. [you]
- Started again in the middle, it carries on from the present value. [mine]
- Conditions are watched on the way: `month > 6` is met as it passes 7. [mine]
- The next state begins once the number has arrived. Text and yes/no jump. [mine]

### Rules [mine]

1. If several arrows could be taken at once, the topmost wins. The order is shown as numbers and can be changed.
2. An arrow out of a state waits for its timeline to end, unless it has Override; then the next one carries on from there. See "Priority".
3. Loops: see below.
4. The Next key is a trigger. While an animation runs it skips to its end. Otherwise, if the present state has an arrow for it, that is taken; otherwise the slide leaves. Back returns along the way one came.
5. States that nothing leads to are marked.

### Loops [you: must be blocked]

A loop is not wrong as such: menu open, menu closed, menu open is a loop, and wanted. It is only endless if **nothing in it waits**, neither for the viewer nor for time.

1. **While wiring:** the graph of all arrows that take no time is kept free of circles. Before an arrow is added, a search from its end (depth first) looks for its start; if it finds it, the arrow is refused, with the reason. A state without a timeline, or with one of length zero, counts as taking no time.
2. **With a condition on the circle**, nobody can know beforehand whether it ends ("until count is 10" does). The arrow is allowed and marked with a warning.
3. **Between graphs:** A sets a value, which sets off B, which sets a value, which sets off A. Found by the same search over values and their readers, and warned about.
4. **While playing:** after 100 steps without time passing, the graph stays where it is and the circle is marked. This is the safety net for 2 and 3.
5. **Formulas** that refer to themselves are caught already (`#LOOP`).

**Repeat** [you], never called for or while in the app. Two different wishes: [mine]

- *Do something several times that can be seen* ("blink three times", "until count is 10"): a **Repeat** node around a state or frame, with a number or a condition. Each round takes time, so it cannot hang.
- *Work something out over a list* ("add up all rows"): belongs in a formula, which goes through a list of known length at once. A free `while` that takes no time stays blocked by rule 1.

### Values made on the fly [you]

- Labels already have a name, a kind (text, number, date…) and a value. A **variable** is the same thing.
- Typing an unknown name into a condition offers "Make *score*"; no trip to another panel.
- **Counters are there without being made:** visits, visits by link, by Next and by Back, taps on any layer, time on the page. Making one's own is for everything else.
- **Conditions are watched all the time.** An arrow with a condition and no trigger is taken the moment the condition *becomes* true, once, not again and again while it stays true.
- Example: the number in a table grows above the times one came back by a link: `=Sales!B3 > visits.link`. [you]
- Changes made while presenting belong to that showing. The file is not touched. [mine]

### The library node [you]

Its name is **Deck library**. [you] The word presentation is not shown anywhere in the app, but searching for it still finds the slides tool.

```
in slide 7:   | Deck library                 |
              | Slide 1 > count            o-|--> [If count > 5]
              | Slide 1 > Logo > Spin      o-|
              | Slide 3 > Total (formula)  o-|
              | + Add                        |
```

- Can be put into any graph, of a slide or an element. **Add** searches all slides: variables, elements, timelines, states, formulas. One thing is added at a time, each on a line with its own socket.
- It gives access, nothing more. A value is not carried by it or by the arrows between slides. [you]
- **The owner sees it too:** in slide 1's graph, `count` shows that it goes out to slide 7, even if no arrow ever leads there.
- Duplicated in the same graph, the node keeps its lines. Pasted into another slide's graph, it connects them there as well.
- **What a line gives** depends on the thing [mine]: a variable or formula its value; a timeline or state *begins*, *ended*, *playing*, and it can be played if its element is on this slide; an element its properties and events (tapped, pointed at).
- **An element from another slide:** if this slide has it already, it is simply referred to. If not, it is added and appears on the page. [you] It is the same shared element, so its look and its graph stay the same everywhere and morph works; its place is this slide's own. **Make its own copy** separates it, state graph included. [you]
- **Only reading an element** ("was the button on slide 1 tapped?") must not place it on the page. So its line has a switch, **Show on this slide**. Off: only its values and events. On: the element as well, always with its values. [you / mine] For a plain number a variable or the control's own value is enough; the switch is for the rest, such as "was tapped" or "Spin has ended".


### Controls for the viewer [you]

- Ready-made and in several styles: button, counter (plus and minus), switch, tick box, choice, slider, text field, number field, table cell that can be changed.
- A control is nothing special inside: a group of layers with its own state graph and sockets. Its value is a variable. Each can be opened, changed and kept as one's own, like any shared item.
- An increment button is one arrow: `tap --> Do: count = count + 1`.
- A threshold is one arrow with a condition: `=Slider.value > 70`, taken when it becomes true. A second arrow, `< 70`, leads back.
- What viewers change lasts for that showing; the file is not touched.

### Trying it out

A play button in the panel runs the page in place: the active node lights up, the arrow just taken glows, the values are listed and can be changed by hand ("pretend this is the third visit"). Every piece has what fits it: a state **Play from here**, an arrow **Do this now**, a check shows which way it would go at present, a timeline plays by itself. [you] Without this, larger graphs cannot be understood. [mine]

### Next to Rive

Read on 2026-12-27: rive.app/docs/editor/state-machine (states, transitions, layers, listeners) and /data-binding.

| Rive | Here |
| --- | --- |
| Entry, Exit and Any State | Entry and Exit with one row per slide, which goes further. From anywhere is the same |
| Layers: several states at once, the lower layer wins | One graph per element, and split timelines |
| Exit time: how far a timeline must have played, in time or per cent | The window, also in per cent [you] |
| Duration and easing **on the arrow**: the old state blends into the new | Every arrow has them, with the easing curve; zero by default [you] |
| "Allow exit during transition" | Override |
| Blend state: a number mixes several timelines (walk, jog, run) | Not needed: that is done inside the timeline. [you] What is wanted instead are numbers that count up |
| Random way out, with weights | The Random node [you] |
| Speed of a state, negative plays backwards | Add speed [you]; backwards is there |
| Actions when a state or a transition begins and ends | On arriving, on leaving. Same |
| Components that carry their own state machine | Controls and shared elements |
| Global view models | The library node |
| Text input, focus, blur, keys, gamepad | Keys are there. Add focus, blur, text changed. Gamepad: no |
| Follow the pointer ("align target") | Add as an action [you] |
| Switch off an arrow or layer while testing; console of what happened | Add both to "Trying it out" [you] |

The pages read say nothing about frames around states, nor about which arrow wins when several could be taken.

### What Flow shows of it

In is the state one arrives in, During the states where one waits, Out the way to Exit. Logic and jumps appear as a small mark on the track that opens the graph at that place. Flow does not try to draw loops and branches.

## 5. Events: what is on an arrow

| Part | Meaning |
| --- | --- |
| **On** | The page, a layer or a group |
| **Trigger** | What the viewer does, or what happens by itself |
| **Window** | *After* event or clip X, plus or minus seconds, until *before* Y, plus or minus seconds. Empty means always open |
| **If** | A formula. Empty means yes |
| **Wait** | At once, or after a delay |
| **Do** | One or more actions, together or one after another |

The window is a gate, not a trigger: "tappable only once the logo has landed". [you]

### Triggers

- **Tap:** once, twice, three times, long press, press down, let go.
- **Pointer:** comes on, leaves.
- **Swipe:** left, right, up, down.
- **Two fingers:** pinch in, pinch out, turn. With a mouse: Ctrl + wheel for pinch.
- **Scroll:** past a distance, or as a scrubber (section 7).
- **Drag** a layer, optionally dropping it onto another. [mine]
- **Keys**, including a presentation clicker. [mine]
- **By itself:** slide appears, slide is about to leave, clip ends, after some seconds, a label or formula becomes true. [mine]

The picker groups them like this and shows a small moving picture of each.

### Actions

- **Clip:** play, play backwards, back and forth, pause, go on, stop, jump to a moment, scrub.
- **Go:** next, back, first, last, a certain slide, the slide one came from, a web link, end.
- **Another event** on this page.
- **Set a label or field**, which formulas everywhere can read. [mine]
- **Sound or film:** play, pause. [mine]

### Rules that need to be fixed [mine]

1. **Who gets the tap.** The innermost layer with a fitting, open event. If it has none, its group, then the page. An event may pass the tap on.
2. **One or two taps.** A single tap waits about a quarter of a second only if the same place also listens for a double tap.
3. **Negative delays** count back from the end of something with a known length. "1 s before the end of Grow" works. "1 s before the viewer taps" cannot, so that field is not offered there.
4. **How often:** every time (default), once, or in turns (first tap does A, second does B).
5. **Already playing:** wait for the end (default), Override, or ignore. [you / mine]
6. **Waiting in a circle** (A waits for B, B waits for A) can never open. Flow marks it.
7. **Touch has no hover.** An event on "pointer comes on" can also answer to a tap; on by default.
8. **Everything reachable by keyboard:** layers with a tap event can be reached with Tab and pressed with Enter.
9. **Drawing or laser in hand** turns events off, so that the speaker's pen sets nothing off.

### Next, and the clicker

A slide deck must work with the space bar, an arrow key or a clicker. Every slide starts with a row of states joined by **Next**, one per press, after which the slide leaves. Back returns one state. It can be switched off for slides that work like an app. Imported PowerPoint clicks land here.

## 6. Clips

A clip has a name, a length, frames per second, and points on any animatable value of any layer on the page, or of the page itself. [you]

### Where it starts

Four buttons move a square between places A to E. Button 2 moves it from A to B. Button 4 then moves it **from B to D**, not from A to D. [you]

- The first point of a track has no fixed value: "from where it is". It is drawn hollow, and is worked out when the clip starts.
- **Start from the beginning** on an event first brings the layer back to A, then plays. The way back has its own length, or is a jump. [you / mine]
- A first point *can* be given a value, and then the layer jumps there.
- **Move to or move by:** a point can be a place ("to 300 px") or a step ("100 px further"). Without "by", a "move right" button works only once. [mine]

### When clips meet [mine]

- Two clips on **different** values run side by side.
- Two clips on the **same element**: the running one finishes first, or Override takes over from the current value. See "Priority" in section 4. [you]
- **Backwards** returns to the values that were remembered when the clip last started.
- **During** loops are added on top, so a swaying square can still be moved.
- When a clip ends, its last values stay (default), or go back.

### Shared, as in Blender [you]

- Clips live in the file, in a list, and are **used** by events and transitions.
- Changing a clip changes it everywhere it is used. A number shows how many places use it. **Make its own copy** separates one.
- Unused clips are kept until deleted by hand. [mine]
- A clip knows its layers by name, so on another slide it takes hold of layers with the same names. Unmatched tracks are listed and can be assigned. A clip for a single layer fits any layer. [mine]

### Timeline settings

Current frame, start, end and length, as in Blender, with a switch between frames and seconds. [you]

## 7. Scrubbing

- **Scroll** can drive a clip forwards and backwards, like a live website. Settings: how much scrolling is the whole clip, and how softly it follows. [you]
- **Holding a button** does the same at a steady pace, one button per direction. [you]
- Drag and pinch can scrub as well. [mine]
- Start values are remembered when the scrub first begins and held until the clip is back at zero; otherwise it would drift. [mine]
- At either end: stop, or go to the next or previous slide. [mine]
- While a scroll clip is listening, the wheel no longer changes slides. Today it does. [mine]

## 8. Transitions

- The default is a plain cut. Choosing any other adds a transition block on the step of the ladder. [you]
- **Morph:** layers with the same name and kind on both slides travel from one to the other. The start is wherever the layer is when the slide leaves; the end is its place on the new slide, and can be edited. [you]
- Layers on only one side leave or arrive. The clip shows three groups: moving, leaving, arriving. [mine]
- A preset needs no editing. Editing one makes it the slide's own. [you]
- Switching from an edited one to a preset asks: **Replace it**, **Keep it and switch** (stays in the file's list) or **Cancel**. [you / mine]
- **Names:** copying a slide keeps the names, so morph works straight away. Two layers that are both called "Rectangle" would pair by accident, so the pairs are listed and can be taken apart. [mine]
- **Jumps:** the transition belongs to the slide that arrives. A "go to slide" action can choose another. Back plays it backwards. [mine]
- The slide's Out, the transition and the next slide's In run in that order; a negative delay lets them overlap. [mine]
- **Where it lives:** in the graph of the slide that arrives, as the timeline after its entry. [you] One entry per slide, so arriving from slide 2 can look different from arriving from slide 7. Flow and the graph show the same block.
- PowerPoint has one transition per slide, which belongs to the arriving slide, and In, emphasis and Out only for elements. Several entries, and an Out for the slide, are more than it can hold; the export keeps the entry from the slide before and names the rest in its note. [mine]

## 9. What is there already

Checked in the code on 2026-12-27.

| Needed | Today |
| --- | --- |
| Grouping, taps that climb from layer to group | There (`GroupNode`, `tapsOf` in `src/studio/present.ts`) |
| In, out, loop on any layer | There (`Show` on a layer, `src/studio/show.ts`) |
| Steps, cues, live playing | There (`Run` in `src/studio/present.ts`); five cues: click, with, after, a layer, pointer over |
| Points on values | Place, size, turn, opacity, colours, outline, corners, text size, light, and the dials of effects, nodes and brushes (`src/studio/time.ts`) |
| Not animatable yet | Text itself, the points of a path, gradient stops, table cells, group size as such |
| Conditions | The formula engine with `IF`, `AND`, `OR`, `SWITCH`; layers are already named things with values (`src/tools/media/links.ts`), so states and visits can join them |
| A state graph | **Missing.** The effect node graph is one large part (`src/tools/video/NodeGraph.tsx`); its drawing surface would have to be taken out first to be shared |
| Clips | **Missing.** Points sit on the layer (`keys`), one time per page (`page.time`) |
| Start from where it is | **Missing.** Points are fixed values |
| Double tap, long press, pinch, scroll, windows | **Missing** |
| Morph, shared transitions | **Missing.** A page has one way to come in (`page.enter`) |
| Frames or seconds, start and end | Length and fps only |

### Old files

A page's existing timeline becomes a clip called "Timeline" that plays when the page appears. Movements stay In, Out and During. Click orders become states joined by Next. No file may look different after opening.

## 10. Saving to other formats [mine]

| Format | What happens |
| --- | --- |
| PowerPoint | In, out, clicks, taps on a layer, links and simple moves are written as such. Morph is tried as PowerPoint's own. Windows, scrubbing, pinch and formulas do not exist there, and are named in the export note |
| Video, GIF | Nobody taps, so it follows Next with a pause per step, or a **recorded run**: present once, save exactly that |
| PDF | Each slide as it stands at the end of its steps, or one page per step |
| Web page | One `.html` file; double-click and it plays in the browser, everything included. [you] Player, fonts, pictures and film must sit inside the file, because a page opened from disk may not load its neighbours. Long films make it large, so a `.zip` with the parts beside the page is offered as well. [you] Whether that plays without a server has to be tried early |
| JSX | The same player as a React component. [you, as a maybe] Small extra once the web page exists |

## 11. Order of building

1. **Clips:** the model, start from where it is, meeting rules, old files. Timeline shows a clip. **Built on 2026-12-27.**
2. **State graph, the engine:** states, arrows, Router, Random, Set, Repeat, frames, splits, entry and exit, priority and skip, variables, formulas, Next and Back. The presenter runs on it. **Built on 2026-12-27** (`src/studio/states.ts` what is in the file, `src/studio/staterun.ts` how it runs). A slide without a graph runs as before. New slides get their default graph (Next skips) with step 3, where it can be seen and changed.
3. **States and Events panels**, with trying out, formula nodes and the library node.
4. **Flow** on top of the graph. Presenting goes away once nothing is lost.
5. **Transitions:** block, morph, presets, keep and switch, shared clips.
6. **Gestures and scrubbing:** scroll, hold, drag, pinch.
7. **Exports**, the web page first, then JSX.
8. **Controls**, ready-made and in styles.
9. **Sound**, and the values that cannot be animated yet.

Each step ends with tests in `e2e/studio` and something usable.

## 12. Open questions

None that hold up building. Points marked [mine] can be changed at any time.

## 13. Decisions

2026-12-27, by the user:

- Decks can be saved as HTML that opens with a double click. JSX is a maybe.
- Coming back to a slide starts fresh by default, with full control over exceptions.
- Exceptions are handled by a state graph, separate from the effect nodes, not by a list.
- The formula engine joins the state graph. Values can be made on the fly and are checked in real time.
- Timelines are what one drops into the graph; pictures are not.
- Endless loops are blocked while wiring where possible, and stopped while playing otherwise.
- Every node can be tried on its own, "play from here" where that fits.
- The web page also comes as a zip.
- Viewers can use controls while presenting: buttons, counters, sliders, text fields and more, ready-made in several styles.
- Each slide keeps its own graph. ~~Values pass between slides through input and output sockets, read only on the receiving side.~~ Replaced by the library node, below.
- Flow stays as the layered view. The Events panel shows the selected node's settings.
- Flow does not go to the video studio. Video needs no interaction; pages use the video tools, not the other way round.

Second round, same day:

- Arrows are the state flowing, noodles are data flowing, and they look different.
- No global variables node and no fixed first frame. Variables are made anywhere, all set at the very beginning, and reached through the library node.
- Every element has its own graph, and so does every slide.
- Entry and Exit exist in slide graphs only. Elements have after and before.
- Transitions live in the graph, between an entry and the content, or before an exit. In and Out animations write them there.
- Every state and timeline has a name. Several can be put in a frame and referred to as one.
- Logic nodes, and formulas both typed and as nodes. This replaces the earlier suggestion to keep formulas out of the graph.

Third round, same day:

- All variables are global, with one value at any moment. Any graph may read and change them, through the library node. Dropped was only the node and frame for them, not global variables.
- No reset switch on variables: a Set node behind Entry does it.
- Coming back from another slide keeps variables; refreshing clears all.
- Every entry leads into a Router, which decides between playing the In and going around it.
- Two timelines are never triggered together. Parts that run at once come only from splitting one timeline by layers.
- An element used on two slides is one element. Make its own copy also copies its state graph.
- Loops are called Repeat. Formulas can be broken into nodes by right-click.
- Arrows have a duration and easing. Numbers can count up over time, and everything that depends on them follows live.
- Mixing movements (walk, jog, run) is the timeline's job.
- Speed per state, leaving after so many per cent, following the pointer, switching off an arrow while testing, and a log: yes.
- The word presentation appears nowhere in the app.

Fourth round, same day:

- The Router has two ways out, true and false.
- What is not played counts as skipped, so everything that listens to it still works.
- A part of a split begins at its first keyframe, and takes up its elements where they are then.
- Markers on timelines, to be referred to from any slide. Split timelines stay as designed.
- A running animation has priority; others wait. Override on a trigger takes over at once, from wherever the element is.
- Counting numbers: whole numbers or decimals, chosen next to the easing.
- A Random node with weights.
- "Deck library". Searching for "presentation" keeps working.
- A copied control uses the same variable by default, with "New variable" beside it. No two variables share a name.

Fifth round, same day:

- Next, or a tap on the empty page, skips running animations one after another. It is an arrow in every slide's graph from the start, which users may change or remove.
- Variables change at once, endless loops do not hold anything up, and only the last waiting tap plays.
- No extra feature for "right answer / wrong answer": routers and frames are enough.

Chosen while building the clips [mine]:

- If a clip meets a running one on one element, the whole clip waits, not only that element.
- "The same element" means the same layer and the same value: one clip may move a layer while another fades it.
- A duplicated page gets its own copies of its clips.
- Ready-made "Out" movements in a clip set off by a tap start at the playhead, not at the end.
- Next already finishes clips set off by a tap, one after another. Clicks and the page's own clip go on as before until the state graph takes over (step 2).
- A file always opens on the clip that plays as the page appears.
