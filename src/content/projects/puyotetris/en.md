---
title: PuyoTetris
summary: PuyoPuyoTetris clone made in Unity 6
---
> [!NOTE] Disclaimer
> The assets in the game were downloaded from spriters-resource.com.
> 
> The code was written by me; no agentic programming was used, even though I'm competent in that area. AI was used only for educational research and as an alternative to the browser; the problem to solve was not just dumped into a chat, which would have compromised my ability to reason.


# Reading conventions
These conventions are sections I added to answer the questions that tend to come up while reading. Here they are:

- "❓**WHY?**" section: gives a clear understanding of why I came up with a solution, so it explains my **reasoning** and my **problem-solving approach.**
- "🧭 **CONTEXT!**" section: **helps you understand the context**, meaning the pre-existing problems that needed a solution.
- "🛠️ **HOW?**" section: _from theory to practice_, I explain how I actually built a solution, including the code I wrote and the procedures I followed.

> [!WARNING] Paragraph order
> The order of the paragraphs does not follow the **ACTUAL** workflow of the project. I won't start by talking about project scope and planning, because **I'm putting the programming and problem solving sections at the top**. They are written so that you can read them without having read the whole page. If you find a lot of repetition, this is why.

# Introduction
PuyoTetris is a simplified clone of PuyoPuyoTetris, made in Unity 6, that concentrates complexity where it's needed. The result is a 2D project designed for mobile, without giving up a keyboard control scheme that's useful on PC during testing and development.
This project was developed in parallel with **Rumble Smash** for Nautilus Academy.


![[PuyoTetrisGameplayCut_Low.mp4]]

## 🔧 The Grid - Thinking and problem-solving methodology

### 🧭 **CONTEXT!**

Building the grid was definitely the hardest part: coordinates, coordinate conversions, conversions to indices and so on. This was the toughest challenge, because a single mistake meant an overflow error or messed-up piece coordinates, and let's not forget there's no debugger for wrong math xD.

At first, the trickiest problem was making Unity's world coexist with the board. 
In Tetris pieces fall: the lower you are, the higher your index. For example, a freshly spawned piece will have Y = 0, while a piece that has reached the bottom of the grid will have Y = (Grid height). In Unity, instead, it works the other way around. So I had to make sure that a choice of coordinates didn't make walls, the bottom and already-locked blocks ambiguous.

Then, a piece had to be spawned using Unity's World Coordinates, but converted into indices to check its position within the grid. Wait... now that piece has to move, so we need to update the index and move within the grid, then update our World Coordinates based on the size of each grid block. And what if the grid had moved within the Unity scene? The tetromino's transformation also had to take the grid's position in the world into account.

Solving these problems was actually relatively simple; it only required good use of the basic math operators. The hard part was deeply understanding the logical challenge and its solutions, without ever losing the thread or slipping up anywhere, also because a plus instead of a minus would have completely broken a calculation, forcing me to review everything.

**Besides the logic, I'll focus on the method I used to solve this problem.**

**First of all, I grabbed pen and paper** and made a drawing representing a real gameplay situation, to understand which challenges I would have to face before even touching the code.

❓ **WHY?** 
The drawing allowed me to fully understand the logical challenges of building the grid. This wasn't about software architecture problems, but about logic problems strictly dependent on the context they belonged to.
This way I had a map that could constantly answer my questions and that could explain the problem even to a stranger: losing track of it was impossible, and it guaranteed that I had a complete view and understanding of the problem in all its forms.

(An idea of the drawing I made, AI GENERATED)
![[Documento tecnico PowPowTetris-1793197925071 1.webp]]


Once I understood the problem, the necessary parameters and the logical challenges to face, I moved on to the implementation, whose first step was building the grid. Obviously, Tetris logic reasons in cells and grids, not in pixels or realistic physics, so I relied on arrays and cell-based logic rather than transforms.

### 🛠️ **HOW?**

TetrisLogic keeps two two-dimensional arrays with [row, column] indices. 
```GridMapValues[,]``` stores the type of a grid tile; the type is described by the `GridMapValues` enum, as explained [[#🪵 Typed match data model| here.]] Tile types can be one of the following:
- Empty.
- Wall.
- Tetromino.
- Invalid. (Used when trying to read an index outside the grid, very useful for the GameOver condition and other edge cases).
 In parallel, ```GameObject[,]``` stores the references to the GameObjects of the tetrominoes placed on the map, making it easier to delete and read blocks. This dual representation separates the question "What occupies the cell?" from the question "Which object do I need to animate, move or destroy?".

`GridSquareBottomLeftToWorldCoords` and `GridSquareCenterToWorldCoords` convert indices into world coordinates starting from gridOrigin and the size of the grid tiles, both set via the Inspector.
The inverse functions, as you'd expect, convert any coordinate into a grid index, taking into account that, in the chosen model, Y increases downwards.

```cs title: Coordinate conversion functions
Vector3 GridSquareBottomLeftToWorldCoords(int squareX, int squareY)
{
    if (squareX < 0)
        UtilityShit.Log("Indice X griglia minore di 0!", Color.red);

    if (squareY < 0)
        UtilityShit.Log("Indice Y griglia minore di 0!", Color.red);

    if (squareX >= gridWidthInSquares)
        UtilityShit.Log("Indice X griglia maggiore della larghezza!", Color.red);

    if (squareY >= gridHeightInSquares)
        UtilityShit.Log("Indice Y griglia maggiore della lunghezza!", Color.red);

    Vector3 resultPos =
        new Vector3
        (
            gridOrigin.transform.position.x + (squareX * gridSquareSize),
            gridOrigin.transform.position.y - (squareY * gridSquareSize),
            gridOrigin.transform.position.z
        );

    return resultPos;
}

Vector3 GridSquareCenterToWorldCoords(int squareX, int squareY)
{
    if (squareX < 0)
        UtilityShit.Log("Indice X griglia minore di 0!", Color.red);

    if (squareY < 0)
        UtilityShit.Log("Indice Y griglia minore di 0!", Color.red);

    if (squareX >= gridWidthInSquares)
        UtilityShit.Log("Indice X griglia maggiore della larghezza!", Color.red);

    if (squareY >= gridHeightInSquares)
        UtilityShit.Log("Indice Y griglia maggiore della lunghezza!", Color.red);

    Vector3 resultPos =
        new Vector3
        (
            gridOrigin.transform.position.x + ((squareX * gridSquareSize)) + gridSquareSize / 2,
            gridOrigin.transform.position.y - ((squareY * gridSquareSize)) - gridSquareSize / 2,
            gridOrigin.transform.position.z
        );

    return resultPos;
}
```

```cs title:Inverse functions
int WorldCoordsToGridX(float x)
{
    float accordingToGridOriginX = x - gridOrigin.transform.position.x;
    if (accordingToGridOriginX < 0 && accordingToGridOriginX > -1)
        return -1;
    return (int)accordingToGridOriginX;
}

int WorldCoordsToGridY(float y)
{
    float accordingToGridOriginY = y - gridOrigin.transform.position.y;
    if (y <= gridOrigin.transform.position.y)
        return Math.Abs((int)accordingToGridOriginY);
    else
        return -((int)accordingToGridOriginY);
}
```

### ❓WHY? 
#### Why is the grid built this way? 
I chose a logical grid because a block game has to reason in cells, not pixels. It's the most reliable way to know whether a tetromino fits into a space, whether it has hit the bottom and whether a row is complete. The transform alone isn't a safe foundation for the rules: it depends on transformations, pivots and rounding.

## 🎫 Event-driven design again...
This game was made in parallel with [[projects/rumble-smash/en#🎫 Event-driven as a goal|Rumble Smash]], so many patterns/architectures used in RS are also present here, like this very one! Let's see why I used it.

### 🧭 **CONTEXT!**
As in any game, a single action, for example me placing a piece, can trigger a chain of events: audio, particles, animations, UI updates or gameplay logic updates.
Every event that requires multiple single-responsibility **services** becomes a **UnityEvent**.

### ❓ **WHY?**
#### Why did I use an event-driven approach? What are the advantages?
With event-driven design I get advantages such as: **optimizing** resource usage down to the bare minimum, **avoiding pooling entirely**; avoiding circular dependencies between scripts, reducing complexity; increasing the **testability**, **maintainability**, **reusability** and **flexibility** of the code. 
In this project it was especially useful for handling the many parametric animations, which depend on a lot of lines of code; handling them without single-responsibility would have been painful.

### 🛠️ **HOW?**

TetrisLogic publishes UnityEvents for movement, rotation, placement, line clearing, piece creation, match start and game over. The listeners are wired up in the Tetris scene: FieldAudioManager plays the clips, FieldAnimationManager animates the blocks, UIInGame updates the score and preview, UIGameOver shows or hides the panel. The onLineClear event also carries the list of blocks, the duration and the number of lines, enough data for the receivers to react without querying the grid directly.

In this project, because of the development pace, I didn't follow SOLID approaches. For example, notice how "TetrisLogic" contains mixed logic, both for individual tetrominoes and for the match state. Clearly this is a lesson for the [[#💀 Post mortem|post-mortem]], even though I was perfectly aware of it while building it, but in a rush, I chose the simplest approach. In any case, the event-driven logic persists and is applied efficiently.

![[Documento tecnico PowPowTetris-1793195436723.webp]]
## 🤳 Mobile and desktop controls

Handling input was relatively simple: even though the game was designed for mobile, it was strictly necessary to also have controls for testing on a computer.
### 🧭 **CONTEXT!**

The first hurdle was the need for several different types of touch controls: I had to interpret a continuous finger movement and turn it into an in-game action. If I react to every tiny variation, the piece moves by mistake; if I require gestures that are too long, the game feels slow. So I looked for a clear boundary between an involuntary gesture, a directional swipe and a long press, so that the rhythm of the game couldn't be broken.

### 🛠️ **HOW?**

I created a structure called "**TouchManager**", which handles recognizing the various types of touches made by the user. At the end of a touch, the start and end positions are compared; if the distance is below a threshold, it isn't recognized as a swipe. 
Then, by comparing the absolute values of the two components of the delta, it decides whether the gesture is horizontal or vertical and derives one of the four directions from it.
```cs title:Code snippets for swipe detection
using UnityEngine;
using UnityEngine.InputSystem.EnhancedTouch;

using Touch = UnityEngine.InputSystem.EnhancedTouch.Touch;


public enum DetectedTouchInput
{
    NONE,
    STILL,
    LONG_STILL_TOUCH,
    SWIPE_UP,
    SWIPE_LEFT,
    SWIPE_RIGHT,
    SWIPE_DOWN
}


public class TouchManager : MonoBehaviour
{
	// Things...
	
    // ? --- Gets killed every frame
    public static DetectedTouchInput thisFrameTouchInput { get; private set; } 

    // Update is called once per frame
    void Update()
    {
        thisFrameTouchInput = DetectedTouchInput.NONE;

        if (Touch.activeTouches.Count > 0)
        {
            Debug.Log("Touches: " + Touch.activeTouches.Count);
            Touch touch = Touch.activeTouches[0];

            switch (touch.phase)
            {
                case UnityEngine.InputSystem.TouchPhase.Began:
                    startTouchPosition = touch.screenPosition;
                    break;

                case UnityEngine.InputSystem.TouchPhase.Stationary:
                stillTimeTimer += Time.deltaTime;
                if(stillTimeTimer >= stillTimeTolerance)
                {
                    thisFrameTouchInput = DetectedTouchInput.LONG_STILL_TOUCH;
                }
                break;

                case UnityEngine.InputSystem.TouchPhase.Ended:
                    endTouchPosition = touch.screenPosition;
                    DetectSwipe();
                    break;
            }
        }
    }
    
    void DetectSwipe()
    {
        Vector2 delta = endTouchPosition - startTouchPosition;

        // ? --- Ignore swipes with minimal movement
        if (delta.magnitude < swipeTolerance)
            return;

        // ? --- Horizontal
        if (Mathf.Abs(delta.x) > Mathf.Abs(delta.y))
        {
            if (delta.x > 0)
            {
                thisFrameTouchInput = DetectedTouchInput.SWIPE_RIGHT;
                Debug.Log("Swipe Destra");
            }
            else
            {
                thisFrameTouchInput = DetectedTouchInput.SWIPE_LEFT;
                Debug.Log("Swipe Sinistra");
            }
        }
        // ? --- Vertical
        else
        {
            if (delta.y > 0)
            {
                thisFrameTouchInput = DetectedTouchInput.SWIPE_UP;
                Debug.Log("Swipe Alto");
            }
            else
            {
                thisFrameTouchInput = DetectedTouchInput.SWIPE_DOWN;
                Debug.Log("Swipe Basso");
            }
        }
    }

	// Things...
}
```

In parallel, keyboard commands are also read, to allow easy debugging. 



### ❓ **WHY?**
#### Why did you use this structure?
Using enums I was able to create a known, well-defined, immutable set of moves: by reading "thisFrameTouchInput", anyone could know the state of the gesture made by the user. The result is a simple abstraction layer: gestures become an enum of commands, and the movement logic doesn't need to know which device produced them.

## 🤠 Predictive collision and safe rotation

### 🧭 **CONTEXT!**

The difficulty is that a tetromino isn't a point. Each piece is made of four blocks, and all of them must stay inside the field and out of occupied cells. Checking only the pivot obviously wasn't enough. So I reasoned about the piece's immediate future: first I simulate the movement of each block, then I decide whether to apply it. It's a predictive collision that lets me solve the problem before it even happens, avoiding overlaps and collisions up front while still communicating them efficiently to the systems that handle them. 

### ❓ **WHY?**

I wanted a command to always produce an understandable result: the piece either moves or stays where it is. In particular, a rotation near a wall or near already-locked blocks must not create interpenetrations; this applies to both movement and rotation. To achieve this consistency, validation has to happen before modifying the final state.

### 🛠️ **HOW?**

`CheckTetraminoCollisionOnGrid` iterates over the tetromino's blocks, computes the predicted cell by adding the input translation and checks two conditions: going out of the horizontal or bottom bounds, and the presence of a TETRAMINO value in the grid. The cost is constant in practice, since a standard piece has at most four blocks.

``MoveActivePiece`` checks the X axis and the Y axis separately: if one direction is blocked, the other isn't cancelled by mistake. 

For rotations, I store the Quaternion of the tetromino's pivot, using the conversion functions, then apply 90 degrees and run a predictive collision check. If a collision is detected, I restore the previous rotation; otherwise I fire the active tetromino's placement event, to which services such as "TetraminoAudioManager" or "TetraminoAnimationManager", to name two, are subscribed. This mechanism solves the problem of illegal rotations without introducing an external pose table.

```cs title:Rotation algorithm
void RotateLeft()
{
    Quaternion originalRot =
        activePiece.rotationPivot.transform.localRotation;

    activePiece.rotationPivot.transform.localRotation =
        Quaternion.Euler
        (
            activePiece.rotationPivot.transform.localEulerAngles.x,
            activePiece.rotationPivot.transform.localEulerAngles.y,
            activePiece.rotationPivot.transform.localEulerAngles.z
            - 90f
        );

    bool hasCollided =
            CheckTetraminoCollisionOnGrid(activePiece, 0, 0).generalCollision;

    if (hasCollided)
    {
        activePiece.rotationPivot.transform.localRotation =
            originalRot;
    }
    else
    {
        onPieceRotate.Invoke();
    }
}
```

## 🤰 Tetromino generation and match continuity

### 🧭 **CONTEXT!**

Now it was time to create the Tetris "pouch". This algorithm was a forerunner of controlled randomness in game design; understanding how it works wasn't only necessary to optimize this project's gameplay, but also because it's a very widely used technique in game design.
In parallel, I needed to know the next piece to update the preview icon.

### ❓ **WHY?**
The so-called "pouch algorithm" is useful to avoid leaving the draw of each piece to a non-deterministic mechanism. Pure randomness can repeat the same type for a long time and leave the player without a useful shape: it's formally random but perceived as unfair and, in the long run, frustrating. I preferred a random order that keeps a controlled distribution, which is why this algorithm was devised.

### 🛠️ **HOW?**

The `CheckAndCreateNewPouch` function builds a list by shuffling the seven tetromino prefabs with `OrderBy` on a random value. It adds an eighth random element as a bridge to the next pouch, generated separately from the other 7. When all 7 pieces have been used, the 8th piece is used as a reference to rebuild the other six tetrominoes, and the bridge element is prepared again. This way each cycle of seven pieces keeps full variety, while the queue stays ready for the UI preview.

Aura Farmed 100.

`CreateNewPiece` instantiates the expected prefab, puts it under the pieces wrapper, immediately checks whether the spawn collides with an already-locked block and, if so, triggers game over. If the spawn is valid, it fires the event that updates the next-tetromino UI. Generation is therefore tied to the match loop but doesn't get mixed up with the interface.

```cs title: Pouch & Piece generation algorithm
    void CreateNewPiece()
    {
        CheckAndCreateNewPouch();

        // int randNum = UnityEngine.Random.Range(0, tetraminosTypes.Count);
        // activePiece =
        //     Instantiate(tetraminosTypes[randNum])
        //     .GetComponent<Tetramino>();
        activePiece = Instantiate(piecesPouch[pouchIndex])
            .GetComponent<Tetramino>();

        activePiece.transform.SetParent(tetraminosPiecesWrapper.transform);
        activePiece.transform.position = 
            GridSquareBottomLeftToWorldCoords(0, 0);
        
        // ? --- If we collided with a tetromino
        // ? --- as soon as we spawned, it means we lost

        var colls = CheckTetraminoCollisionOnGrid(activePiece, 0, 0);

        Debug.Log(colls); 
        if(colls.onTetraminoCollision)
        {
            GameOverLogic();
            return;
        }

        onPieceCreated.Invoke(activePiece);
        Debug.Log("Piece created!");
        pouchIndex++;
    }

    void CheckAndCreateNewPouch()
    {
        // ? --- The pouch will have a size of 8 pieces, so that
        // ? --- as soon as we reach the 7th piece we have the 8th as a reference
        // ? --- to create a new pouch, and we don't lose the reference to the next
        // ? --- piece when we're at index 7.
        if(piecesPouch == null ||
            piecesPouch.Count == 0)
        {
            var randomizedTetraminos = 
                tetraminosTypes.OrderBy(x => UnityEngine.Random.value)
                .ToList();
            piecesPouch = randomizedTetraminos;

            Debug.Log("List randTetrs: " + randomizedTetraminos);
            int randomNum = UnityEngine.Random.Range(0,tetraminosTypes.Count);
            Debug.Log("RandomNum: " + randomNum);
            // ? --- 8th Piece
            piecesPouch.Add(randomizedTetraminos[randomNum]);

            pouchIndex = 0;

            Debug.Log("Pouch created, size: " + piecesPouch.Count);
        }
        else
        {
            if(pouchIndex != 7)
                return;

            GameObject eightObjRef = piecesPouch[piecesPouch.Count-1];
    
            var randomizedTetraminos = 
                tetraminosTypes.OrderBy(x => UnityEngine.Random.value)
                .ToList();

            Debug.Log("Has removedPiece: " + 
            randomizedTetraminos.Remove(eightObjRef));
            

            piecesPouch.Clear();

            // ? --- Add the 8th as the 1st
            piecesPouch.Add(eightObjRef);

            // ? --- Add the remaining 6
            piecesPouch.AddRange(randomizedTetraminos);

            int randomNum = UnityEngine.Random.Range(0, tetraminosTypes.Count);

            piecesPouch.Add(tetraminosTypes[randomNum]);

            pouchIndex = 0;


            Debug.Log("Pouch REcreated, size: " + piecesPouch.Count);
        }
        
    }
```

## ♟️ Architectural patterns and strategies
### Lightweight Singleton for shared services

#### 🧭 **CONTEXT!**

Some services need to be available from multiple points in the game without manually passing every reference down the object chain. Utility coroutines, touch state and loading certain prefabs are examples of resources that cut across a single screen or a single component.

#### ❓ **WHY?**

For these cases I chose a bare-bones version of the Singleton, quick and simple to implement, enough to avoid repeated hierarchy lookups and to give immediate access to a service already in the scene. It's a limited choice: the core of the match still receives many dependencies from the Inspector, instead of turning everything into global state.

#### 🛠️ **HOW?**

TouchManager and PowUtilityU, for example, keep a static inst variable. Awake checks whether an instance already exists and, if not, stores the current one; the static Get method returns the service or raises an error if it isn't available.

### 🐛 Encapsulation and serialized configuration

#### 🧭 **CONTEXT!**

Many of the game's variables need to be adjustable during balancing: fall speed, swipe threshold, grid size, scores, clips and object references. Leaving them all public would make these parameters error-prone in a company or collaborative context.

#### ❓ **WHY?**

I wanted to keep Inspector accessibility without giving up state protection. That's why data is often serialized but exposed to the rest of the code through properties with private setters.

#### 🛠️ **HOW?**

The code uses both private fields annotated with SerializeField and auto properties with a `SerializeField` field and `private set`. For example, grid parameters and `AudioSource`s can be set from the scene, while other components can read them but not freely assign them. It's a use of encapsulation adapted to Unity's specific attributes.

### 🪵 Typed match data model

#### 🧭 **CONTEXT!**

The grid logic needs to represent: different tile types, so it can describe different behaviours; available pieces; candidate rows and references to the objects to modify. 
Beyond the grid, I wanted it to be possible to know the type of the available piece without creating standalone classes, since that would only have overcomplicated things.

Essentially, I had to store very different pieces of information, and each of them had to represent the correct state or, in the case of tiles, their type.

#### ❓ **WHY?**

I chose strongly typed structures because the Tetris domain is naturally discrete. A tile can take on a few types known up front, and a piece belongs to a closed set of possible shapes. This makes conditions more readable and lets the compiler flag invalid uses, reducing the chance of errors by whoever reads and writes the code, as would have happened if I had used strings to get the piece's shape.

#### 🛠️ **HOW?**
I simply used "enums": for example, `GridMapValues` and `TetraminoTypes` are enums representing a tile's state and a piece's shape respectively. Then, moving to input, `DetectedTouchInput` plays the same role for touch commands. The two-dimensional arrays are based on enums and store the grid and the visual references.

### ⌛ Time management and delayed actions

#### 🧭 **CONTEXT!**
To handle action flows that aren't temporally ordered, I built a library that uses Unity's coroutine system. So if, for example, after clearing a row I had to wait 0.5 seconds before generating a new piece, rather than flooding the code with coroutines I used anonymous functions built on the spot.

#### 🛠️ **HOW?**

PowUtilityU exposes functions that let you delay the execution of a function, such as `DelayAction`, `DoActionUntil` and `RepeatActionForFrame`. They take an Action or Func and start IEnumerators that return WaitForSeconds or null to the Unity engine. Also, the coroutine's unique ID is stored so it can be manipulated after it's been used. 
Thanks to Unity's coroutine system, if I call the same function as a coroutine, the IDs will always be different, so no conflicts can arise between coroutines with the same behaviour.


#### ❓ **WHY?**

The need to delay actions as a consequence of others is everywhere in GameDev, especially in event-driven architectures. Delegates and coroutines let me pass the behaviour to execute and spread it over time without creating extra threads, interrupting the current frame or adding overhead. Combined with the architecture of `PowUtilityU`, which I developed, I can take advantage of their potential without having to write boilerplate code.

# 💀 Post mortem
In this post-mortem I'll analyze the project's critical points to understand how I could have improved certain aspects, so that I can learn industry strategies and improve my weak points both as a programmer and as a system designer. Let's look in detail at what I could have done better.

## 👥 TetrisLogic doesn't respect Single-Responsibility

### Context
TetrisLogic handles too many different kinds of logic, each of which can be decoupled relatively easily. For time reasons, such as deadlines to meet, I had to cut down the time dedicated to architectural design.
### Mistake

I turned `TetrisLogic` into a central class with too many responsibilities. This kind of class is convenient in the early stages, because you just open one file to find almost every rule; modifying certain parts of the code, however, becomes much more tedious since a myriad of rules are tightly bound to each other. 
A tweak to the fall speed, for example, and there I am navigating through lines dedicated to input, collision and grid row management; basically, debugging becomes hell.

### How I would improve it

I would split the system into objects with clear tasks:

- `Board`: grid state, cell checks and row clearing;
- `PieceGenerator`: seven-piece bag and preview;
- `GameSession`: match state and transitions between spawn, falling, clearing, pause and game over;


The Unity class that is currently `TetrisLogic` would act as an orchestrator: it would provide events to subscribe to and invoke them when needed, notifying every subscribed system, rather than containing every implementation detail. Exactly following the principle of [[#🎫 Event-driven design again...|Event driven design]].

## 🤔 Match states are neither exhaustive nor explicit

### Context

Clearing a row requires a sequence: detecting full rows, animating the blocks, deleting them, making the rest fall and generating a new piece. Everything is tied to routines followed by functions, which aren't clear unless you read the code line by line.

Essentially, the match routines are handled by specific functions, nested and hidden among lines of code, rather than by solid classes and structures able to describe their behaviour explicitly. This is also why it's not possible to retrieve the match state in real time; you can only subscribe to the corresponding event, which represents a "pseudo-state" of the match.

This isn't necessarily a problem, since the game's limits were well defined before writing the code, and this system isn't a limitation relative to the size the project could reach. But since the post-mortem exists to identify areas for improvement to prepare me for an industry context, then yes, it is a problem.


### Mistake

The mechanism works, but the limitation is that the match state is inferred from indirect variables such as `activePiece == null`, `hasGameOver` and `Time.timeScale`. This makes it hard to know which phase the game is actually in and increases the risk of unexpected transitions, especially with retry, pause or future changes to the animations.

### How I would improve it

I would introduce an explicit state machine:

```text
Spawning -> Falling -> Locking -> Clearing -> Spawning
                       |              |
                       v              v
                    GameOver        Paused
```

Each state would be inferable in real time and I would split the logic, preventing commands from being executed when they're inconsistent with the state they belong to. Tracing an error back to a certain match state would be much easier thanks to the explicit structure and also to the reduced coupling between states.  

## 🤔 I used UnityEvent and Singleton as shortcuts without setting clearer boundaries

### Context

I used `UnityEvent` to connect gameplay, UI, audio and animations directly in the Inspector. I also introduced lightweight Singletons for `TouchManager` and `PowUtilityU`, so I could retrieve shared services with a static `Get()` method.

### Mistake

These choices let me work quickly in the scene, but some dependencies became less visible in the code. With events configured in the Inspector, I can forget a listener or connect a method whose parameters are no longer consistent without noticing during a code-only review. With Singletons, on the other hand, I make services globally available and have to carefully manage lifecycle, initialization order and duplicates.

I don't consider these tools wrong: the mistake was not deciding consistently when to use them and when to prefer an explicit dependency.

### How I would improve it

I would keep `UnityEvent` for wiring up audiovisual feedback, but route the core domain events through interfaces or explicit C# events. For example, `GameSession` could expose `LineCleared` and `GameOver`, while a Unity presenter subscribes to them and turns them into UI and animations.

The goal is to reduce the number of Singletons; then I would create a single-entry-point to manage dependencies while initializing a match scene, while generic tools would become small, testable services. 

## 💠 I left some configurations scattered and fragile

### Context

Scores, speeds, prefabs, icon sprites, audio clips and scene references are set in different components. Some operations load resources via strings, while scene transitions use names hardcoded in the code.

### Mistake

Configuration in the Inspector is useful, but I left interrelated data in different places. Adding a new tetromino or renaming a scene requires remembering every place to update: generators, icons, colors, prefabs and loading. This increases the risk of a project that works in the editor but breaks after an asset reorganization.

### How I would improve it

I would create one or more configuration `ScriptableObject`s. Each tetromino would have a type, prefab, icon, optional color and rotation data; a match configuration would contain scores and speeds. For scenes I would use references or a centralized catalog, avoiding scattered strings. This way adding content would become a data change, not a hunt for switches and serialized references.

## 🧪 I neglected tests and used a fragile logging tool

### Context

The cascading consequences of the previous mistakes crystallize into difficulty testing the code. Not only that: most of the checking was done by playing the scene and printing lots of `Debug.Log`s. For a visual prototype this is a natural way to proceed, but the grid contains discrete rules that lend themselves very well to automated tests. Also, a `Debug.Log` only works in the short term: in complex systems you need to store a lot of state information and be able to filter it based on the context of the problem you're trying to solve. In practice, you need a much more robust logging system than a simple `Debug.Log`.

### Mistake

- I didn't isolate the modules from Unity enough to be able to test them quickly. This makes it harder to prove that collision, rotation, multiple clears and generation always respect the same invariants, for example.
- I used non-exhaustive logging tools. For example, I could have used the logging package.

### How I would improve it

I would write edit mode tests on the pure domain, even before play mode tests:

- a piece can't exit from the left, right or bottom;
- a rotation can't overlap occupied cells;
- a full row is removed and the rows above fall correctly;
- two or more rows cleared in the same turn are compacted in the right order;
- each bag contains each of the seven types exactly once;
- the preview matches the next piece drawn.

I would then add explicit development checks in the model, such as consistent matrix sizes and always-valid cells.

In parallel, I would have used the logging package.

