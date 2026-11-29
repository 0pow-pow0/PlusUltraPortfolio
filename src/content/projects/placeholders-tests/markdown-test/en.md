---
title: Markdown test
summary: "Every supported Obsidian and Code Styler syntax, on one page."
---

## Comments

Visible text. %% This inline comment must NOT appear. %% Visible again.

%%
This whole paragraph is a comment and must NOT appear.

Neither this one.
%%

After the multi-line comment.

## Callouts

> [!NOTE] A note with a title
> Callout body with **bold** text.

> [!WARNING]
> Warning without a custom title.

> [!TIP]- Folded callout (click to open)
> Hidden until opened.

> [!info]+ Open foldable callout
> Visible, but can be closed.

## Embeds

Image found by name only, in a subfolder:

![[Prova immagine.svg]]

Image with a width:

![[Prova immagine.svg|300]]

Missing file: ![[does-not-exist.png]]

| Image in a table | Notes |
| --- | --- |
| ![[Prova immagine.svg\|200]] | Pipe escaped inside a table |

## Wikilinks

Jump to [[#Code Styler|the code section]], to [[#Callouts]], or to [[Markdown test#Embeds|embeds via note name]].
A link to another note becomes plain text: [[Some other note|other note]].

## Code Styler

Title only (starts open):

```cs title:Ball.cs
void Jump() => body.AddForce(Vector2.up * jumpForce);
```

Title with spaces, folded, line numbers from 10, highlights:

```cs title:"Player Controller.cs" fold ln:10 hl:2,Jump info:4 warn:5 error:6
public class Player : MonoBehaviour
{
    void Update() { if (Input.GetButtonDown("Jump")) Jump(); }
    // info line
    // warn line
    // error line
}
```

No language, fold with placeholder:

``` fold:"Click to show the log"
[12:00:01] Server started
[12:00:02] Player 1 connected
```

Line numbers off and wrap:

```js ln:false wrap
const veryLongLine = "this line is long enough that it needs to wrap onto more than one line when the wrap parameter is enabled on the block";
```

Regex highlight and brace form:

```ts {1} hl:/TODO/
const a = 1;
// TODO: something
const b = 2;
```

Ignored block:

```js ignore
console.log('plain block');
```

Plain block without parameters:

```
just text
```

## Horizontal cards

Two cards, each with a heading:

```horizontal
#### First card
![[Prova immagine.svg]]
- A list item
- Another one
---
#### Second card
Some **bold** text and a [[#Callouts|link to callouts]].
```

Three cards, the middle one with a code-free paragraph only:

```horizontal
### Card A
![[Prova immagine.svg]]
---
Just a paragraph, no heading.
---
##### Card C
![[Prova immagine.svg|200]]
```
