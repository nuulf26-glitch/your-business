# Website creation V1

## Existing capabilities reused

The editor already provides section styling, brand colors and fonts, private previews, undo and redo, draft saving and publication controls. Product forms and the media service manage real inventory and uploads. The business workspace owns menus, services and projects. Generation jobs already provide request deduplication and spending controls.

## Guided creation

Open Design with AI in the website editor. Guided creation collects business details, shows the relevant product or business catalog editor, offers optional brand images and design preferences, and asks for confirmation before generation. Product and catalog changes are saved explicitly to the merchant's existing records. The website brief is saved separately for each business and can be resumed on another device. Concurrent changes to the brief produce a conflict instead of overwriting the other session.

Use a complete prompt instead to go directly to the existing generation flow. Neither path publishes automatically. The guided steps use local question definitions and do not make AI calls.

Generated drafts use white and dark text when no palette or brand identity is supplied. Requested colors and font choices take precedence. New drafts use English or Arabic typography with appropriate fallbacks. Existing saved and published designs are unchanged.

## Verification and release

See [V1 acceptance](qa/website-creation-v1-acceptance.md) for the latest checks and release decision. The 9.5/10 acceptance gate remains in force. No production deployment or merge was performed.

Advanced animation, immersive experiences and 3D remain outside V1.
