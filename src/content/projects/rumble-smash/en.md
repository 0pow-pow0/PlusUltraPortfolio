---
title: Rumble Smash
summary: 1v1 Casual game where scoring is your only option!
---

# Disclaimer
<mark style="background: #FF5582A6;">Everything was made by me.
Except for the backgrounds.</mark>
# Reading conventions
 These conventions are sections I added to answer the questions that tend to come up while reading. Here they are: 
- "❓**WHY?**" section: gives a clear understanding of why I came up with a solution, so it explains my **reasoning** and my **problem-solving approach.**
- "🧭 **CONTEXT!**" section: **helps you understand the context**, meaning the pre-existing problems that needed a solution.
- "🛠️ **HOW?**" section: _from theory to practice_, I explain how I actually built a solution, including the code I wrote and the procedures I followed.

> [!NOTE] Notes on the structure
>  The order of the sections prioritizes **programming and problem solving** (the technical core) over the chronological workflow. Each section is written to be read on its own, so you may find intentional repetitions of context to keep them self-contained.

> [!WARNING] Paragraph order
> The order of the paragraphs does not follow the **ACTUAL** workflow of the project. I won't start by talking about project scope and planning, because **I'm putting the programming and problem solving sections at the top**. They are written so that you can read them without having read the whole page. If you find a lot of repetition, this is why.


# Introduction

![[GameplayCompleto_Tutorial&MultiplayerCompr.mp4]]

Rumble Smash is an academic project developed for Nautilus; the actual production time was just under 3 months.

Rumble Smash was born from the idea of having fun without pretensions: grab the controller, start a match and win amid bursts of laughter. Its fast and intuitive gameplay gives you doses of adrenaline and fun, to be put to very bad use while trash-talking your opponent. The idea behind Rumble Smash is to entertain through competition with your rival: good reflexes and skill with the pad will lead players to ride the learning curve, always demanding more from their technique. This creates a loop of competing both with yourself and with your opponent, making the refinement of your technique one of the variables from which the player draws gratification and satisfaction. 

Its simple idea hides some significant challenges, to be tackled armed with spreadsheets and sound game design principles.
# Programming & Problem Solving

> [!WARNING]
> At the bottom of each section, where available, **you'll find the UML diagrams** I made to understand the problem up front and then develop it.

## 🧠 Mindset
Before writing any code, every complex system (Ball FSM, Player Jump/Dash, Sequencer) was modeled with **UML diagrams** (states, transitions, sequence diagrams for event flow). This allowed me to:
- **Identify edge cases** before implementation
- **Have a visual reference** during debugging
- **Keep track of the architecture's logic and** of the **issues identified** while drawing the UMLs, in order to:
	- **Have a coherent and easily accessible view** of the architecture, simplifying **changes**, **additions** and **overall understanding**.
	- **Reduce errors and regressions**, preventing architectural mistakes after the code is written and avoiding unproductive time costs.
	- Make it easier for external people to get into the codebase (even though I was working alone xD).

Then, **every feature I came up with was quickly tested in isolation through simple prototypes** (e.g. `AddForce` math, dash physics) before being integrated. This reduces regressions and allows risky experiments; from a game design point of view, it lets me figure out whether the idea is fun with the pad in hand.


## 🎫 Event-driven as a goal
Before talking about the actual challenges I faced, I want to discuss the logic that runs through every part of the game and is used in practically every script that brings it to life. I won't re-explain what I've written here in the other sections; when it comes up in a different context, I'll link directly to this section.

Practically the whole project adopts a **pervasive Observer/Event-Driven pattern** as the main decoupling mechanism between systems. Each manager exposes public `UnityEvent`s that **UI, Camera, VFX and other managers** subscribe to in `Start()`, without any direct reference between producer and consumer.

### 🧭 CONTEXT!
Dealing with multiple scripts that need to pass information to each other at a given moment is no small challenge. Take the player as an example: it has to handle things like Particles, Audio, UI feedback, visual feedback, skeleton animations and a thousand other categories of different problems.


### ❓ WHY?
#### Why did I use an event-driven approach? What are the advantages?
With event-driven design I get advantages such as: **optimizing** resource usage down to the bare minimum, **avoiding pooling entirely**; avoiding circular dependencies between scripts, reducing complexity; increasing the **testability**, **maintainability**, **reusability** and **flexibility** of the code. 

This way it's much easier to manage all the variables tied to the player: I can remove invasive visual feedback during testing, add mocks to simplify building certain features, disable physics, audio and so on.
### 🛠️ HOW?
As described in the UML diagram, together with the structure of the entity prefab, the scripts below expose events that I subscribe to via code or via the Inspector. 

```horizontal
#### STATIC structure of each entity's prefab (simplified)
![[RumbleSmash - Portfolio - IT-1790605837748.webp|300x200]]
- A standard structure for prefabs makes every entity easier to read and maintain.

```

#### Overview of example scripts that expose/subscribe to events
``` horizontal
![[RumbleSmash-Event_Drive-ExposedEvents.png]]
---
![[RumbleSmash-Event_Drive-ExposedEvents-2.png]]
```

```cs title:"Listener example - PlayerParticleManager.cs"
plr.pj.onDoppioScattoStart.AddListener(
	() =>
	{
		dashTrailsFather.transform.position = 
			plr.transform.position;
	
		float newAngle = 
			Vector2.SignedAngle(
				Vector2.right,
				plr.pj.doppioScattoDirection
			);
		dashTrailsFather.transform.localRotation =
			Quaternion.Euler(0, 0, newAngle);
	
		// ? --- Otherwise the position change made above
		// ? --- would already create trails
		foreach(TrailRenderer tr in dashTrails)
		{
			tr.Clear();
		}
	
		foreach(TrailRenderer tr in dashTrails)
		{
			tr.emitting = true;
		}
		
		// Custom library made by me
		PowUtilityU.Get().RepeatActionForFrame(
			() =>
			{
				dashTrailsFather.transform.position =
					plr.transform.position;                       
			},
			plr.pj.DOPPIOSCATTO_FRAME_DURATION
		);
	}
);
```


## 🗿 FSM Template, clean, easy, scalable | State pattern & Curiously Recurring Template Pattern
### 🧭 CONTEXT
I used an **FSM** in several parts of the project because the characteristics of the problem fit the FSM model perfectly. There are quite a few of them in the project because, besides the well-known advantages of FSMs, they help me a lot in structuring an entity's logic in my head.
Since there are just under ten of them in the project, I decided to leverage metaprogramming **to avoid writing boilerplate code**.

### ❓ WHY?
##### Why did you use FSMs?
FSMs let me structure the behaviour of entities clearly. Even if it might mean overcomplicating things slightly, **the gain in readability, maintainability and understandability of each entity's behaviour makes any downside irrelevant.**

##### Why did you use templates?
The answer is maybe a bit obvious, but the reason was to avoid boilerplate code for different types of FSM, which is exactly why templates exist.

### 🛠️ HOW? 
So, building on the foundations of metaprogramming, I created a template class using **C# generics** to speed up the creation of generic FSMs, making it easy to apply them in multiple contexts.
FSMs are used in many parts of the project, so to avoid writing boilerplate code it made sense to take advantage of them.

Starting from the basic FSM architecture, I simply generalized its parameters to allow integration with any type.

```horizontal 
#### **Non-generic** FSM and BaseState
![[RumbleSmash - Portfolio - IT-1790936527576.webp]]
```
I had to copy and paste to recreate an FSM for every entity :(.

```horizontal
#### **Generic** FSM and BaseState
![[RumbleSmash - Portfolio - IT-1790937434714.webp]]
```

<mark style="background: #FF5582A6;">This way all new FSMs, for example PlayerFSM, can use the FSM logic without writing a single line of code, relying solely on composition and inheritance.
</mark>

<mark style="background: #FFF3A3A6;">Aura gained: 100 🔥.</mark>

## ⚽ The ball
### Overview #FiniteStateMachine #ScriptableObjects 
The ball was clearly one of the most important parts of the game: physics and feedback had to be on the same wavelength, otherwise the player could have had an experience that was too frustrating or not intuitive enough.
Let's look at the features that make the Rumble Smash ball **unique!**

#### 🧭 CONTEXT 
I wanted the ball to behave differently depending on its velocity, to make its behaviour unique. At low velocities it would behave like a normal ball, with standard physics parameters, but at medium and high velocities it would become a breakout-style ball: zero physics and full conservation of its momentum on every collision, practically unstoppable. This completely changes how players approach it and their playstyle. 

For gameplay reasons it was also essential to be able to distinguish the ball's velocities: for example, at high velocities it could score more points or, as in this case, deal more damage, since the goals have shields.

> [!info] Naming
> For simplicity, each velocity range in which the behaviour changes is called a **stage**.

| Ball Stage | Characteristics | Preview |
| --- | --- | --- |
| **<span style="color:rgb(255, 0, 0)">Low Velocity (Ball Stage 1)</span>** | - Realistic physics with a **bounciness coefficient similar to a bouncy ball.**<br>- Minimum **damage**. (See the game design section to understand this point).<br>- **Gravity influence of 0.8** (normalized). | ![[Stage1_Edited (2).mp4]] |
| **<span style="color:rgb(255, 0, 0)">Medium Velocity (Ball Stage 2)</span>** | - Increased **damage**.<br>- **Impact frames** on collision with a wall, useful to give the player a moment to think and to make the experience smoother.<br>- **Zero gravity influence.**<br>- **Near-maximum bounciness coefficient**, so momentum conservation isn't total and it loses a little velocity.<br>- Different **visual feedback**. | ![[Stage2ToStage1_Edited (2) 1.mp4]] |
| **<span style="color:rgb(255, 0, 0)">Max Velocity (Ball Stage 3)</span>** | - Velocity cap, **it can't go beyond X velocity**, even when hit.<br>- The **impact frames** last a little longer.<br>- Different **visual feedback**.<br>- Maximum **damage** (See the game design section to understand this point).<br>- **Maximum bounciness coefficient**, therefore **total momentum conservation.**<br>- Since it keeps all its velocity without stopping, **the ball stays in this stage for X seconds**; if a player hits it, the timer resets. When the timer runs out it goes back to stage 2, setting itself to the maximum velocity reachable without leaving that stage. !TODO IT ACTUALLY CHANGES THE BOUNCINESS COEFFICIENT. | ![[Stage3ToStage1_LightPlay_Edited (2).mp4]] |

#### ❓ WHY?
##### Why did you use an FSM?
The FSM architecture gave me full control over the ball's states (stages) and parameters, letting me handle the initialization and update of state-dependent parameters. This is thanks to the "EnterState, UpdateState & ExitState" functions of each FSM state, which let me act on all the parameters and call the right functions with great ease, adapting to multiple contexts and needs as well as to the ball's states. On top of that, I have a clear structure of the ball's states and gain in readability and maintainability. 


It's based on the model built here: [[#🗿 FSM Template, clean, easy, scalable State pattern & Curiously Recurring Template Pattern|FSM Template]].

### Hitting the ball
#### 🧭 CONTEXT
I wanted the gameplay to feel natural and fast; going for consistent, realistic ball physics wasn't an option that would let me achieve that. 
So I chose to bend the physics to more **arcade** needs. Let's see how.

To maximize the pace of the gameplay, I made the ball fully conserve its momentum, so every hit it receives, communicated through an OnTriggerEnter, doesn't affect the **magnitude** of its velocity in any way. That's why I wrote a custom AddForce() method.

```cs title:Ball.cs
public void AddForce(Vector2 force, int chargeAdd)
{
	// ? --- Obtains direction of the force
	Vecotr2 forceDir = force.normalized;
	Vector2 linearVel = rb.linearVelocity;
	
	// ? --- Arcade babyyyyyy
	rb.linearVelocity = Vector2.zero;
	Vector2 resultingChargeForce =
		new Vector2
		(
			// Instantly changes direction without losing force
			forceDir.x * linearVel.magnitude +
			forceDir.x * chargeAdd,
			forceDir.y * linearVel.magnitude +
			forceDir.y* chargeAdd
		);
	rb.AddForce(resultingChargeForce, ForceMode2D.Impulse);
}
```

The calculation keeps **the magnitude of the ball's existing velocity**, using it as a component of the final resulting vector. The direction of the force received from the player, on the other hand, is normalized, since it only represents the direction of the hit; this way I can use it to change the direction of the ball's motion **without altering its accumulated velocity**. 
During the calculation, the resulting vector is affected by the power of the player's hit. See the section dedicated to the [[#🎮 The Player|player]].

#### ❓ WHY?

##### Why did you choose this algorithm?
As mentioned, the reasons behind these choices lie in the final feel I wanted to give the game. Obviously, realistic physics and true-to-life bounces would have slowed the game down, moving away from the goal described in the GDD. The intent was to create a mix of realistic physics, during the ball's initial stage, and arcade physics, which takes over in the other stages. 
### A sea of parameters
#### 🧭 CONTEXT
Between physics, collisions, impact frames and edge cases, the ball's parameters required the creation of **30+ parameters**, which is why it made sense to wrap everything in a ScriptableObject.
See below for the result.


#### ❓ WHY?
##### Why did you use Scriptable Objects?
Using ScriptableObjects I was able to fully centralize all gameplay variables. I also took advantage of their Inspector integration to test different parameter sets in Play Mode, **avoiding long compilation times**, drastically cutting the time spent on testing and **on game design decisions**, and also centralizing parameters coming from different scripts.
The same approach was applied to the player's parameters for the same reasons.

| ScriptableObject | Preview | In-game demonstration |
| --- | --- | --- |
| **<span style="color:rgb(255, 0, 0)">Ball gameplay parameters SO</span>** | ![[RumbleSmash - Portfolio - IT-1790260161931.webp\]] | ![[Ball_SOs_Demonstration (3).mp4]] |
| **<span style="color:rgb(255, 0, 0)">Player gameplay parameters SO</span>** | ![[RumbleSmash - Portfolio - IT-1790260453584.webp\]] | ![[Player_SOs_Demonstration (2).mp4]] |

### Event-driven visual feedback & UI communication
The approach used to feed information to the UI is event-driven; to better understand how it works, see the following paragraphs:
- [[#🎫 Event-driven as a goal|Event-driven system]] 

```horizontal 
##### Ball.cs Listeners and Invokers
![[RumbleSmash - Portfolio - IT-1791282798322.webp]]
```


## 🎮 The Player
**The player was one of the core pillars** of the game experience. As the puppet controlled by the end user, it was essential that its controls were in line with the rest of the game's parameters and that its movements were intuitive and consistent.
The other goal the movement system had to achieve concerned **the learning process**: the character's movement had to be simple enough for everyone to understand, **but it had to include features that pushed the player to refine and experiment.**

Put simply, the mechanic to master was the "dash", which is hard to use because it requires reflexes and the ability to predict the moves of the ball and the opponent. Let's look at the challenges I faced while building the character's logic.

### Managing states | FSM & Event-driven design
#### 🧭 CONTEXT

> [!NOTE] TODO
> TODO


The player's movement included several possible moves, such as:
- Movement
- Jump
- Kick
- Charged Kick
- Dash



| State | Characteristics | Preview |
| ------ | --------------- | ------- |
| Kick   |                 |         |
| Charge |                 |         |
| Dash   |                 |         |




#### ❓WHY?



### Managing the player's sea of parameters
The player's parameters are wrapped in a ScriptableObject, following the same approach described [[#A sea of parameters|in the ball paragraph]].


## 📽️ The Sequencer and the eventables | Template method pattern & State pattern (sort of)
I wanted Rumble Smash to have a good tutorial; I wanted to give it personality through **dialogue and to impress with simple but impactful animations.**
The idea was a tutorial based on mini-missions to complete while our "Coach" rewarded our talent with lines of dialogue.
!TODO REREAD ! todo write better why you built THIS SOLUTION
### 🧭 CONTEXT
Making a game accessible to everyone is hard, which is why games often choose to bombard us with super boring tutorials or lots of walls of text. The intention was precisely to create a tutorial for **Rumble Smash** that was not boring, very interactive and a tiny bit interesting.

The idea was to complete **small missions** while our "Coach" character rewarded us for our talent with **lines of dialogue**. All of this animated and embellished with awesome animations, as well as some simple cutscenes.


I wanted to be able to control everything with great ease, triggering dialogues, cutscenes and missions at will through the Inspector interface. In practice, it was also important for it to have **modularity** as an architectural trait, so that I could swap missions with dialogues, with missions and with cutscenes; this way I could move with more agility from a creative point of view.
I also wanted the architecture to be Game Designer-proof, so that anyone could create new dialogues with custom lines of text and scroll speeds, move missions around and rearrange cutscenes.

Moreover, I had to trigger missions, cutscenes and dialogues in sequence only AFTER the conclusion of an "event" or, for example, the playback of a cutscene. I couldn't integrate dialogues/missions with the Timeline because it would have required manipulating the cutscene's playback time, which would have simply overcomplicated the problem. ! TODO CHECK

**The Sequencer**
To build a system like this I needed a "conductor" able to handle different types of assets with ease, activating and deactivating them on command; this script is called "**Sequencer**". 
The **Sequencer** simply runs a set of assets following FIFO logic: it runs the first asset and, as soon as its completion conditions are met, moves on to the next one, until it has run them all sequentially.

```horizontal
# Sequencer execution logic
![[RumbleSmash - Portfolio - IT-1790699797364.webp]]
```


For the Sequencer to handle the switch between different asset types without knowing their behaviour, each asset had to have a known parent class with methods shared by all children; this parent is called "**Eventable**". Essentially, I was **MAINLY** using the "**Template method design 
pattern**" (there are influences from other patterns, such as the Command pattern and the State pattern, but it doesn't have all their traits, so it fits the TMDP better), which let me group the methods shared by all children. 

Each "Eventable" has a variable that holds its state: since the Sequencer has to cycle through the various assets, it also needs to know when to do so, and to find out it reads the **EventableState** variable.

```horizontal
![[RumbleSmash - Portfolio - IT-1790699125158.webp]]
```

To sum up:
- **Template Method pattern**: `Sequencer` calls `OnStart()` → `Update()` every frame → `OnEnd()` when `state == QUIT`
- `EventableState` simple state machine: `PENDING` → `START` → `UPDATE` (loop) → `QUIT` (requested by subclass) → `ENDED`

Each child of Eventable, on the other hand, is a ScriptableObject representing an asset, each with custom behaviour and parameters, such as: "Dialogue", "Cutscene", "Mission".

#### Screenshots of the SOs created

```horizontal
# Dialogue
![[RumbleSmash - Portfolio - IT-1790778127561.webp]]
- I can even change the look of the dialogue balloon by editing the base prefab.
---
# Mission
![[RumbleSmash - Portfolio - IT-1790778117206.webp]]
![[RumbleSmash - Portfolio - IT-1790778123296.webp]]
- Unique behaviours for each mission
---
# Cutscenes
![[RumbleSmash - Portfolio - IT-1790778111667.webp]]
- Simply waits for the TimelineAsset to finish playing
```

### ❓ WHY?

#### **Why did I choose this structure for the Sequencer and the Eventables?**
The Sequencer's structure is intentionally simple: the needs this architecture had to meet were basic.
I needed to integrate many very different assets without complex conditional structures, so this was the shortest path.
**The template method pattern** let me abstract the common methods needed to run the assets in real time, such as the **Update()** function, which has a different behaviour for each asset. For example, in dialogues the behaviour is to check the user's input every frame to move to the next line, while for a mission it checks every frame whether the completion conditions are met.
By moving the behaviour into the code of the asset itself, which derives from **Eventable**, the Sequencer handles them with extreme ease, without any knowledge of their behaviour.

#### **Why are the Eventables SOs?**
Using SOs I was able to build a **data-driven architecture, where I can take advantage of Inspector integration, reuse assets and test them individually, independently of the scene.** On top of that, SOs are easy for anyone to edit (designer-proof!!!! 😎): adding and removing dialogues has become a matter of a few clicks! Along with this, I can use the same asset with multiple Sequencers, regardless of which scene it's in.

## 📦 Single-Entry-Point | Composition Root/Bootstrap Scene, Case study
I used this pattern mostly because I wanted to study its usefulness, and because my mind works better with patterns (ADHD be like).
Also, the project had some small temporal-coupling issues that could be solved this way. 

#### ❓ WHY
##### Why did you choose to use the SEP?
The SEP allowed me to: simplify reading the scene; **follow the initialization order very easily** through code without being bombarded by dozens of GameObjects; **easily solve dependency and temporal coupling issues**; **it forced me to categorize the objects** in the scene so I could then instantiate them from script (with the obvious advantages of simple order); it would have let me **create a real (not fake) loading screen** (not implemented due to time constraints).
Moreover, the real advantage came from deepening my knowledge and understanding of it, since it's an industry-standard pattern.

#### 🧭 CONTEXT
The intent was to implement the SEP for the game's build scenes, which contained over 100 GameObjects. References had to be easily replaceable with new components to keep up with project changes. 

#### 🛠️ HOW?
The approach was simple: first of all, I created a prefab for every single GameObject, serializing them according to their type and computing their transform always relative to the scene root, without manipulations caused by the parent's transform; otherwise, during initialization the positions would have been completely off.

After that, I wrote the bootstrap script with all the useful references in the scene, so that if I wanted to swap references with alternative assets I could do it easily.
In the case of the UI, as with all the other references, swapping one type of screen for a different model was just a matter of drag 'n drop.
```horizontal
![[RumbleSmash - Portfolio - IT-1791220269770.webp]]
```

Then, I split the assets into categories and initialized them in the following order:
1. Manager
2. Entities
3. Manager Entities Refs
4. Level
5. Manager Level Refs
6. UI
As you can see, managers appear multiple times, because I preferred to split initialization and configuration to give them priority at the top of the list.
**Theoretically it isn't needed**, since objects that look for references **outside** themselves do so in the "Start()" function (good practices save us 🤗), when all configurations will already have been completed by the bootstrap. But to avoid pointless debugging I preferred this approach.

The result boils down to these two simple functions:

```cs title:BootstrapMultiplayerScene.cs
void Initiator()
{
	InitializeManagers();
	InitializeEntities();
	InitializeManagersEntitiesReferences();
	InitializeLevel();
	InitializeManagersLevelReferences();
	InitializeUI();
}

void Start()
{
	Initiator();
}
```
##### In-game result
```horizontal 
![[Bootstrap_Scene_Demonstration (2).mp4]]
---
![[RumbleSmash - Portfolio - IT-1791276071993.webp]]
```


## ⬇️ Match Flow | State Pattern & FSM
#### 🧭 CONTEXT
_Alright, now let's take the field. The players need to play: **they activate their devices**, **show off their skins** on a dedicated screen, **wait for the kick-off whistle**, a few seconds and then... GOAL!!!!!!! Great, they scored, **let's give them room to celebrate their feat**. That's enough, **BACK TO YOUR STARTING POSITIONS**, 3... 2... 1... GO, AGAIN!
Three to nothing, well, a crushing victory. Wait, the loser won't give up, they want a rematch against the winner. Good, don't give up, **let's start over**!_

What was I talking about? Well, obviously, I'm talking about "**Match Flow**"!
By "**Match Flow**" I mean a rigid structure that marks the phases of a match. Each part of the match flow has to meet different requirements: for example, if we've just scored 3 goals, we end the match and ask the player if they want to play again; this happens in the "**Match End**" phase of the "Match Flow". On every goal, instead, we reset the players' positions and make them wait for the kick-off whistle.

Essentially, we're talking about a complicated event-related problem: we need to make sure each phase happens only and exclusively after another one. Each of these phases has a unique behaviour, such as its own audio, graphics or logic, and we need the "**Match flow**" to respond accordingly to gameplay actions. We also want it to be flexible: if I want to rearrange the flow, I don't want to modify the entire infrastructure. 
Well, the most sensible approach is obviously an **event-driven design**! 

I also decided to use the **Singleton design pattern** for the code dedicated to managing the "Match flow", which contains the event-driven logic. The class is called "**MatchManager**".
##### ❓ WHY
###### Why did you choose an event-driven design?
The reason lies in how easy it is to manipulate: if we can chain one phase to another through events, in cascade, and connect the rest of the phases to the right gameplay events, the match flow becomes very easy to modify, along with the order of appearance for more scripted phases.

###### **Why did you choose the Singleton Design Pattern for the Match Manager?**
Since the match manager is unique in the scene and no others can exist, it's natural to think of the Singleton pattern to take advantage of its first trait: uniqueness. Moreover, I can reference the MatchManager to add listeners to its events even more easily.

##### Phases of a match
Before looking at the phases of a match, it's important to know that a match consists of at most 5 rounds, each ending as soon as a point is scored; the first to reach 3 wins! At the end of a match you can restart as many times as you want; doing so won't trigger screens like the input setup or the pre-match animation.

Each phase of a match has a corresponding event you can listen to.
Next to it, the characteristics it gets from the listeners' behaviour when it's invoked.

| Phase Name | Characteristics | Preview |
| --- | --- | --- |
| <span style="color:rgb(255, 0, 0)"><b>Pre Match Screen</b></span> | - Calls the PreMatchScreen event, resulting in this.<br>- Called once per game session. | ![[MatchFlow_FirstTimeMatchStart.mp4\|50x50]] |
| **<span style="color:rgb(255, 0, 0)">Match Begin Event</span>** | - Called at the start of a match, always called after a restart. |  |
| **<span style="color:rgb(255, 0, 0)">Match Restart Event</span>** | - Builds on Match Begin but resets the gameplay values needed to restart a match, such as the goal counter. | ![[MatchFlow_MatchEndRoutine&MatchRestartRoutine.mp4]] |
| **<span style="color:rgb(255, 0, 0)">Match End Event</span>** | - Marks the end of a match.<br>- Detaches input from the players, only letting them navigate the UI.<br>- Stops game variables that are no longer needed.<br>- The UI subscribes to trigger a restart screen. | ![[RumbleSmash - Portfolio - IT-1790784280273.webp]] |
| <span style="color:rgb(255, 0, 0)"><b>Round Begin Countdown </b></span> | - Detaches input.<br>- Countdown.<br>- Resets positions. | ![[Matchflow_RoundStartRoutine.mp4]] |
| **<span style="color:rgb(255, 0, 0)">Round Begin Event</span>** | - Called by Round Begin Countdown, at the end of the countdown.<br>- Enables player input. |  |
| **<span style="color:rgb(255, 0, 0)">Round End Event</span>** | - Waits a few seconds before calling round start again. | ![[MatchFlow_RoundEndRoutine.mp4]] |

The logic that "invokes" each event is assigned to the individual phases or to the MatchManager itself, when it happens sequentially. The phases are built on the FSM template I created and the **State pattern**.

```horizontal
##### State diagram of a match
![[RumbleSmash - Portfolio - IT-1790962493216.webp]]
- Each phase/state calls its associated event
```

Below is a simplified sequence representing the chain of "Invoke()" calls of a match started for the first time.
```horizontal
##### Simplified sequence between MatchManager and UI events
![[RumbleSmash - Portfolio - IT-1791301784764.webp]]
The start of each arrow represents who invokes, while the end represents who listens and acts right after an "Invoke()"
```
##### ❓ WHY
###### It looks like you're overcomplicating things by using an FSM. Are you sure it's the right approach?
I actually think it's more of a personal choice: since I had complete freedom over design choices, I took this route.
For me, FSMs make the architecture particularly clear and easy to remember; they're also simpler to explain and represent. **The performance impact is almost zero** compared to other architectures, perhaps enum-based ones. Readability increases thanks to using a static pattern that's well-known within the project.


#### 🛠️ HOW?
Building the Match Flow was particularly simple, since I used the template explained [[#🗿 FSM Template, clean, easy, scalable State pattern & Curiously Recurring Template Pattern|in the FSM section]], together with the [[#🎫 Event-driven as a goal|event-driven]] logic.
Then I added parameters such as the round start and round end delays, and that's it!

# Programming - Post Mortem - Lessons learned

> [!NOTE] TODO
> TODO




# Introduction — Project Scope & Planning 

Before starting development on **Rumble Smash**, I defined a precise scope for the project and identified the main challenges I would face during production: essential steps to meet the May deadline. To structure this pre-production phase, I wrote a **Game Design Document (GDD)** right from the start, using it as a reference both to define the project's goals and get a complete overview of it, and to estimate the time needed to build each of its components, so I could deliver by the deadline.

The GDD gathered the core elements of the experience I wanted to create, including:

- **Concept and vision of the project**, defining the idea behind the game and the experience I wanted to offer the player.
- **Core gameplay mechanics**, examined in depth and compared with one another to evaluate how well the designed mechanics made sense.
- **Win/Lose Conditions**, defining the conditions under which the player succeeded or failed during a match.
- **Art Direction and Art Style**, establishing a coherent visual direction to maintain throughout the **ENTIRE** production pipeline. It didn't go very well :(.

Alongside the GDD, I set up a **Notion** workspace in which I created a **milestone**-based roadmap, drawing on the game design laid out in the GDD.

Each milestone, made up of features and goals to reach, was nothing more than a vertical slice of the project: reaching a new milestone also meant reaching a new **valid and playable** build of the project, with additional features.

### WHY?
I chose to structure the pre-production phase with a GDD and a dedicated Notion workspace because, before even tackling implementation problems, I needed to define precisely what I was going to build, what experience I wanted to give the player, and whether the designed mechanics were coherent and made sense.

Writing the GDD allowed me to turn the initial idea into concrete milestones in the Notion roadmap, separating what was truly necessary for the vertical slice from secondary features that could have jeopardized meeting the deadline.

The GDD and Notion therefore had two complementary roles: the former defined what to build and why, while the latter defined how to break down and verify development over time.

![[RumbleSmash - Portfolio - EN 1-1787160060603.webp]]
At the time I called them EPICs to align with the workflow used in Jira.


<mark style="background: #FF5582A6;">TO CONTINUE</mark>
