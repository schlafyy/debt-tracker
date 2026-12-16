---
name: Debt tracker
description: A private debt ledger for one iPhone, read like a Romanian utility bill at night.
colors:
  ground: "#0d141e"
  band: "#173a63"
  box: "#0f1b2b"
  paper: "#142031"
  stub: "#111b29"
  rule: "#24354d"
  perf: "#3a5070"
  text: "#e4ebf3"
  muted: "#9aabc0"
  label: "#8dbbf0"
  action: "#2f6bbf"
  action-hi: "#2a62b0"
  fill: "#4f8ddb"
  soon: "#eab54e"
  late: "#f28b85"
typography:
  display:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.2
    fontFeature: "tnum"
  amount:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 800
    fontFeature: "tnum"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "16.5px"
    fontWeight: 700
    fontFeature: "tnum"
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "tnum"
  meta:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    fontFeature: "tnum"
  section-label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    letterSpacing: "0.06em"
  field-label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0.05em"
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.06em"
rounded:
  field: "6px"
  r: "8px"
  sheet: "14px"
spacing:
  hairline: "2px"
  sm: "8px"
  md: "10px"
  gutter: "12px"
  inset: "14px"
  section: "26px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "#ffffff"
    rounded: "{rounded.r}"
    padding: "0 16px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.action-hi}"
  button-ghost:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.label}"
    rounded: "{rounded.r}"
    padding: "0 16px"
    height: "48px"
  header-box:
    backgroundColor: "{colors.box}"
    textColor: "{colors.text}"
    rounded: "{rounded.field}"
    padding: "10px 12px 11px"
  bill-row:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.text}"
    rounded: "{rounded.r}"
    padding: "12px 12px 13px 14px"
  bill-stub:
    backgroundColor: "{colors.stub}"
    textColor: "{colors.text}"
    width: "100px"
    padding: "10px 6px"
  field-input:
    backgroundColor: "{colors.box}"
    textColor: "{colors.text}"
    rounded: "{rounded.field}"
    padding: "10px 12px"
    height: "48px"
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.text}"
    rounded: "{rounded.sheet}"
    padding: "18px 16px 16px"
---

# Design System: Debt tracker

## Overview
**Creative North Star: "The Night Bill"**

Every debt reads like the Romanian utility bill everyone already knows how to read: a boxed total to pay, a boxed due date, and a tear-off stub per debt. The bill is printed at night, on navy paper rather than white, because the owner asked for something that does not glare. The header is the bill's blue band; under it, each debt is one bill row ending in a perforated stub that carries the due date.

The system is a document, not a dashboard. It refuses the finance-app card stack with progress rings and a hero balance: the total sits in a form box with its label, the way a bill prints it. Blue belongs to actions and field labels; amber and red are reserved for time pressure. One typeface, tabular figures everywhere, so columns of lei line up like a printed statement. The world is the dark utility bill chosen at direction (seed reference seed:6374bf370133374c), darkened at the owner's request.

**Key Characteristics:**
- Navy night paper in four close tones (ground, box, paper, stub), separated by hairline rules rather than shadows.
- Labeled form boxes: an uppercase blue field label over a heavy figure.
- A dashed perforation and a printed barcode on every bill row's stub.
- Archivo only, tabular numerals on by default.
- Status by color on the stub and the row border only: amber within 3 days, red when late.

## Colors
A cold navy document lit by one bill-blue, with amber and red held back for due and late.

### Primary
- **Bill Blue Band** (#173a63): the header band behind the app name and the two header boxes; the selected segment fill; the theme color and app icon ground.
- **Action Blue** (#2f6bbf): fill of the primary button (Log payment, Save, Add a debt) and the text selection. Darkens to **Pressed Blue** (#2a62b0) on hover.
- **Label Blue** (#8dbbf0): uppercase field labels, section headings, ghost-button text, the back link, the focus ring and the input caret.
- **Progress Blue** (#4f8ddb): the fill of the paid-off bar in a bill row and the detail view.

### Neutral
- **Night Ground** (#0d141e): page background and the translucent bottom bar (at 94%).
- **Box Navy** (#0f1b2b): header boxes, form inputs and unselected segments; the "field" surface.
- **Paper Navy** (#142031): bill rows, payment history, ghost buttons and sheets; the "document" surface.
- **Stub Navy** (#111b29): the tear-off stub, a half-step darker than the row it hangs from.
- **Rule** (#24354d): hairline borders on rows, inputs, history dividers and the bottom bar.
- **Perforation Ink** (#3a5070): the dashed stub divider and the barcode; ghost-button hover border.
- **Off-white Text** (#e4ebf3): all primary text and figures.
- **Muted Text** (#9aabc0): terms lines, "of total", relative days, notes and empty-state copy.

### Status
- **Due-soon Amber** (#eab54e): a payment due within 3 days; colors the stub text and tints the row border (45%).
- **Late Red** (#f28b85): a payment past due; colors the stub text and tints the row border (50%). Also errors and the destructive Delete button.

### Named Rules
**The Blue Is Ink Rule.** Blue marks what you can act on or what a field is called; it never decorates a surface beyond the header band.

**The Stub Speaks Status Rule.** Amber and red appear only on the stub, the row border, the header "next due" figure, and error or destructive text; a row's name and amounts stay off-white whatever its status.

## Typography
**Display / Body / Label Font:** Archivo (self-hosted variable woff2, 100 to 900, latin and latin-ext), falling back to system-ui. One family carries the whole bill; weight does the work that a second face would elsewhere, from 400 for prose to 800 for figures.

Tabular numerals (`font-variant-numeric: tabular-nums`) are set on the body and inherited everywhere.

### Hierarchy
- **Display** (800, 28px, 1.15, -0.01em): the total to pay in the wide header box. One per screen.
- **Headline** (700, 20px, 1.2): the next-due date or figure in the second header box.
- **Amount** (800, 19px): the amount left in a bill row and sheet titles. The stub's due date uses the same voice at 18px.
- **Title** (700, 16.5px): the debt name in a bill row, truncated with an ellipsis. The header app name runs at 17px 700.
- **Body** (400, 16px, 1.4): default text; buttons use it at 700, the bottom-bar primary and inputs at 17px.
- **Meta** (400, 12.5px): terms line, "of total", header box sub-lines, in Muted Text.
- **Section label** (700, 13px, 0.06em, uppercase): section headings such as Payments and Backup and language, in Label Blue.
- **Field label** (600, 12px, 0.05em, uppercase): labels over form inputs and segmented controls, in Label Blue.
- **Label** (600, 11px, 0.06em, uppercase): the printed field name in a header box and on the stub (Total to pay, Due, Late), in Label Blue or the stub's status color.

**The Field Label Rule.** An uppercase label names the value printed directly beneath it, as on a bill's form box; it never floats above a heading as a decorative kicker.

## Layout
Single column, phone-first. Content, the header band and the bottom bar share one centered column: side padding is `max(12px, (100% - 560px) / 2)`, so the app stays phone-width on a wide screen. No breakpoints beyond that.

- The header band pads 14px inside plus the top safe area; its two boxes sit on a `1.25fr 1fr` grid with an 8px gap (total to pay wider).
- Bill rows stack with a 10px gap; each row is a `1fr 100px` grid, body on the left, stub on the right.
- Main content pads 14px above, 12px at the sides. Sections in the detail view open with 26px above the section label.
- A fixed bottom bar holds the secondary and primary actions in thumb reach (10px padding and gap, plus the bottom safe area); the body reserves 88px for it.
- Every tap target is at least 44px (segments) and usually 48px (buttons, inputs, history rows); icon buttons are 40px squares.

## Elevation & Depth
Flat. There are no shadows anywhere. Depth is tonal: the header boxes and inputs sit on Box Navy, rows on Paper Navy, the stub a half-step darker, all on Night Ground, separated by 1px Rule hairlines. Overlays are the only lift: sheets rise from the bottom over a `rgba(4, 8, 14, .6)` backdrop, and the bottom bar is a 94% Night Ground with a Rule top border.

**The Hairline Not Shadow Rule.** A surface is set apart by a one-step tone change and a 1px rule, never by a drop shadow or glow.

## Shapes
Gently squared, like printed form boxes. Two everyday radii: form-box corners (6px) on header boxes, inputs, segments and icon buttons, and document corners (8px) on bill rows, history lists and buttons. Sheets round only their top corners (14px). Bars and tracks use 3px.

Borders are 1px solid hairlines; the one exception is the stub's 2px dashed left edge in Perforation Ink, which is the system's signature line.

**The Stub Barcode Rule.** Each stub prints a barcode strip (style.css `.stub .bc`: 56 x 12px, a `repeating-linear-gradient` of Perforation Ink bars). It is a sanctioned bill device, native to the utility bill this world is drawn from, and the finish review ruled it earned; a detector flag for a repeating-stripes gradient on it is expected and is not a defect. It lives on the stub only, never as a background texture elsewhere.

## Components

### Buttons
Solid and quiet, with a firm press.
- **Primary:** Action Blue fill and border, white text, 700, 48px tall, 16px side padding, 8px corners. Hover Pressed Blue; press scales to 0.98. Disabled is a dim navy fill with gray text and no press.
- **Ghost:** Paper Navy fill, Rule border, Label Blue text, same size and shape as primary. Hover border turns Perforation Ink. Used for + Debt, Edit, Cancel and backup actions.
- **Danger:** transparent, 1px Late Red border at 40%, Late Red text, 8px corners, centered under the payment history. Press fills Late Red at 10%.
- **Icon:** 40px square, no fill, Muted Text; press fills Rule and lifts the icon to Off-white. Holds 20px stroke icons from the inline SVG sprite (plus, back, x).
- **Back link:** text-only, Label Blue 600 with the back chevron, in the header band.

### Header boxes
The bill's form fields. Box Navy, 1px Label Blue hairline at 16%, 6px corners, 10px 12px 11px padding. A Label over a Display or Headline figure over a two-line-clamped Meta sub-line.

### Bill row (signature component)
A debt printed as one line of a bill. Paper Navy, Rule border, 8px corners. The body holds the Title, the terms Meta line, the amount left (Amount) baseline-aligned against "of total" (Meta), and a 5px Progress Blue bar on a dark track. The 100px stub on the right is Stub Navy behind a 2px dashed Perforation Ink edge, centered: Label (Due or Late), the date (800, 18px), relative days (Meta), and the barcode. Status recolors the stub text and tints the row border; press darkens the row. Paid-off rows sit in a collapsed details list at 75% opacity.

### Inputs
Box Navy, Rule border, 6px corners, 48px tall, 17px text, Label Blue caret. Focus swaps the border to Label Blue with no glow. Selects carry a drawn chevron in Muted Text. Field labels sit above in the Field label style. Errors print below in Late Red, 14px.

### Segmented control
Two joined Box Navy halves (44px, 600, Muted Text) with 6px outer corners. The checked half fills with Bill Blue Band, takes a Label Blue border and Off-white text.

### Sheets
Bottom sheets (native `dialog`) on Paper Navy, max 520px wide, 14px top corners, a Rule top edge, sliding up 40px and fading in over 0.22s. Title in 800 at 19px; actions split the row evenly.

### Payment history
A Paper Navy list with Rule hairlines between 48px rows: date in Muted Text, amount in 700, and an icon button to remove the payment.

## Do's and Don'ts

### Do:
- **Do** set every new surface on one of the four navy tones (#0d141e, #0f1b2b, #142031, #111b29) and separate it with a 1px #24354d rule.
- **Do** label a printed value with an uppercase Label Blue (#8dbbf0) field label directly above it, 11px to 13px, 0.05em to 0.06em tracking.
- **Do** keep figures in Archivo with tabular numerals, 800 for amounts and dates.
- **Do** end every debt row in the dashed perforated stub that carries its due date.
- **Do** keep tap targets at 48px for buttons, inputs and list rows.
- **Do** honor reduced motion: every animation and transition switches off.

### Don't:
- **Don't** use progress rings, a hero balance card or a finance-app card stack; the total lives in a labeled bill box.
- **Don't** add drop shadows or glows; depth is tone and hairline only.
- **Don't** introduce a second typeface or a monospace for figures.
- **Don't** use amber (#eab54e) or red (#f28b85) for anything but due-soon, late, errors and destructive actions.
- **Don't** paint surfaces blue beyond the header band and the selected segment; blue is for actions and labels.
- **Don't** put an uppercase label above a heading as a kicker; labels name values.
- **Don't** brighten the ground toward white; the night bill must not glare.
