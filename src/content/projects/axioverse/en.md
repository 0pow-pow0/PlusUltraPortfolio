---
title: Axioverse
summary: Platform shooter inside Windows' terminal!
---
![[AxioverseGameplayEditedCompressed.mp4]]

> [!NOTE] First project!
> This is the very first project I ever made!

**A single-player platformer that runs natively in the Windows console! Built without any Engine!**
Run, jump and shoot! Make your way through the blackness of the console and enemies brought to life by ASCII characters. If you used to use them to tell mom what you wanted for dinner, now characters and words **ARE AGAINST YOU! DEFEAT THEM!** Touch the flag with even a single finger and you win.

---
## 🗿 Bitmask State Machine | Bitwise Flags & Manual State Management

### 🧭 CONTEXT
So, the player. I needed to know whether it was standing still, running, jumping, falling or shooting. Obviously, the right answer was to use a state machine, **perhaps with an architecture split into classes that would then converge, through composition, into a script that manages them**. Just like I did for [[RumbleSmash - Portfolio - IT|Rumble Smash]]. 

But, I'm cool 😎.

So I chose to manage the states through **bits** (I'm having fun, right?) **and bitmasks**. In theory, with a classic state machine approach, if I'm jumping and shooting, and let's say that in this state I take double damage, I can create a new pseudo-state to handle special interactions and behaviours, solving the problem that way.

With bitmasks, instead, it's slightly different, because to check whether I'm in two states at the same time I just need to apply two masks at once.

Let's assume that
```cpp
// 8 bits, each bit represents a state.
unsigned char current_active_states = 0;

const int STATE_STILL     = 0b1;
const int STATE_RUNNING   = 0b10;
const int STATE_JUMPING   = 0b100;
const int STATE_FALLING   = 0b1000;
const int STATE_SHOOTING  = 0b10000;
```

To handle the behaviours that come from 2 or more active states, I do:
```cpp
if ((current_active_states & STATE_JUMPING) && (current_active_states & STATE_SHOOTING))
{
	damageMultiplier = 2f;
}
```


### ❓ WHY?
**Why bits and bitmasks instead of an enum/classic state pattern?**
The real reason was to learn how to handle and manipulate bits, so it was more of a case study than an actual architectural choice. Still, let's see what advantages this architecture has.
- **State coexistence**: `collision_mask` can hold `GROUND | RIGHT_SIDE` together; with other methods I would have to create pseudo-states.
- **Performance**: `state_mask & STATE_JUMPING` Binary operations are extremely simple, basically perfect if I want to program ROMs for my beloved Game Boy Advance (it happened), where optimization is fundamental.
- **Memory**: 1 `unsigned char` means 8 states in 1 byte.
- **Extensibility**: adding `STATE_DASHING = 0b100000` doesn't touch existing code,

Also, the simplicity of the game allowed me to go with this solution; clearly, for more complex systems I would have had to make other choices.
### 🛠️ HOW
I created a player class and then added a parameter to hold the various states, along with the bit each state corresponds to.

```cpp title:Player Class
class Player
{
	// Flag definitions 
	typedef unsigned char ENTITY_STATE;
	public const int STATE_STILL     = 0b1;
	public const int STATE_RUNNING   = 0b10;
	public const int STATE_JUMPING   = 0b100;
	public const int STATE_FALLING   = 0b1000;
	public const int STATE_SHOOTING  = 0b10000;
	
	typedef int COLLISION_TYPE;
	const int COLLISION_TYPE_GROUND     = 0b1;
	const int COLLISION_TYPE_CEILING    = 0b10;
	const int COLLISION_TYPE_LEFT_SIDE  = 0b100;
	const int COLLISION_TYPE_RIGHT_SIDE = 0b1000;
	
	// O(1) check
	public bool is_entity_state(ENTITY_STATE s);
	
	// Simple setter
	public void set_entity_state(ENTITY_STATE new_state);
}

```

**Usage in the game loop (lines 1112-1136):**
```cpp
if (GetAsyncKeyState(VK_RIGHT)) {
    p1.flipped = false;
    p1.set_entity_state(STATE_RUNNING);  // Clears STILL/FALLING
    p1.speed_x = PLAYER_SPEED_X;
}
if (GetAsyncKeyState(VK_SPACE) && 
		p1.is_colliding(COLLISION_TYPE_GROUND)) {
    p1.set_entity_state(STATE_JUMPING);
    p1.speed_y = PLAYER_JUMP_FORCE;
}
```

---

## ⚽ Collision System | Per-Char collision detection

### 🧭 CONTEXT
I had to build collisions into the game, and for a game running in the console the only option was a two-dimensional array of characters. Besides having different "blocks", each of them needed a different behaviour: some "blocks" had to stop the player, others didn't, and if I later wanted to create new behaviours for other blocks, the code had to be extensible for that purpose.
So I basically created a "tilemap" made of unsigned chars, where:
- `'='`: platforms
- `'I'` = walls
-  `' '` = empty. 

Once the map problem was solved, I needed to build a collision system. The idea was to develop **an AABB-like system with continuous collision detection**; CCD was necessary, otherwise any movement larger than one "tile" would have broken the collisions. The result is an algorithm that checks the character's mesh and splits the movement into "steps", each of which is verified. As soon as a collision occurs, the entity is translated by a value equal to the distance between its starting position and the first collision detected. For a project based only on simple shapes it's perfect, though maybe not the peak of optimization. 
At each verified step, the character's whole mesh is checked for overlap with the map tiles; since meshes are made of ASCII characters, every character is checked in **World Space** to see whether collisions occurred. For short, this per-char CCD algorithm is called CCDPC.

### ❓ WHY?
**Why did you choose the CCDPC algorithm?**
Checking the collision of every character in the mesh isn't expensive, since meshes are relatively small and have a maximum size cap, which is very small. Also, checking every char was necessary, otherwise there could have been significant visual imperfections, considering the game is based on rendering very large characters. I could have optimized it by adding algorithms able to evaluate collisions up front, such as broad phase algorithms, and then moving on to the per-char collision check, but it wasn't necessary. Moreover, **CCDPC** lets me build fun platformer mechanics despite its limits. Time-wise, it was the best choice.  

### 🛠️ HOW
**Map collision (lines 174-351) — algorithm for the positive Y axis (falling):**
```cpp
void entity::check_map_collision(wchar_t** map, int level_height, int level_width) {
    reset_collision_states();
    int translate_x = speed_x;
    int translate_y = speed_y;

    if (translate_y > 0) {  // Falling
        int piedi_y = sprite_height - 1;  // Feet only
        bool collided = false;
        for (int step = 1; step <= speed_y; step++) {
            for (int x = 0; x < sprite_width; x++) {
                int coll_y = this->y + piedi_y + step;
                int coll_x = this->x + x;
                wchar_t tile = (coll_x >= level_width || coll_y >= level_height) 
                    ? NO_CHAR : map[coll_y][coll_x];
                
                // Anti-tunneling: if already collided and now empty → stop immediately
                if (collided && tile == L' ') {
                    translate_y -= speed_y - (step - 1);
                    step = speed_y; break;
                }
                
                if (tile == L'=' || tile == L'I' || tile == NO_CHAR) {
                    set_collision_state(COLLISION_TYPE_GROUND);
                    collided = true;
                    translate_y -= 1;  // Step back by 1
                    break;
                }
            }
        }
    }
    // ... negative Y (ceiling), positive X (right), negative X (left) are identical ...
    x += translate_x;
    y += translate_y;
}
```

**Key points:**
- The `collided` flag prevents tunneling: once a solid is touched, if the next step finds empty space → immediate stop (avoids "exiting" the wall on the other side at high speed)
- Only relevant points: `piedi_y` for ground, `testa_y=0` for ceiling, `limite_destro_x` for right, `0` for left — it doesn't check the whole bbox at every step
- Out-of-bounds = wall (`NO_CHAR` treated as solid) → the entity can't leave the level
- Returns flags for physics: `is_colliding(COLLISION_TYPE_GROUND)` enables jumping, `RIGHT_SIDE` blocks rightward movement

**Entity-entity collision (lines 356-371, 728-777) — AABB + manual double dispatch:**
```cpp
// Base: AABB overlap test — lines 356-366
bool entity::check_entity_collision(entity* e1) {
    return (x < e1->x + e1->bounding_box_width  &&
            x + bounding_box_width  > e1->x &&
            y < e1->y + e1->bounding_box_height &&
            y + bounding_box_height > e1->y);
}

virtual void evaluate_collision(entity* e1) = 0;

void player::evaluate_collision(entity* e) {  // Player vs Enemy
    if (e->entity_type == ENTITY_ENEMY) { hp--; e->destroy = true; }
}
void enemy::evaluate_collision(entity* e) {   // Enemy vs Bullet
    if (e->entity_type == ENTITY_ALLY_BULLET) { e->destroy = true; destroy = true; }
}
void bullet::evaluate_collision(entity* e) { }  // Bullet: logic in map collision + lifetime
```
**Advantages:** Zero `dynamic_cast`, zero RTTI, `entity_type` = `unsigned char` → branch prediction friendly, cache-friendly.

---

## 🎮 The Player | Input, Arcade Physics, Bullet Management

### 🧭 CONTEXT
The player was the "do-it-all" entity. Keyboard input (arrows + Z + Space), physics (gravity, friction, jump), bitmask state machine, bullet management (max 1 at a time, spawned from the weapon's position), map + entity collision, rendering with horizontal flip.

The bullets required some testing, since too much ammo made everything too easy. On top of that, bullet spawning was full of edge cases to solve, for example: "What if I try to shoot while standing in front of a wall?"

### ❓ WHY?
**Why "arcade" physics (linear friction, clamped gravity) instead of a physics-based approach?**
It absolutely wasn't necessary: the chosen system lets me achieve a classic game feel, perfectly in line with the game's design goals. Also, the limit was the terminal itself: I couldn't have decimal numbers, they were useless, since they couldn't be taken into account during movement on the integer-based tilemap.

### 🛠️ HOW
**Immediate input polling (lines 1112-1136):**
```cpp
if (GetAsyncKeyState(VK_RIGHT)) { p1.flipped=false; p1.set_entity_state(STATE_RUNNING); p1.speed_x=PLAYER_SPEED_X; }
if (GetAsyncKeyState(VK_LEFT))  { p1.flipped=true;  p1.set_entity_state(STATE_RUNNING); p1.speed_x=-PLAYER_SPEED_X; }
if (GetAsyncKeyState(VK_SPACE) && p1.is_colliding(COLLISION_TYPE_GROUND)) { 
    p1.set_entity_state(STATE_JUMPING); p1.speed_y=PLAYER_JUMP_FORCE; 
}
if (GetAsyncKeyState(0x5A) && p1.can_spawn_bullets()) {  // 'Z'
    p1.set_entity_state(STATE_SHOOTING);
    p1.generate_bullet(active_level->map, active_level->level_width, active_level->level_height);
}
```

**Physics update (lines 639-640) — called AFTER map collision:**
```cpp
void player::update() {
    speed_x = speed_x - DECAYING_SPEED; if (speed_x < 0) speed_x = 0;  // Friction
    speed_y = speed_y + GRAVITY_FORCE;  if (speed_y > GRAVITY_FORCE) speed_y = GRAVITY_FORCE;  // Gravity + terminal velocity
    if (hp <= 0) destroy = true;
}
```

**Bullet spawn with validity check (lines 652-688):**
```cpp
void player::generate_bullet(wchar_t** map, int level_width, int level_height) {
    int new_x = flipped ? x : x + 4;  // Offset from weapon tip (4x4 sprite)
    int new_y = y + 1;
    int speed_x = flipped ? -BULLET_SPEED_X : BULLET_SPEED_X;
    
    wchar_t tile = (new_y >= level_height || new_x >= level_width) ? NO_CHAR : map[new_y][new_x];
    if (tile == L'=' || tile == L'I' || tile == L'~' || tile == NO_CHAR) return;  // Don't spawn inside a wall
    
    bull = new bullet(ENTITY_ALLY_BULLET);
    bull->x = new_x; bull->y = new_y; bull->speed_x = speed_x;
}
```

**Bullet lifecycle (lines 690-726):**
```cpp
void player::update_bullets() { if (bull) bull->update(); }
void player::check_destroy() { if (bull && bull->destroy) { delete bull; bull = nullptr; } }
void player::check_map_collision_bullets(...) { if (bull) bull->check_map_collision(...); }
```

---

## 📽️ Rendering Pipeline | Double Buffering + Virtual Camera + ASCII Sprites

### 🧭 CONTEXT
At first I used `system("cls")` + `cout` to print everything. Clearly it was all off: the console flickered and the cursor moved around inside it.

Then there was the camera problem: essentially I had to build an actual "frustum", given a 400×30 level and a 130×30 screen. Clearly I only need to render the region of the map that fits the screen size. 

Besides this problem, once rendering was sorted out, I had to draw the entities on top of the map and compose the final "frame" to render it, without contaminating the map's original structure. That's why I made **three separate buffers**. 
- `map` = immutable level data (from file). `wchar_t**`
- `buf` = composition of the current frame (map + entities in world coordinates). `wchar_t**`
- `screen` = 1D linear buffer for `WriteConsoleOutputCharacter`. `wchar_t*`


### ❓ WHY?
**Why manual double buffering (`map` → `buf` → `screen`)?**
It was necessary to split responsibilities: in memory I needed an immutable copy of the map to perform CD, then I needed a version to compose the actual scene, drawing entities and bullets without affecting the immutable version of the map. I also needed an extra buffer to render onto the available visible region (the size of the terminal).

**Why `WriteConsoleOutputCharacter` instead of `std::cout`?**
Obviously much more optimized: a single syscall rather than a huge number of them because of `std::cout`. It also avoids cursor flicker and gives me full control over character positions.

### 🛠️ HOW
**Level buffers (lines 815-842, 864-908):**
Here we compose the final scene, render only the relevant portion and generate the final array to pass to `WriteConsoleOutputCharacter`. 
```cpp
class level {
    wchar_t** map;  // From file, never changes
    wchar_t** buf;  // Current frame
    
    void refresh_buffer() {  // Called every frame
        for (y) for (x) buf[y][x] = map[y][x];
    }
    
    void draw(wchar_t* screen, camera* cam) {
        for (int y = 0; y < SCREEN_HEIGHT; y++) {
            for (int x = 0; x < SCREEN_WIDTH; x++) {
                int src_x = cam->pan_x + x;
                int src_y = cam->pan_y + y;
                // Implicit FRUSTUM CULLING
                if (src_x >= level_width || src_y >= level_height)
                    screen[y * SCREEN_WIDTH + x] = L' ';
                else
                    screen[y * SCREEN_WIDTH + x] = buf[src_y][src_x];
            }
        }
        screen[SCREEN_WIDTH * SCREEN_HEIGHT - 1] = L'\0';
    }
};
```

The camera centers on the player, except when it reaches the edges of the level: there it stops moving and no longer keeps the player centered.

**Camera follow (lines 1174-1180):**
```cpp
player_camera.pan_x = p1.x - 60; // hardcoded
if (player_camera.pan_x < 0) player_camera.pan_x = 0;
if (player_camera.pan_x + player_camera.width > active_level->level_width)
    player_camera.pan_x = active_level->level_width - player_camera.width;
```


**Entity rendering with flip (lines 463-504):**
```cpp
void entity::render_in_buffer(wchar_t** buf) {
    if (flipped) {
        for (y) for (x = sprite_width-1, x1=0; x >= 0; x--, x1++)
            if (sprite[y][x] != L' ') buf[y + this->y][x1 + this->x] = sprite[y][x];
    } else {
        for (y) for (x)
            if (sprite[y][x] != L' ') buf[y + this->y][x + this->x] = sprite[y][x];
    }
}
```

**Per-frame rendering sequence (lines 1110-1202):**
Each entity adds itself to the `buf` buffer
```cpp
active_level->refresh_buffer();                    // 1. Clear buf with map
p1.render_in_buffer(active_level->buf);            // 2. Player
if (p1.bull) p1.bull->render_in_buffer(buf);       // 3. Bullet
active_level->f.render_in_buffer(buf);             // 4. Flag
active_level->render_enemies(buf);                 // 5. Enemies
active_level->draw(screen.data, &player_camera);   // 6. Camera → linear screen
WriteConsoleOutputCharacter(h_console, screen.data, SCREEN_WIDTH*SCREEN_HEIGHT, {0,0}, &dwBytesWritten);
```


---

## 📦 Memory Management | Manual RAII for 2D Arrays + Ownership Semantics

### 🧭 CONTEXT
For memory management I used classic strategies: for entities this meant allocating and destroying in their respective constructors and destructors, and the same for the map and the buffers.

In the case of the buffers, this means they were initialized at startup to the size of the corresponding map, so the buffer size depended on the overall size of the map, described by the parameters passed during initialization (`level_width` and `level_height`). After that, the map was read and stored in memory.

A similar procedure is applied to instantiate entity sprites.
### 🛠️ HOW
**Entity destructor (lines 141-156) — handles both shapes:**
```cpp
~entity() {
    if (sprite_height == 1 && sprite_width == 1) {  // 1x1 Bullet
        delete sprite[0];
        delete sprite;
    } else {  // Rectangular sprite
        for (int i = 0; i < sprite_height; i++) delete[] sprite[i];
        delete sprite;  // delete (not delete[]) because sprite = new wchar_t*[h]
    }
}
```

**Level map/buf (lines 828-862):**
```cpp
level(int w, int h) : level_width(w), level_height(h) {
    buf = new wchar_t*[level_height];
    map = new wchar_t*[level_height];
    for (int i = 0; i < level_height; i++) {
        buf[i] = new wchar_t[level_width];
        map[i] = new wchar_t[level_width];
    }
}
~level() {
    for (int i = 0; i < level_height; i++) {
        delete[] map[i]; delete[] buf[i];
    }
    delete map; delete buf;
}
```

**Bullet ownership (lines 610, 683, 702-718):**
```cpp
bullet* bull = nullptr;  // Raw pointer = owning pointer (documented convention)
void generate_bullet(...) { bull = new bullet(...); }
void check_destroy() { if (bull && bull->destroy) { delete bull; bull = nullptr; } }
```

---

## 📂 Asset Pipeline | Data-Driven Level & Sprite Loading from ASCII Files

### 🧭 CONTEXT
All the rendered assets were made with [an online tool](https://asciistudio.app/) for creating tilemaps out of characters; each resulting file is then parsed in code.

### ❓ WHY?
**Why ASCII files instead of JSON/XML/binary?**
As a student, I didn't yet know how to properly handle files other than ".txt", which is exactly why I went with this file type. The advantages lie in its simplicity: I was able to write a parser in a few lines and use very simple tools to create the assets.
### 🛠️ HOW
**Entity loader (lines 508-536):**
```cpp
void entity::loader(string file) {
    ifstream fs(file);
    string str; int y = 0;
    while (getline(fs, str)) {
        for (int x = 0; x < str.length(); x++)
            sprite[y][x] = (wchar_t)str[x];
        y++;
    }
    fs.close();
}
```

**Level loader (lines 912-942):**
```cpp
void level::loader(string file) {
    ifstream fs(file);
    string str; int y = 0;
    while (getline(fs, str)) {
        for (int x = 0; x < str.length(); x++)
            map[y][x] = (wchar_t)str[x];
        y++;
    }
    refresh_buffer();  // Initializes buf == map
    fs.close();
}
```

---

## ⬇️ Game Loop | Fixed Timestep Polling + Single-Threaded Deterministic

### 🧭 CONTEXT
The game loop uses simple solutions to work around problems related to timing and the lack of a framecap. For example, input is read every frame but executed at 6fps, to avoid problems like supersonic speeds.

The frame order is built as follows:
1. Destroy check (dead bullets)
2. Input → state + velocity
3. Physics update 
4. Collision resolution (map & entity, separately) 
5. Camera follow
6. Win check
7. Render composition

### ❓ WHY?
**Why this order?**
The order follows a very precise logic: garbage collecting, input gathering, movement update, collision resolution. The sequence is very precise because the logic is rigid: evaluating collisions **BEFORE** the physics update could break certain parts of the game, since the transform could be in an invalid position until the next collision check.

---
# 💀 Post Mortem

### Knowledge limits
Since it was my first project, "**Axioverse**" has obvious problems due to inexperience and a lack of knowledge. Just think of the fact that I used raw pointers for no reason, when the standard library provides smart pointers. These limits helped me understand my gaps and move forward by sharpening my knowledge, favouring research before building a feature to assess any lack of knowledge, and they also made me realize I need to keep studying!

### Asset pipeline
The sprite loader is clearly very fragile: besides using text files, it doesn't account for possible errors in the files or invalid characters, it has no bounds limiting the loading of files that are too large, it doesn't detect whether the file is empty; basically, it just trusts. A robust system would validate **everything**: sizes, blacklisted/whitelisted characters, all backed by a clear, easy-to-read logging system. 

### The architecture that isn't there
No splitting into files, no split between .h and .cpp, no static feature-based file structure, classes without single-responsibility, trust in inputs, monolithic code: in short, you can tell it's a first project, along with the **lack of an engine**. None of this is present in my later projects: the architecture, besides being documented, is defined up front, not along the way. Just look at the progress made in **Rumble Smash**.

### Lovely "magic numbers", right? No, just kidding
The project is full of magic numbers thrown here and there. Can you imagine a game designer getting their hands on this code? No, and in fact nobody did. Besides the magic numbers, there's overly aggressive coupling with hardware and software dynamics; to be clear, many variables are pixel-bound or frame-bound, they're hard to debug and impossible for game designers to understand. The solution would have been to build a physics-based infrastructure. 

### Comments, style guide and documentation
Reading the code, comments aren't completely absent; in fact, they explain certain parts of the game almost exhaustively, but it wasn't a habit kept up everywhere. That's why some parts of the architecture are unclear: it's not possible to clearly understand the "**why**" behind certain choices, or simply how they work.
The real problem, though, lies in the lack of a style guide, which made reading and debugging hard. In hindsight, having a style guide helps me **reduce the cognitive load on form to zero**, so the whole brain goes to the content rather than to every inconsistency; it also increases mental order and structure, making the code easier to remember. 
Besides a style guide, documentation was missing too, and again the downsides are obvious: there was no map to understand the code from the outside. For me, not having one is now unacceptable, which is why it will be everywhere in future projects.
