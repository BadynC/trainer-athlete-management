# Product

<!-- impeccable:product-schema 1 -->

## Platform

Responsive web now, with Expo iOS and Android targets using native SQLite. Native builds still need device validation.

## Users

Assumption from the repository name and brief: athletes use the product to plan and record their training and wellness; trainers use it to shape plans and follow athlete progress. The first release supports a useful individual training loop, with coach-specific collaboration left as an explicit next phase.

## Product Purpose

Arcform is a fitness and wellness companion for turning a training intention into a repeatable routine. Success means a person can plan a session, log what they did, and keep basic nutrition and recovery habits visible.

## Positioning

Assumption: the product's differentiator is a connected training loop across workout planning, session logging, and everyday wellness, with a coach-and-athlete relationship as the long-term product context.

## Operating Context

People use the website on desktop and mobile browsers. It must reflow for narrow touch screens and wide pointer-driven layouts, tolerate interrupted sessions, and retain data in the current browser. Native iOS is a later delivery target.

## Capabilities and Constraints

Arcform's working individual training loop includes browser-local or native-local onboarding/profile, workout planning and set logging, date-based scheduling, progress charts, activity records, hydration and meal logs, recipes, grocery items, and nutrition education. The current exercise catalog has 44 movements, each with a written guide; users can favorite, add, reorder, and duplicate exercises and open guidance during a workout. The Body destination links a front/back muscle-group illustration to logged training and calculates explicitly gamified tiers from strength/core sets, distinct sessions, and active weeks. Keep saved personal data clearly distinct from illustrative starter content.

The AI coach uses a configured secure service; never place model credentials in the app or fabricate replies. When configured, it sends the current conversation plus recent workout logs, upcoming schedule, weekly goal, weight unit, and favorite movement names to the server/provider. Browser speech APIs and the native speech-recognition module can provide voice input; capability depends on platform support and permissions. The body illustration is not a realistic 3D anatomy model; exercise movement diagrams are technique schematics, not videos.

Trainer accounts, cross-device sync, and shared plans remain unimplemented. AI workout generation, a verified food database, meal photo recognition, and connected meal planning also remain unimplemented. Native targets have not yet been validated on physical iOS or Android devices.

## Brand Commitments

The product is named Arcform. The requested visual direction is premium, dark, and electric blue, with responsive web behavior now and native iOS behavior as a later target.

## Evidence on Hand

No product data, brand assets, backend configuration, AI credentials, or verified customer evidence are present in the repository. Any starter examples must be understood as illustrative.

## Product Principles

- Make a planned workout easy to begin and a completed workout easy to record.
- Keep personal progress and wellness actions clear, concrete, and editable.
- Preserve user-entered records across app restarts.
- Be explicit about capabilities that need a connected account or service.

## Accessibility & Inclusion

Use native controls and system font scaling, maintain platform touch-target minimums, respect safe areas, and keep labels and status legible in the dark theme.
